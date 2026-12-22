export type SetEntry = { title: string; note: string; number: number };
export type SetGroup = { label: string; songs: SetEntry[] };

// A blank first heading means the main set. Numbering continues across encores.
export function parseSetlist(value?: string | null) {
  const groups: SetGroup[] = [];
  let section: SetGroup = { label: "Main set", songs: [] };
  let count = 0;
  for (const raw of (value ?? "").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const heading = line.match(/^\[(.+)\]$/);
    if (heading) {
      section = { label: heading[1].trim(), songs: [] };
      continue;
    }
    const [name, ...notes] = line.split("|");
    const title = name.trim();
    if (!title) continue;
    if (!section.songs.length) groups.push(section);
    section.songs.push({ title, number: ++count, note: notes.join("|").trim() });
  }
  return { groups, count };
}

export function isPartialSetlist(notes?: string | null) {
  return /only \d+ titles are documented|incomplete|partial setlist/i.test(notes || "");
}

export function songKey(title: string) {
  // Match the key used by the D1 performance filter. "Birdmad Girl" and
  // "Bird Mad Girl" are both used in the original archive.
  return title.toLowerCase().replaceAll("’", "'").replaceAll(" ", "");
}

export function venueTitle(title: string, city: string) {
  const suffix = " · " + city;
  return title.endsWith(suffix) ? title.slice(0, -suffix.length) : title;
}

export function safeWebsite(input?: string | null) {
  if (!input || !URL.canParse(input)) return;
  const url = new URL(input);
  if (["http:", "https:"].includes(url.protocol)) return url.href;
}
