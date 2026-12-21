import { getEmDashCollection, getEmDashEntry, type InferCollectionData } from "emdash";

export type Release = InferCollectionData<"releases">;
export type Song = InferCollectionData<"songs">;
export type Track = NonNullable<Release["tracks"]>[number];

export const formats = {
  studio: { label: "Studio albums", kind: "Studio album" },
  single: { label: "Singles", kind: "Single" },
  compilation: { label: "Compilations", kind: "Compilation" },
  ep: { label: "EPs", kind: "EP" },
  live: { label: "Live", kind: "Live album" },
  deluxe: { label: "Deluxe", kind: "Deluxe edition" },
  boxset: { label: "Box sets", kind: "Box set" },
  all: { label: "All releases", kind: null },
} as const;
export type Format = keyof typeof formats;
export const types = Object.keys(formats) as Format[];

export function formatFor(kind: Release["kind"]) {
  return types.find((type) => formats[type].kind === kind) ?? "all";
}
export function archiveUrl(type: Format, newest = false) {
  const values = new URLSearchParams();
  if (type !== "studio") values.set("type", type);
  if (newest) values.set("sort", "newest");
  return "/discography" + (values.size ? "?" + values : "");
}

export function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function runtime(tracks: Track[]) {
  if (!tracks.length || !tracks.every((t) => /^\d+:\d\d$/.test(t.duration ?? ""))) return "";
  const time = tracks.reduce((total, t) => {
    const [min, sec] = t.duration!.split(":").map(Number);
    return total + 60 * min + sec;
  }, 0);
  const minutes = Math.floor(time / 60);
  return minutes >= 60
    ? Math.floor(minutes / 60) + "h " + (minutes % 60) + "m"
    : minutes + "m " + pad(time % 60) + "s";
}

export function dateLabel(date: string) {
  const parsed = new Date(date);
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(parsed.valueOf())
    ? parsed.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      })
    : date;
}

export function releaseUrl(record: Release) {
  return "/discography/" + encodeURIComponent(record.slug || record.id);
}

export async function releases(type: Format, newest = false) {
  const all: Release[] = [];
  const { kind } = formats[type];
  let cursor: string | undefined;
  do {
    const result = await getEmDashCollection("releases", {
      limit: 80,
      cursor,
      where: kind ? { kind } : undefined,
    });
    if (result.error) throw result.error;
    all.push(...result.entries.map((r) => r.data));
    cursor = result.nextCursor;
  } while (cursor);
  return all.sort(
    (a, b) =>
      (newest ? -1 : 1) * a.released.localeCompare(b.released) || a.title.localeCompare(b.title),
  );
}

export async function getRecord(slug: string) {
  const { entry, error } = await getEmDashEntry("releases", slug);
  if (error) throw error;
  return entry;
}

// Reissues, live records and singles all use the original song's lyric sheet.
export async function songsFor(tracks: Track[]) {
  const slugs = [...new Set(tracks.flatMap((track) => (track.song ? [track.song] : [])))];
  const songs = new Map<string, Song>();
  // Keep the number of SQL parameters below D1's limit, even on box sets.
  for (let i = 0; i < slugs.length; i += 40) {
    const result = await getEmDashCollection("songs", {
      where: { slug: slugs.slice(i, i + 40) },
      limit: 40,
    });
    if (result.error) throw result.error;
    for (const { data } of result.entries) if (data.slug) songs.set(data.slug, data);
  }
  return songs;
}

export function lyricsSections(text: string) {
  return text
    .replaceAll("\r\n", "\n")
    .trim()
    .split(/\n(?:\s*\n|(?=\[.+\]$))/m)
    .map((part) => {
      const lines = part.split("\n");
      const header = lines[0].match(/^\[(.+)\]$/);
      return { label: header?.[1], text: (header ? lines.slice(1) : lines).join("\n") };
    });
}

export async function songIndex() {
  const songs = [];
  let cursor: string | undefined;
  do {
    const result = await getEmDashCollection("songs", { limit: 80, cursor });
    if (result.error) throw result.error;
    for (const { data } of result.entries) {
      const { title, slug, album, lyrics, instrumental } = data;
      if (slug) songs.push({ title, slug, album, hasLyrics: !!lyrics, instrumental });
    }
    cursor = result.nextCursor;
  } while (cursor);
  const collator = new Intl.Collator("en", { numeric: true, ignorePunctuation: true });
  return songs.sort((a, b) => collator.compare(a.title, b.title));
}
