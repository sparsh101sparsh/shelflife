export function filterAndSortItems(items, criteria, notesByItem = new Map()) {
  const query = String(criteria?.query ?? "").trim().toLowerCase();
  const collectionId = criteria?.collectionId || "";
  const tagId = criteria?.tagId || "";
  const status = criteria?.status || "";
  const medium = String(criteria?.medium ?? "").trim().toLowerCase();
  const yearFrom = Number.isFinite(Number(criteria?.yearFrom)) && criteria?.yearFrom !== "" && criteria?.yearFrom !== null ? Number(criteria.yearFrom) : null;
  const yearTo = Number.isFinite(Number(criteria?.yearTo)) && criteria?.yearTo !== "" && criteria?.yearTo !== null ? Number(criteria.yearTo) : null;
  const sortBy = criteria?.sortBy || "newest";

  const filtered = items.filter(item => {
    if (collectionId === "__none__" && item.collectionId) return false;
    if (collectionId && collectionId !== "__none__" && item.collectionId !== collectionId) return false;
    if (tagId && !(item.tagIds || []).includes(tagId)) return false;
    if (status && item.status !== status) return false;
    if (medium && String(item.medium || "").toLowerCase() !== medium) return false;
    if (yearFrom !== null && (!Number.isFinite(item.year) || item.year < yearFrom)) return false;
    if (yearTo !== null && (!Number.isFinite(item.year) || item.year > yearTo)) return false;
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
  } else if (sortBy === "creator") {
    sorted.sort((a, b) => (a.creator || "").localeCompare(b.creator || "") || a.title.localeCompare(b.title));
  } else if (sortBy === "year") {
    sorted.sort((a, b) => (b.year ?? -Infinity) - (a.year ?? -Infinity) || a.title.localeCompare(b.title));
  } else {
    sorted.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  }
  return sorted;
}
