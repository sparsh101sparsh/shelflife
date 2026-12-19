import { cleanText, createId } from "./utilities.js";

const DAY_MS = 86400000;

export function scoreRevisitPriority(item, nowMs = Date.now(), intervalDays = 30) {
  const anchor = item.lastRevisitedAt || item.createdAt;
  const anchorMs = new Date(anchor).getTime();
  if (Number.isNaN(anchorMs)) return 0;
  const ageDays = Math.max(0, (nowMs - anchorMs) / DAY_MS);
  const dueRatio = ageDays / Math.max(1, intervalDays);
  const neverPenalty = item.lastRevisitedAt ? 0 : 0.4;
  return Number((dueRatio + neverPenalty).toFixed(3));
}

export function pickMemoryLaneItems(items, { nowMs = Date.now(), intervalDays = 30, limit = 6 } = {}) {
  return items
    .filter(item => item.status !== "wishlist")
    .map(item => ({ item, score: scoreRevisitPriority(item, nowMs, intervalDays) }))
    .filter(entry => entry.score >= 0.25)
    .sort((a, b) => b.score - a.score || (a.item.createdAt || "").localeCompare(b.item.createdAt || ""))
    .slice(0, limit);
}

export function createRevisitRecord(itemId, reflection = "") {
  if (!itemId) return null;
  return {
    id: createId("rev"),
    itemId,
    reflection: cleanText(reflection, 300),
    visitedAt: new Date().toISOString(),
  };
}
