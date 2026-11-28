import type { APIRoute, GetStaticPaths } from "astro";
import { locales } from "../../../../i18n";
import { getPosts, postSlug, type Post } from "../../../../lib/blog";
import { renderOg } from "../../../../lib/og";

// One 1200x630 share card per post and language: /og/blog/<lang>/<slug>.png (see ogImageUrl in lib/blog).
export const getStaticPaths = (async () => {
  const all = await Promise.all(locales.map(getPosts));
  return all.flat().map((post) => ({ params: { locale: post.id.split("/")[0], slug: postSlug(post) }, props: { post } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const { title, tags } = (props as { post: Post }).post.data;
  const kicker = ["Blog", ...tags.slice(0, 2)].join(" · ");
  const png = await renderOg({ title, kicker });
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png" } });
};
