import test from "node:test";
import assert from "node:assert/strict";
import starter from "../seed/seed.json" with { type: "json" };
import live from "../seed/live.json" with { type: "json" };
import { kinds, reviewKey, reviewType, reviewTypes, reviewUrl } from "../src/lib/reviews.ts";

const { content, collections } = starter;
const menu = starter.menus.find((m) => m.name === "primary").items;
const field = (collection, name) =>
  collections.find((c) => c.slug === collection).fields.find((f) => f.slug === name);

test("review filters match the EmDash choices and keep the selected tab during pagination", () => {
  assert.deepEqual(field("posts", "review_type").validation.options, ["Album", "Song", "Show"]);
  assert.ok(!field("posts", "review_slug").required);
  assert.equal(reviewUrl(), "/category/reviews");
  assert.equal(reviewType("constructor"), undefined);
  assert.equal(reviewKey(""), undefined);
  for (const kind of kinds) {
    const { value } = reviewTypes[kind];
    assert.equal(reviewType(kind), kind);
    assert.equal(reviewKey(value), kind);
    assert.equal(reviewUrl(kind, "a+/="), "/category/reviews?type=" + kind + "&cursor=a%2B%2F%3D");
  }
});

test("each sample review points to a published entry in the right collection", () => {
  const reviews = content.posts.filter((p) => p.taxonomies?.category.includes("reviews"));
  for (const kind of kinds) {
    assert.ok(reviews.filter(({ data }) => reviewKey(data.review_type) === kind).length >= 2, kind);
  }
  assert.equal(new Set(reviews.map((p) => p.slug)).size, reviews.length);
  for (const { data } of reviews) {
    assert.ok(data.featured_image && data.excerpt && data.content.length);
    const { collection } = reviewTypes[reviewKey(data.review_type)];
    assert.ok(
      content[collection].some(
        (entry) => entry.slug === data.review_slug && entry.status === "published",
      ),
    );
  }
});

test("The Band has an editable timeline, a separate About page and both member groups", () => {
  assert.ok(menu.some((m) => m.label === "The Band" && m.url === "/band"));
  const history = content.pages.find((p) => p.slug === "the-cure");
  assert.ok(history.data.content.filter((b) => b.style === "h2").length >= 5);
  assert.ok(content.pages.some((p) => p.slug === "about"));
  assert.equal(new Set(content.members.map((m) => m.slug)).size, content.members.length);
  for (const group of ["Current", "Former"]) {
    assert.ok(content.members.some((m) => m.data.lineup === group));
  }
  for (const { slug, data } of content.members) {
    assert.ok(field("members", "lineup").validation.options.includes(data.lineup), slug);
    assert.ok(data.biography?.length && data.title && data.instruments, slug);
    assert.match(data.years, /^\d{4}/, slug);
  }
});

test("links in band history and profiles resolve in the music, editorial and full live archives", () => {
  const links = new Set([
    "/band",
    "/band/members",
    "/discography",
    "/tours",
    "/songs",
    "/setlists",
  ]);
  for (const [prefix, entries] of Object.entries({
    "/discography": content.releases,
    "/songs": content.songs,
    "/posts": content.posts,
    "/band/members": content.members,
    "/tours": live.content.tours,
    "/setlists": live.content.shows,
  })) {
    for (const entry of entries)
      if (entry.status === "published") links.add(prefix + "/" + entry.slug);
  }
  for (const { slug, data } of [
    ...content.members,
    content.pages.find((p) => p.slug === "the-cure"),
  ]) {
    const blocks = data.biography ?? data.content;
    for (const { href } of blocks.flatMap((b) => b.markDefs ?? [])) {
      if (href?.startsWith("/")) assert.ok(links.has(href), slug + " links to " + href);
    }
  }
});
