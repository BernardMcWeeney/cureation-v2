export const reviewTypes = {
  album: {
    value: "Album",
    label: "Albums",
    collection: "releases",
    path: "/discography",
    action: "View album",
  },
  song: { value: "Song", label: "Songs", collection: "songs", path: "/songs", action: "View song" },
  show: {
    value: "Show",
    label: "Shows",
    collection: "shows",
    path: "/setlists",
    action: "View setlist",
  },
} as const;

export type ReviewType = keyof typeof reviewTypes;
export const kinds = Object.keys(reviewTypes) as ReviewType[];
export const reviewType = (key?: string | null) => kinds.find((k) => k === key);
export const reviewKey = (label?: string | null) =>
  kinds.find((k) => reviewTypes[k].value === label);

export function reviewUrl(type?: ReviewType, cursor?: string) {
  const params = new URLSearchParams();
  if (type) params.set("type", type);
  if (cursor) params.set("cursor", cursor);
  return "/category/reviews" + (params.size ? "?" + params : "");
}
