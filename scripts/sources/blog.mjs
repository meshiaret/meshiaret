import { md } from "../lib/markers.mjs";

export const BLOG_FEED =
  "https://boituxz.blogspot.com/feeds/posts/default?alt=json&max-results=3";

// Blogger's JSON feed wraps every value in an object: { $t: "value" }.
export function parseBlogFeed(json) {
  const entries = json?.feed?.entry ?? [];
  return entries.map((e) => ({
    title: e.title?.$t ?? "untitled",
    url: (e.link ?? []).find((l) => l.rel === "alternate")?.href,
    published: (e.published?.$t ?? "").slice(0, 10),
  })).filter((p) => p.url?.startsWith("https://"));
}

export function renderBlog(posts) {
  if (posts.length === 0) return "_Nothing yet. The drafts folder is doing its best._";
  return posts
    .map((p) => `- [${md(p.title)}](${p.url}) <sub>${p.published}</sub>`)
    .join("\n");
}
