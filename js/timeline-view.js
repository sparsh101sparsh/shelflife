export function buildTimelineEvents({ items, notes, revisits = [], collectionId = "" }) {
  const itemMap = new Map(items.map(i => [i.id, i]));
  const events = [];

  for (const item of items) {
    if (collectionId && item.collectionId !== collectionId) continue;
    events.push({
      id: `add_${item.id}`,
      type: "added",
      date: item.createdAt,
      itemId: item.id,
      title: item.title,
      detail: `${item.medium} added (${item.status})`,
    });
  }

  for (const note of notes) {
    const item = itemMap.get(note.itemId);
    if (!item || (collectionId && item.collectionId !== collectionId)) continue;
    events.push({
      id: `note_${note.id}`,
      type: "note",
      date: note.createdAt,
      itemId: item.id,
      title: item.title,
      detail: note.body.slice(0, 120),
    });
  }

  for (const rev of revisits) {
    const item = itemMap.get(rev.itemId);
    if (!item || (collectionId && item.collectionId !== collectionId)) continue;
    events.push({
      id: `rev_${rev.id}`,
      type: "revisit",
      date: rev.visitedAt,
      itemId: item.id,
      title: item.title,
      detail: rev.reflection || "Marked revisited in Memory Lane",
    });
  }

  events.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  return events;
}

export function groupEventsByMonth(events) {
  const groups = [];
  const byKey = new Map();
  for (const ev of events) {
    const d = new Date(ev.date);
    const key = Number.isNaN(d.getTime())
      ? "Undated"
      : `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    const label = Number.isNaN(d.getTime())
      ? "Undated"
      : d.toLocaleDateString(undefined, { year: "numeric", month: "long", timeZone: "UTC" });
    let bucket = byKey.get(key);
    if (!bucket) {
      bucket = { key, label, events: [] };
      byKey.set(key, bucket);
      groups.push(bucket);
    }
    bucket.events.push(ev);
  }
  return groups;
}
