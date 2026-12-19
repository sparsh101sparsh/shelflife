const STORAGE_KEY = "shelflife-preferences";
const VALID_SORTS = ["newest", "oldest", "title", "revisited"];

export const DEFAULT_PREFS = {
  sortBy: "newest",
  revisitIntervalDays: 30,
  backupPrefix: "shelflife-backup",
};

export function clampPreferences(input) {
  const src = input && typeof input === "object" ? input : {};
  const sortBy = VALID_SORTS.includes(src.sortBy) ? src.sortBy : DEFAULT_PREFS.sortBy;
  const days = Number(src.revisitIntervalDays);
  const revisitIntervalDays = Number.isFinite(days)
    ? Math.min(365, Math.max(1, Math.round(days)))
    : DEFAULT_PREFS.revisitIntervalDays;
  const rawPrefix = String(src.backupPrefix ?? "").trim().replace(/[^a-zA-Z0-9_-]/g, "");
  const backupPrefix = rawPrefix.slice(0, 40) || DEFAULT_PREFS.backupPrefix;
  return { sortBy, revisitIntervalDays, backupPrefix };
}

export function loadPreferences() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? clampPreferences(JSON.parse(raw)) : { ...DEFAULT_PREFS };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePreferences(prefs) {
  const clean = clampPreferences(prefs);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // ignore storage quota errors
  }
  return clean;
}
