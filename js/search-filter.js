export function filterAndSortItems(items, criteria, notesByItem = new Map()) {
  const query = String(criteria?.query ?? "").trim().toLowerCase();
  const collectionId = criteria?.collectionId || "";
  const tagId = criteria?.tagId || "";
  const status = criteria?.status || "";
  const sortBy = criteria?.sortBy || "newest";

  const filtered = items.filter(item => {
    if (collectionId === "__none__" && item.collectionId) return false;
    if (collectionId && collectionId !== "__none__" && item.collectionId !== collectionId) return false;
    if (tagId && !(item.tagIds || []).includes(tagId)) return false;
    if (status && item.status !== status) return false;
    if (!query) return true;
    const itemNotes = (notesByItem.get(item.id) || []).map(n => n.body).join(" ");
    const haystack = `${item.title} ${item.creator || ""} ${item.medium} ${item.source || ""} ${itemNotes}`.toLowerCase();
    return haystack.includes(query);
  });

  const sorted = [...filtered];
  if (sortBy === "oldest") {
    sorted.sort((a, b) => (a.createdAt || "").localeCompare(b.createdAt || ""));
  } else if (sortBy === "title") {
    sorted.sort((a, b) => a.title.localeCompare(b.title));
  } else if (sortBy === "revisited") {
    sorted.sort((a, b) => (b.lastRevisitedAt || "").localeCompare(a.lastRevisitedAt || ""));
  } else {
    sorted.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  }
  return sorted;
}
