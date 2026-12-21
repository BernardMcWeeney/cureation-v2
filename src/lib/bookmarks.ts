type Bookmark = { link: string; title: string };
const key = "cureation:saved";

export function savedArticles(): Bookmark[] {
  try {
    const items = JSON.parse(localStorage.getItem(key) || "[]");
    return items.filter(
      (a: Bookmark) => typeof a?.title === "string" && a.link?.startsWith("/posts/"),
    );
  } catch {
    return [];
  }
}

export function setSaved(items: Bookmark[]) {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    alert("This browser could not save changes. Check your site storage settings.");
  }
}
