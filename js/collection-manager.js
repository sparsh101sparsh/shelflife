import { cleanText, createId } from "./utilities.js";

export function createCollectionRecord(name, description = "") {
  const clean = cleanText(name, 60);
  if (!clean) return null;
  return {
    id: createId("col"),
    name: clean,
    description: cleanText(description, 160),
    createdAt: new Date().toISOString(),
  };
}

export function renameCollectionRecord(collection, nextName) {
  const clean = cleanText(nextName, 60);
  if (!clean) return collection;
  return { ...collection, name: clean };
}

export function unlinkCollectionFromItems(items, collectionId) {
  return items.map(item => (
    item.collectionId === collectionId
      ? { ...item, collectionId: null, updatedAt: new Date().toISOString() }
      : item
  ));
}

export function collectionNameById(collections, collectionId) {
  if (!collectionId) return "Unassigned";
  const found = collections.find(c => c.id === collectionId);
  return found ? found.name : "Unassigned";
}
