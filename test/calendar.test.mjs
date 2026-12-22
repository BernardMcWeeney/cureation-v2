import { test } from "node:test";
import assert from "node:assert/strict";
import starter from "../seed/seed.json" with { type: "json" };
import {
  albumOfMonth,
  anniversaries,
  lyricLine,
  publicationDate,
  songOfDay,
} from "../src/lib/calendar.ts";

const records = starter.content.releases.map((r) => ({ ...r.data, slug: r.slug }));
const calendar = (time) => publicationDate(new Date(time));
const december = calendar("2026-12-22T13:00:00Z");

test("the archive date is zero-padded and follows Dublin time, including leap day", () => {
  assert.equal(calendar("2026-05-30T23:15:00Z").iso, "2026-05-31");
  assert.equal(calendar("2027-01-01T00:00:00Z").iso, "2027-01-01");
  assert.equal(calendar("2028-02-29T23:59:59Z").iso, "2028-02-29");
  assert.equal(calendar("2028-03-01T00:00:00Z").iso, "2028-03-01");
});

test("Dublin midnight advances the day in summer and winter, including the clock changes", () => {
  for (const [a, b] of [
    ["2026-06-30T22:59:59Z", "2026-06-30T23:00:00Z"],
    ["2026-12-31T23:59:59Z", "2027-01-01T00:00:00Z"],
    ["2026-03-29T00:01:00Z", "2026-03-29T23:01:00Z"],
    ["2026-10-24T23:01:00Z", "2026-10-26T00:01:00Z"],
  ]) {
    assert.equal(calendar(b).dayIndex - calendar(a).dayIndex, 1);
  }
  assert.equal(calendar("2026-06-30T23:00:00Z").name, "July");
  assert.equal(calendar("2027-01-01T00:00:00Z").year, 2027);
});

test("anniversaries include only valid dates in earlier years, sorted by day", () => {
  const releases = records.concat(
    ["2026-12-01", "2027-12-16", "2020-12-32", "1987", "2001-12-00"].map((released) => ({
      released,
    })),
  );
  assert.deepEqual(
    anniversaries(releases, december).map((x) => [x.day, x.years, x.record.slug]),
    [
      [2, 15, "bestival-live-2011"],
      [13, 2, "songs-of-a-live-world-troxy-london-mmxxiv"],
      [16, 43, "japanese-whispers"],
    ],
  );
  for (let month = 0; month < 12; month++) {
    const today = publicationDate(new Date(Date.UTC(2027, month, 1)));
    const entries = anniversaries(records, today);
    assert.ok(entries.length > 0, today.name);
    assert.ok(entries.every(({ record }) => Number(record.released.slice(5, 7)) === month + 1));
  }
  assert.deepEqual(anniversaries([], december), []);
});

test("the album stays the same all month and cycles through the studio catalogue", () => {
  const first = albumOfMonth(records, december);
  assert.equal(albumOfMonth(records, calendar("2026-12-31T23:59:59Z")), first);
  const selected = new Set();
  for (let offset = 0; offset < 14; offset++) {
    const today = publicationDate(new Date(Date.UTC(2026, 11 + offset, 1)));
    const album = albumOfMonth(records, today);
    assert.equal(album.kind, "Studio album");
    selected.add(album.slug);
  }
  assert.equal(selected.size, 14);
  assert.equal(albumOfMonth([], december), undefined);
});

test("song selection is consistent, rotates daily and prefers lyrics and different artwork", () => {
  const pool = ["a", "b", "c", "d"].map((slug, i) => ({
    slug,
    album: slug,
    has_lyrics: i === 0 ? 0 : 1,
  }));
  const pick = songOfDay(pool, december, "b");
  assert.ok(["c", "d"].includes(pick.slug));
  assert.equal(songOfDay(pool, calendar("2026-12-22T23:59:59Z"), "b"), pick);
  assert.notEqual(songOfDay(pool, calendar("2026-12-23T00:00:00Z"), "b"), pick);
  assert.equal(songOfDay(pool.slice(0, 1), december, "a"), pool[0]);
  assert.equal(songOfDay([], december), undefined);
});

test("the daily quotation skips labels and stays within a single short line", () => {
  assert.equal(
    lyricLine(
      "[Verse 1]\r\n\r\n(Instrumental)\r\nA\r\nA line of test text for display\r\nA second line",
    ),
    "A line of test text for display",
  );
  assert.equal(lyricLine(" [Chorus]\nTest"), "Test");
  assert.equal(lyricLine("x".repeat(81)), undefined);
  assert.equal(lyricLine("  \n [Verse 2]\n "), undefined);
  assert.equal(lyricLine(), undefined);
});
