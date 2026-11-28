import fs from "node:fs";
import { createRequire } from "node:module";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";

// Share cards for blog posts, drawn at build time in the style of the hand-made cards in public/og/:
// paper background, the logo and name on top, the title large in Funnel Display, the domain and the
// orange pipeline along the bottom.

const require = createRequire(import.meta.url);
const font = (pkg: string, file: string) => fs.readFileSync(require.resolve(`${pkg}/files/${file}`));
const fonts = [
  { name: "Funnel Display", data: font("@fontsource/funnel-display", "funnel-display-latin-500-normal.woff"), weight: 500 as const },
  { name: "Funnel Sans", data: font("@fontsource/funnel-sans", "funnel-sans-latin-400-normal.woff"), weight: 400 as const },
  { name: "Funnel Sans", data: font("@fontsource/funnel-sans", "funnel-sans-latin-500-normal.woff"), weight: 500 as const },
];

const C = { paper: "#f2f3f5", ink: "#111318", pipeline: "#f7930e", pipelineInk: "#a35200" };
const logo = `data:image/svg+xml,${encodeURIComponent(fs.readFileSync("public/favicon.svg", "utf8"))}`;
type Node = { type: string; props: Record<string, unknown> & { children?: unknown } };
const h = (type: string, style: Record<string, unknown>, children?: unknown, extra: Record<string, unknown> = {}): Node => ({
  type,
  props: { style, children, ...extra },
});

export async function renderOg({ title, kicker }: { title: string; kicker: string }) {
  const size = title.length <= 28 ? 88 : title.length <= 40 ? 76 : 66;
  const tree = h("div", { width: "100%", height: "100%", boxSizing: "border-box", display: "flex", flexDirection: "column", position: "relative", background: C.paper, padding: "64px 72px 72px", fontFamily: "Funnel Sans" }, [
    h("div", { display: "flex", alignItems: "center", gap: 20 }, [
      h("img", { width: 56, height: 56 }, undefined, { src: logo }),
      h("div", { fontSize: 32, fontWeight: 500, color: C.ink }, "Romer Alvarez"),
    ]),
    h("div", { display: "flex", flexDirection: "column", flex: 1, minHeight: 0, justifyContent: "center", maxWidth: 940 }, [
      h("div", { fontSize: 24, fontWeight: 500, letterSpacing: 2, textTransform: "uppercase", color: C.pipelineInk, marginBottom: 24 }, kicker),
      h("div", { fontFamily: "Funnel Display", fontSize: size, fontWeight: 500, lineHeight: 1.05, letterSpacing: -1.5, color: C.ink }, title),
    ]),
    h("div", { display: "flex", fontSize: 26, fontWeight: 500, color: C.ink }, "romeralvarez.me"),
    h("div", { position: "absolute", left: 72, right: 0, bottom: 0, height: 6, background: C.pipeline }),
    h("div", { position: "absolute", left: 64, bottom: -8, width: 22, height: 22, borderRadius: 11, background: C.pipeline }),
  ]);
  const svg = await satori(tree as never, { width: 1200, height: 630, fonts });
  return new Resvg(svg, { fitTo: { mode: "width", value: 1200 } }).render().asPng();
}
