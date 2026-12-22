// Pick by civil date, even on the two Dublin clock changes each year.
export function publicationDate(now = new Date()) {
  const zone = "Europe/Dublin";
  const [day, month, year] = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
    .format(now)
    .split("/")
    .map(Number);
  const name = new Intl.DateTimeFormat("en-GB", { timeZone: zone, month: "long" }).format(now);
  const midnight = Date.UTC(year, month - 1, day);
  return {
    day,
    year,
    month,
    name,
    iso: new Date(midnight).toISOString().slice(0, 10),
    dayIndex: midnight / 86_400_000,
    monthIndex: year * 12 + month - 1,
  };
}
export type CalendarDate = ReturnType<typeof publicationDate>;

export function anniversaries<T extends { released: string }>(records: T[], today: CalendarDate) {
  return records
    .flatMap((record) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(record.released)) return [];
      const [year, month, day] = record.released.split("-").map(Number);
      if (
        year >= today.year ||
        month !== today.month ||
        day < 1 ||
        day > new Date(Date.UTC(year, month, 0)).getUTCDate()
      )
        return [];
      return [{ record, day, years: today.year - year }];
    })
    .sort((a, b) => a.day - b.day || b.years - a.years);
}

export function albumOfMonth<T extends { kind: string; released: string }>(
  records: T[],
  today: CalendarDate,
) {
  const studio = records
    .filter((record) => record.kind === "Studio album")
    .sort((a, b) => a.released.localeCompare(b.released));
  return studio.length ? studio[today.monthIndex % studio.length] : undefined;
}

export type SongOption = { slug: string; album: string; has_lyrics: number };

// Prefer songs with a lyric sheet. The public starter has credits only.
export function songOfDay(
  options: SongOption[],
  today: CalendarDate,
  featuredAlbum?: string | null,
) {
  const withLyrics = options.filter((s) => s.has_lyrics);
  const candidates = withLyrics.length ? withLyrics : options;
  const otherAlbums = candidates.filter((s) => s.album !== featuredAlbum);
  const pool = otherAlbums.length ? otherAlbums : candidates;
  return pool.length ? pool[today.dayIndex % pool.length] : undefined;
}

export function lyricLine(lyrics?: string | null) {
  const lines = lyrics
    ?.split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("[") && !line.startsWith("(") && line.length <= 80);
  return lines?.find((line) => line.length >= 18) ?? lines?.[0];
}
