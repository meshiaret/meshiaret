import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parseBlogFeed, renderBlog } from "../scripts/sources/blog.mjs";
import { getLastRace, renderF1 } from "../scripts/sources/f1.mjs";
import { replaceSection, md } from "../scripts/lib/markers.mjs";

const fixture = async (name) => JSON.parse(await readFile(new URL(`fixtures/${name}`, import.meta.url), "utf8"));

test("replaceSection keeps markers and replaces only the inside", () => {
  const doc = "a\n<!-- X:START -->\nold\n<!-- X:END -->\nb";
  assert.equal(replaceSection(doc, "X", "new"), "a\n<!-- X:START -->\nnew\n<!-- X:END -->\nb");
  assert.throws(() => replaceSection(doc, "Y", "z"));
});

test("md escapes markdown so outside text cannot make links or HTML", () => {
  assert.equal(md("[x](javascript:alert(1))"), "\\[x\\]\\(javascript:alert\\(1\\)\\)");
  assert.equal(md("<img onerror=x>"), "\\<img onerror=x\\>");
});

test("blog feed: parses entries and drops non-https links", async () => {
  const posts = parseBlogFeed(await fixture("blog.json"));
  assert.equal(posts.length, 2);
  assert.equal(posts[0].published, "2026-11-28");
  assert.match(renderBlog(posts), /^- \[Shipping Attach/);
  assert.match(renderBlog([]), /drafts folder/);
});

test("f1: picks the latest finished race, not a future one", async () => {
  const data = await fixture("f1.json");
  const fetchJson = async (url) => {
    const key = Object.keys(data).find((k) => url.includes(k));
    if (!key) throw new Error("unexpected " + url);
    return data[key];
  };
  const race = await getLastRace(fetchJson, new Date("2026-12-04T12:00:00Z"));
  assert.equal(race.name, "Qatar Grand Prix");
  assert.deepEqual(race.podium.map((p) => p.position), [1, 2, 3]);
  const out = renderF1(race, new Date("2026-12-04T12:00:00Z"));
  assert.match(out, /🥇 \| Lando Norris/);
  assert.match(out, /\+12\.345s/);
  assert.match(renderF1(null), /Off season/);
});
