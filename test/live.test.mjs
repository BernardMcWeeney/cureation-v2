import test from "node:test";
import assert from "node:assert/strict";
import starter from "../seed/seed.json" with { type: "json" };
import live from "../seed/live.json" with { type: "json" };
import debutDates from "./fixtures/song-debuts.json" with { type: "json" };
import world from "../src/lib/world.json" with { type: "json" };
import {
  isPartialSetlist,
  parseSetlist,
  songKey,
  safeWebsite,
  venueTitle,
} from "../src/lib/setlist.ts";

const { shows, tours, venues } = live.content;

test("both seeds link shows to reusable venues and optional tours", () => {
  assert.equal(
    starter.menus.find((m) => m.name === "primary").items.find((i) => i.label === "Live").url,
    "/setlists",
  );
  assert.deepEqual(starter.relations, live.relations);
  for (const collection of live.collections) {
    assert.deepEqual(
      starter.collections.find((c) => c.slug === collection.slug),
      collection,
    );
  }
  for (const { content } of [starter, live]) {
    const venueRefs = new Set(content.venues.map((v) => "$ref:" + v.id));
    const tourRefs = new Set(content.tours.map((t) => "$ref:" + t.id));
    for (const { data, slug } of content.shows) {
      assert.match(data.show_date, /^\d{4}-\d{2}-\d{2}$/);
      if (data.venue) assert.ok(venueRefs.has(data.venue), slug);
      if (data.tour) assert.ok(tourRefs.has(data.tour), slug);
    }
    for (const { data } of content.tours) {
      if (data.album_slug)
        assert.ok(
          starter.content.releases.some((r) => r.slug === data.album_slug),
          data.album_slug,
        );
    }
  }
});

test("original show, tour and venue links are unique, including dates without setlists", () => {
  assert.deepEqual([shows.length, tours.length, venues.length], [1694, 64, 1048]);
  for (const entries of [shows, tours, venues]) {
    assert.equal(new Set(entries.map((r) => r.slug)).size, entries.length);
    assert.ok(entries.every((r) => r.slug && r.slug !== "map" && r.status === "published"));
  }
  assert.equal(shows.filter((r) => !r.data.venue).length, 1);
  assert.equal(shows.filter((r) => !r.data.tour).length, 227);
  const mapped = new Set(world.map((r) => r.name));
  for (const { data } of venues) assert.ok(mapped.has(data.country), data.country);
});

test("the archive distinguishes partial setlists from shows without a song list", () => {
  const day = shows.filter(({ data }) => data.show_date.endsWith("-12-22"));
  assert.equal(day.filter(({ data }) => data.show_date === "1978-12-22").length, 2);
  assert.equal(day.filter(({ data }) => !parseSetlist(data.setlist).count).length, 3);
  assert.deepEqual(
    day.filter(({ data }) => isPartialSetlist(data.notes)).map(({ data }) => data.show_date),
    ["1979-12-22"],
  );
  assert.equal(isPartialSetlist("Only 4 titles are documented"), true);
  assert.equal(isPartialSetlist("Partial setlist"), true);
  assert.equal(isPartialSetlist(null), false);
});

test("setlist parsing keeps song order, repeated titles, notes and sections", () => {
  const parsed = parseSetlist(
    " A Forest | Long version \r\n\r\n[Set 2]\nM\n[Encore 1]\nA Forest | reprise | short",
  );
  assert.equal(parsed.count, 3);
  assert.deepEqual(
    parsed.groups.map((g) => g.label),
    ["Main set", "Set 2", "Encore 1"],
  );
  assert.deepEqual(
    parsed.groups.flatMap((g) => g.songs),
    [
      { number: 1, title: "A Forest", note: "Long version" },
      { number: 2, title: "M", note: "" },
      { number: 3, title: "A Forest", note: "reprise | short" },
    ],
  );
  assert.equal(parseSetlist().count, 0);
  assert.equal(parseSetlist(" \n[Encore]\n").groups.length, 0);
  assert.equal(venueTitle("The Hall · London", "London"), "The Hall");
  assert.equal(safeWebsite("javascript:alert(1)"), undefined);
  assert.equal(safeWebsite("/untrusted"), undefined);
  assert.equal(safeWebsite("https://example.org"), "https://example.org/");
});

test("all performances survive import and cover the previous song date snapshot", () => {
  const songs = new Map(starter.content.songs.map((s) => [songKey(s.data.title), s.slug]));
  const first = new Map();
  let total = 0,
    matched = 0,
    available = 0;
  for (const { data } of shows) {
    const { count, groups } = parseSetlist(data.setlist);
    if (count) available++;
    total += count;
    for (const { title } of groups.flatMap((g) => g.songs)) {
      const song = songs.get(songKey(title));
      if (!song) continue;
      matched++;
      if (!first.has(song) || data.show_date < first.get(song)) first.set(song, data.show_date);
    }
  }
  assert.equal(total, 34727);
  assert.equal(available, 1480);
  assert.equal(matched, 28525);
  for (const [slug, date] of Object.entries(debutDates)) assert.ok(first.get(slug) <= date, slug);
});
