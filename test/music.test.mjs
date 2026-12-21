import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import seed from "../seed/seed.json" with { type: "json" };

const { releases, songs } = seed.content;
const albums = releases.filter((r) => r.data.kind === "Studio album");
const bySong = new Map(songs.map((s) => [s.slug, s.data]));

test("the navigation and all release formats are present", () => {
  const primary = seed.menus.find((m) => m.name === "primary");
  assert.equal(primary.items.filter((i) => i.url === "/discography").length, 1);
  assert.equal(new Set(releases.map((r) => r.slug)).size, releases.length);
  assert.equal(new Set(releases.map((r) => r.data.kind)).size, 7);
  assert.equal(albums.length, 14);
  assert.equal(releases.length, 78);
});

test("releases have local artwork and resolvable track links", () => {
  assert.equal(bySong.size, songs.length);
  for (const { slug, data } of releases) {
    assert.ok(existsSync(new URL("../public" + data.cover.src, import.meta.url)), slug);
    assert.ok(data.tracks.length, slug);
    for (const track of data.tracks) {
      assert.match(track.duration, /^\d+:[0-5]\d$/, track.title);
      if (track.song) assert.ok(bySong.has(track.song), track.song);
      if (data.kind === "Studio album" || data.kind === "Single") assert.ok(track.song, slug);
    }
  }
});

test("each studio track links back to the right record", () => {
  const studio = new Set();
  for (const { slug, data } of albums) {
    for (const track of data.tracks) {
      assert.equal(bySong.get(track.song).album, slug, track.song);
      assert.ok(!studio.has(track.song), track.song);
      studio.add(track.song);
    }
  }
  assert.equal(studio.size, 156);
  assert.equal(albums.find((r) => r.slug === "4-13-dream").data.tracks.at(-1).song, "its-over");
});

test("the public seed leaves lyric text in the CMS", () => {
  assert.ok(songs.every((s) => !s.data.lyrics));
});
