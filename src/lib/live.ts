import { env } from "cloudflare:workers";
import { songKey } from "./setlist";

export type ArchiveType = "setlists" | "tours" | "venues";
export type ShowRow = {
  slug: string;
  title: string;
  show_date: string;
  setlist: string | null;
  venue: string | null;
  venue_slug: string | null;
  city: string | null;
  country: string | null;
  tour: string | null;
  tour_slug: string | null;
};
export type TourRow = {
  slug: string;
  title: string;
  start_date: string | null;
  end_date: string | null;
  shows: number;
  countries: number;
};
export type VenueRow = {
  slug: string;
  title: string;
  city: string;
  country: string;
  shows: number;
  first_show: string | null;
  last_show: string | null;
};
export type LiveFilters = {
  q: string;
  song: string;
  year: string;
  country: string;
  decade: string;
  recorded: boolean;
  sort: string;
  page: number;
};

export function filters(url: URL, type: ArchiveType): LiveFilters {
  const get = (k: string) => (url.searchParams.get(k) || "").trim().slice(0, 100);
  const page = Number(get("page"));
  return {
    q: get("q"),
    song: type === "setlists" ? get("song").replace(/[\r\n|]/g, "") : "",
    year: type === "setlists" && /^\d{4}$/.test(get("year")) ? get("year") : "",
    country: type === "tours" ? "" : get("country"),
    decade: type === "tours" && /^\d{3}0$/.test(get("decade")) ? get("decade") : "",
    recorded: type === "setlists" && get("with") === "setlists",
    sort: get("sort"),
    page: Number.isSafeInteger(page) && page > 0 && page <= 10000 ? page : 1,
  };
}

// List views project just the public columns from EmDash. Filtering, grouping and
// pagination happen on D1, without loading every show and revision into the Worker.
function published(alias: string) {
  return `${alias}.status='published' AND ${alias}.deleted_at IS NULL AND ${alias}.locale='en'`;
}
const joinLive = `
 FROM ec_shows s
 LEFT JOIN _emdash_content_references sv ON sv.parent_group=s.translation_group
    AND sv.relation_id=(SELECT id FROM _emdash_relations WHERE slug='show_venue')
 LEFT JOIN ec_venues v ON sv.child_group=v.translation_group AND ${published("v")}
 LEFT JOIN _emdash_content_references st ON st.parent_group=s.translation_group
    AND st.relation_id=(SELECT id FROM _emdash_relations WHERE slug='show_tour')
 LEFT JOIN ec_tours t ON st.child_group=t.translation_group AND ${published("t")}
 WHERE ${published("s")}`;
const showFields = `s.slug,s.title,s.show_date,s.setlist,v.title AS venue,v.slug AS venue_slug,
  v.city,v.country,t.title AS tour,t.slug AS tour_slug`;

type Param = string | number;
function statement(sql: string, params: Param[] = []) {
  const prepared = env.DB.prepare(sql);
  return params.length ? prepared.bind(...params) : prepared;
}
async function rows<T>(sql: string, params: Param[] = []) {
  return (await statement(sql, params).all<T>()).results;
}

export async function overview() {
  const [stats, years, countries] = await env.DB.batch<Record<string, unknown>>([
    statement(`SELECT count(*) shows, min(show_date) first_show,max(show_date) last_show,
      (SELECT count(*) FROM ec_tours t WHERE ${published("t")}) tours,
      (SELECT count(*) FROM ec_venues v WHERE ${published("v")}) venues
      FROM ec_shows s WHERE ${published("s")}`),
    statement(
      `SELECT DISTINCT substr(show_date,1,4) AS year FROM ec_shows s WHERE ${published("s")} ORDER BY year DESC`,
    ),
    statement(
      `SELECT DISTINCT country FROM ec_venues v WHERE ${published("v")} ORDER BY country COLLATE NOCASE`,
    ),
  ]);
  return {
    ...(stats.results[0] as {
      shows: number;
      first_show: string | null;
      last_show: string | null;
      tours: number;
      venues: number;
    }),
    years: years.results.map((x) => String(x.year)),
    countries: countries.results.map((x) => String(x.country)),
  };
}

async function paged<T>(
  from: string,
  fields: string,
  order: string,
  values: Param[],
  page: number,
  size = 24,
) {
  const [total, items] = await env.DB.batch<Record<string, unknown>>([
    statement("SELECT count(*) AS total " + from, values),
    statement(`SELECT ${fields} ${from} ORDER BY ${order} LIMIT ? OFFSET ?`, [
      ...values,
      size,
      (page - 1) * size,
    ]),
  ]);
  const count = Number(total.results[0].total);
  return { items: items.results as T[], count, page, pages: Math.ceil(count / size), size };
}

// Match a complete title at the start of a line, up to a note or newline.
// This keeps "M" and "End" distinct from titles such as "Endsong".
const hasSong = `instr(
  char(10) || lower(replace(replace(replace(replace(s.setlist,
    char(13),''),' ',''),'’',char(39)),'|',char(10)||'|')) || char(10),
  char(10) || ? || char(10)
)>0`;

export async function performances(title: string) {
  return statement(
    `SELECT MIN(s.show_date) AS first, COUNT(*) AS shows
    FROM ec_shows s WHERE ${published("s")} AND ${hasSong}`,
    [songKey(title)],
  ).first<{ first: string | null; shows: number }>();
}

