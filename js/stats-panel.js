export function computeArchiveStats({ items, collections, tags, notes, revisits }) {
  const total = items.length;
  const archived = items.filter(i => i.status === "archived").length;
  const uncollected = items.filter(i => !i.collectionId).length;
  const tagCounts = new Map(tags.map(t => [t.id, 0]));
  for (const item of items) {
    for (const tid of item.tagIds || []) {
      if (tagCounts.has(tid)) tagCounts.set(tid, tagCounts.get(tid) + 1);
    }
  }
  const unusedTags = Array.from(tagCounts.values()).filter(c => c === 0).length;
  const revisitedItems = items.filter(i => (i.revisitCount || 0) > 0).length;
  return {
    total,
    archived,
    archivedShare: total ? Math.round((archived / total) * 100) : 0,
    collections: collections.length,
    tags: tags.length,
    unusedTags,
    uncollected,
    notes: notes.length,
    revisits: revisits.length,
    revisitedItems,
  };
}


export function computeMediumBreakdown(items) {
  const counts = new Map();
  for (const item of items || []) {
    const label = String(item?.medium || "Unknown").trim() || "Unknown";
    counts.set(label, (counts.get(label) || 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export function computeDecadeBreakdown(items) {
  const counts = new Map();
  for (const item of items || []) {
    const yr = item?.year;
    const label = Number.isInteger(yr) ? `${Math.floor(yr / 10) * 10}s` : "Undated";
    counts.set(label, (counts.get(label) || 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}