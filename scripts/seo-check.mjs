#!/usr/bin/env node
// SEO check over the built site: one H1 per page, <title> and meta description lengths, and that the
// og:image of each page exists in the build. Run after `npm run build`:  node scripts/seo-check.mjs [dist]
// Exits with 1 if any page is out of range.
import fs from "node:fs";
import path from "node:path";

const DIST = process.argv[2] ?? "dist";
const TITLE = { min: 30, max: 60 };
const DESC = { min: 140, max: 160 };

const decode = (s) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const attr = (html, re) => decode(html.match(re)?.[1] ?? "");

const pages = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith(".html")) pages.push(p);
  }
})(DIST);

let bad = 0;
const rows = [];
for (const file of pages.sort()) {
  const html = fs.readFileSync(file, "utf8");
  if (/http-equiv="refresh"/i.test(html)) continue; // redirect stubs for old URLs
  const url = "/" + path.relative(DIST, file).replace(/index\.html$/, "").replace(/\.html$/, "");
  const title = attr(html, /<title>([^<]*)<\/title>/);
  const desc = attr(html, /<meta name="description" content="([^"]*)"/);
  const og = attr(html, /<meta property="og:image" content="([^"]*)"/);
  const h1 = (html.match(/<h1[\s>]/g) ?? []).length;
  const ogFile = og && path.join(DIST, decodeURI(new URL(og).pathname));
  const issues = [];
  if (h1 !== 1) issues.push(`${h1} H1`);
  if (title.length < TITLE.min || title.length > TITLE.max) issues.push(`title ${title.length}`);
  if (desc.length < DESC.min || desc.length > DESC.max) issues.push(`desc ${desc.length}`);
  if (!og || !fs.existsSync(ogFile)) issues.push("og:image missing");
  if (issues.length) bad++;
  rows.push({ ok: issues.length ? "✗" : "✓", url, h1, title: title.length, desc: desc.length, issues: issues.join(", ") });
}

const w = Math.max(...rows.map((r) => r.url.length));
console.log(`   ${"page".padEnd(w)}  h1  title  desc  issues`);
for (const r of rows) console.log(`${r.ok}  ${r.url.padEnd(w)}  ${String(r.h1).padStart(2)}  ${String(r.title).padStart(5)}  ${String(r.desc).padStart(4)}  ${r.issues}`);
console.log(`\n${rows.length} pages, ${bad} with issues (title ${TITLE.min}-${TITLE.max}, description ${DESC.min}-${DESC.max}, exactly one H1).`);
process.exit(bad ? 1 : 0);
