// Runs on a schedule. Each source is independent: if one API is down,
// the other sections still update and the old text stays for the broken one.
import { readFile, writeFile } from "node:fs/promises";
import { replaceSection } from "./lib/markers.mjs";
import { BLOG_FEED, parseBlogFeed, renderBlog } from "./sources/blog.mjs";
import { getLastRace, renderF1 } from "./sources/f1.mjs";

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { "user-agent": "meshiaret-readme-bot" },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`${res.status} for ${url}`);
  return res.json();
}

const path = new URL("../README.md", import.meta.url);
let readme = await readFile(path, "utf8");
let failed = 0;

const jobs = {
  BLOG: async () => renderBlog(parseBlogFeed(await fetchJson(BLOG_FEED))),
  F1: async () => renderF1(await getLastRace(fetchJson)),
};

for (const [name, job] of Object.entries(jobs)) {
  try {
    readme = replaceSection(readme, name, await job());
    console.log(`ok   ${name}`);
  } catch (err) {
    failed++;
    console.warn(`skip ${name}: ${err.message}`);
  }
}

await writeFile(path, readme);
// Fail the run only if every source failed. Then you get an email, which is what you want.
if (failed === Object.keys(jobs).length) process.exit(1);
