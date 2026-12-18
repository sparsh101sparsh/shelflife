import { cleanText, createId } from "./utilities.js";

export function createNoteRecord(itemId, body) {
  const clean = cleanText(body, 2000);
  if (!itemId || !clean) return null;
  const now = new Date().toISOString();
  return {
    id: createId("note"),
    itemId,
    body: clean,
    createdAt: now,
    updatedAt: now,
  };
}

export function groupNotesByItem(notes) {
  const map = new Map();
  for (const note of notes) {
    const arr = map.get(note.itemId) || [];
    arr.push(note);
    map.set(note.itemId, arr);
  }
  for (const arr of map.values()) {
    arr.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  }
  return map;
}