export function showList(f: LiveFilters, scope?: { venue?: string; tour?: string }) {
  let from = joinLive;
  const values: Param[] = [];
  if (scope?.venue) {
    from += " AND v.slug=?";
    values.push(scope.venue);
  }
  if (scope?.tour) {
    from += " AND t.slug=?";
    values.push(scope.tour);
  }
  if (!scope) {
    if (f.year) {
      from += " AND s.show_date BETWEEN ? AND ?";
      values.push(f.year + "-01-01", f.year + "-12-31");
    }
    if (f.country) {
      from += " AND v.country=?";
      values.push(f.country);
    }
    if (f.song) {
      from += " AND " + hasSong;
      values.push(songKey(f.song));
    }
    if (f.recorded) from += " AND length(trim(s.setlist))>0";
    if (f.q) {
      from +=
        " AND instr(lower(concat_ws(' ',s.title,s.show_date,v.city,v.title,v.country,t.title,s.setlist)),lower(?))>0";
      values.push(f.q);
    }
  }
  const order = scope?.tour || (!scope && f.sort === "oldest") ? "ASC" : "DESC";
  return paged<ShowRow>(from, showFields, `s.show_date ${order},s.slug ${order}`, values, f.page);
}

export function tourList(f: LiveFilters) {
  let from = `FROM ec_tours t LEFT JOIN
    (SELECT t.id AS tid,COUNT(*) shows,COUNT(DISTINCT v.country) countries ${joinLive} GROUP BY t.id) counts
    ON counts.tid=t.id WHERE ${published("t")}`;
  const values: Param[] = [];
  if (f.decade) {
    from += " AND substr(t.start_date,1,3)=?";
    values.push(f.decade.slice(0, 3));
  }
  if (f.q) {
    from += " AND instr(lower(t.title),lower(?))>0";
    values.push(f.q);
  }
  const sort =
    f.sort === "oldest"
      ? "t.start_date ASC"
      : f.sort === "most"
        ? "counts.shows DESC"
        : "t.start_date DESC";
  return paged<TourRow>(
    from,
    "t.slug,t.title,t.start_date,t.end_date,coalesce(counts.shows,0) shows,coalesce(counts.countries,0) countries",
    sort + ",t.slug",
    values,
    f.page,
  );
}

export function venueList(f: LiveFilters) {
  let from = `FROM ec_venues v LEFT JOIN
    (SELECT ref.child_group venue_group,COUNT(*) shows,MIN(s.show_date) first_show,MAX(s.show_date) last_show
      FROM _emdash_content_references ref JOIN ec_shows s ON s.translation_group=ref.parent_group
      WHERE ref.relation_id=(SELECT id FROM _emdash_relations WHERE slug='show_venue') AND ${published("s")}
      GROUP BY ref.child_group) counts
    ON counts.venue_group=v.translation_group WHERE ${published("v")}`;
  const values: Param[] = [];
  if (f.country) {
    from += " AND v.country=?";
    values.push(f.country);
  }
  if (f.q) {
    from += " AND instr(lower(concat_ws(' ',v.title,v.city,v.country,v.region)),lower(?))>0";
    values.push(f.q);
  }
  const sort =
    f.sort === "name"
      ? "v.title COLLATE NOCASE"
      : f.sort === "city"
        ? "v.city COLLATE NOCASE"
        : "shows DESC,first_show ASC";
  return paged<VenueRow>(
    from,
    "v.slug,v.title,v.city,v.country,coalesce(counts.shows,0) shows,first_show,last_show",
    sort + ",v.slug",
    values,
    f.page,
  );
}

export async function neighbours(date: string, slug: string) {
  const adjacent = (op: "<" | ">", order: "ASC" | "DESC") =>
    statement(
      `SELECT s.slug,s.title,s.show_date FROM ec_shows s WHERE ${published("s")}
      AND (s.show_date,s.slug) ${op} (?,?) ORDER BY s.show_date ${order},s.slug ${order} LIMIT 1`,
      [date, slug],
    );
  const pair = await env.DB.batch<Pick<ShowRow, "title" | "slug" | "show_date">>([
    adjacent("<", "DESC"),
    adjacent(">", "ASC"),
  ]);
  return pair.map((d) => d.results[0]);
}

export async function songLinks() {
  const songs = await rows<{ title: string; slug: string }>(
    `SELECT title,slug FROM ec_songs m WHERE ${published("m")} AND slug IS NOT NULL`,
  );
  return new Map(songs.map((s) => [songKey(s.title), s.slug]));
}

export function pageHref(url: URL, page: number) {
  const next = new URL(url);
  if (page === 1) next.searchParams.delete("page");
  else next.searchParams.set("page", String(page));
  return next.pathname + next.search + "#results";
}

export function tourMap() {
  return rows<{ country: string; shows: number; venues: number }>(`
    SELECT v.country,COUNT(s.id) shows, COUNT(DISTINCT v.id) venues
    FROM ec_venues v
    LEFT JOIN _emdash_content_references r ON r.child_group=v.translation_group
      AND r.relation_id=(SELECT id FROM _emdash_relations WHERE slug='show_venue')
    LEFT JOIN ec_shows s ON s.translation_group=r.parent_group AND ${published("s")}
    WHERE ${published("v")} GROUP BY v.country ORDER BY shows DESC,v.country`);
}
