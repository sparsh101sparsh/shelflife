export const MAX_TITLE_LEN = 140;
export const MAX_CREATOR_LEN = 120;
export const VALID_STATUSES = ["active", "archived", "wishlist"];

export const byId = id => document.getElementById(id);

export function createId(prefix = "id") {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  const part = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${part}`;
}

export function cleanText(value, limit = 200) {
  return String(value ?? "").trim().slice(0, limit);
}

export function validateItemInput(input) {
  const title = cleanText(input?.title, MAX_TITLE_LEN);
  if (!title) return { ok: false, error: "Title is required." };
  const status = VALID_STATUSES.includes(input?.status) ? input.status : "active";
  const yearRaw = String(input?.year ?? "").trim();
  const year = yearRaw === "" ? null : Number(yearRaw);
  if (year !== null && (!Number.isInteger(year) || year < 1000 || year > 2100)) {
    return { ok: false, error: "Year must be between 1000 and 2100." };
  }
  return {
    ok: true,
    value: {
      title,
      creator: cleanText(input?.creator, MAX_CREATOR_LEN),
      medium: cleanText(input?.medium, 60) || "Book",
      status,
      year,
      source: cleanText(input?.source, 120),
    },
  };
}

export function formatShortDate(iso) {
  if (!iso) return "Unknown";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Unknown";
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}
