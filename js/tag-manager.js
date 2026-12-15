import { cleanText, createId } from "./utilities.js";

export function createTagRecord(name, color = "#4d7ec7") {
  const clean = cleanText(name, 36);
  if (!clean) return null;
  const safeColor = /^#[0-9a-fA-F]{6}$/.test(color) ? color : "#4d7ec7";
  return {
    id: createId("tag"),
    name: clean,
    color: safeColor,
    createdAt: new Date().toISOString(),
  };
}

export function unlinkTagFromItems(items, tagId) {
  return items.map(item => {
    const tags = Array.isArray(item.tagIds) ? item.tagIds : [];
    if (!tags.includes(tagId)) return item;
    return {
      ...item,
      tagIds: tags.filter(id => id !== tagId),
      updatedAt: new Date().toISOString(),
    };
  });
}

export function resolveTagObjects(tags, tagIds) {
  const map = new Map(tags.map(t => [t.id, t]));
  return (tagIds || []).map(id => map.get(id)).filter(Boolean);
}
