import { env } from "cloudflare:workers";
import { getEmDashEntry } from "emdash";
import {
  albumOfMonth,
  anniversaries,
  lyricLine,
  publicationDate,
  songOfDay,
  type SongOption,
} from "./calendar";
import { releases, type Release } from "./music";

export async function homeMusic() {
  const today = publicationDate();
  // Only load the text for the chosen song, never the entire lyric library.
  const [records, songs] = await Promise.all([
    releases("all"),
    env.DB.prepare(
      `
      SELECT slug, album, length(trim(coalesce(lyrics, ''))) > 0 AS has_lyrics
      FROM ec_songs
      WHERE status='published' AND deleted_at IS NULL AND locale='en'
        AND slug IS NOT NULL AND instrumental IS NOT 1
      ORDER BY slug
    `,
    ).all<SongOption>(),
  ]);
  const sleeves = new Map(records.map((record) => [record.slug, record]));
  const album = albumOfMonth(records, today);
  const selected = songOfDay(
    songs.results.filter((s) => s.album && sleeves.has(s.album)),
    today,
    album?.slug,
  );
  const record = selected && sleeves.get(selected.album);
  let song: { record: Release; title: string; slug: string; quote?: string } | undefined;
  if (selected && record) {
    const { entry, error } = await getEmDashEntry("songs", selected.slug);
    if (error) throw error;
    if (entry)
      song = {
        record,
        title: entry.data.title,
        slug: selected.slug,
        quote: lyricLine(entry.data.lyrics),
      };
  }
  return { today, song, album, anniversaries: anniversaries(records, today) };
}
