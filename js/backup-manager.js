export const BACKUP_SCHEMA_VERSION = 1;
const STORE_KEYS = ["items", "collections", "tags", "notes", "revisits"];

export function buildBackupPayload(data) {
  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    items: data.items || [],
    collections: data.collections || [],
    tags: data.tags || [],
    notes: data.notes || [],
    revisits: data.revisits || [],
  };
}

export function parseBackupText(rawText) {
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: "Invalid JSON backup file." };
  }
  if (!parsed || typeof parsed !== "object" || parsed.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return { ok: false, error: "Unsupported or missing backup schemaVersion." };
  }
  for (const key of STORE_KEYS) {
    if (!Array.isArray(parsed[key])) {
      return { ok: false, error: `Backup is missing array "${key}".` };
    }
    for (const rec of parsed[key]) {
      if (!rec || typeof rec !== "object" || typeof rec.id !== "string" || !rec.id) {
        return { ok: false, error: `Every record in "${key}" requires a string id.` };
      }
    }
  }
  return { ok: true, payload: parsed };
}

export function previewBackupRestore(current, incoming, mode = "merge") {
  const summary = { mode, stores: {} };
  for (const key of STORE_KEYS) {
    const curMap = new Map((current[key] || []).map(r => [r.id, r]));
    const incList = incoming[key] || [];
    let added = 0;
    let updated = 0;
    let unchanged = 0;
    for (const rec of incList) {
      const existing = curMap.get(rec.id);
      if (!existing) added++;
      else if (JSON.stringify(existing) === JSON.stringify(rec)) unchanged++;
      else updated++;
    }
    const incIds = new Set(incList.map(r => r.id));
    const removed = mode === "replace"
      ? (current[key] || []).filter(r => !incIds.has(r.id)).length
      : 0;
    summary.stores[key] = { added, updated, unchanged, removed, incomingTotal: incList.length };
  }
  return summary;
}

export function applyBackupPlan(current, incoming, mode = "merge") {
  const result = {};
  for (const key of STORE_KEYS) {
    if (mode === "replace") {
      result[key] = [...(incoming[key] || [])];
      continue;
    }
    const merged = new Map((current[key] || []).map(r => [r.id, r]));
    for (const rec of incoming[key] || []) merged.set(rec.id, rec);
    result[key] = Array.from(merged.values());
  }
  return result;
}
export const BACKUP_SCHEMA_VERSION = 1;
const STORE_KEYS = ["items", "collections", "tags", "notes", "revisits"];

export function buildBackupPayload(data) {
  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    items: data.items || [],
    collections: data.collections || [],
    tags: data.tags || [],
    notes: data.notes || [],
    revisits: data.revisits || [],
  };
}

export function parseBackupText(rawText) {
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: "Invalid JSON backup file." };
  }
  if (!parsed || typeof parsed !== "object" || parsed.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return { ok: false, error: "Unsupported or missing backup schemaVersion." };
  }
  for (const key of STORE_KEYS) {
    if (!Array.isArray(parsed[key])) {
      return { ok: false, error: `Backup is missing array "${key}".` };
    }
    for (const rec of parsed[key]) {
      if (!rec || typeof rec !== "object" || typeof rec.id !== "string" || !rec.id) {
        return { ok: false, error: `Every record in "${key}" requires a string id.` };
      }
    }
  }
  return { ok: true, payload: parsed };
}

export function previewBackupRestore(current, incoming, mode = "merge") {
  const summary = { mode, stores: {} };
  for (const key of STORE_KEYS) {
    const curMap = new Map((current[key] || []).map(r => [r.id, r]));
export const BACKUP_SCHEMA_VERSION = 1;
const STORE_KEYS = ["items", "collections", "tags", "notes", "revisits"];

export function buildBackupPayload(data) {
  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    items: data.items || [],
    collections: data.collections || [],
    tags: data.tags || [],
    notes: data.notes || [],
    revisits: data.revisits || [],
  };
}

export function parseBackupText(rawText) {
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: "Invalid JSON backup file." };
  }
  if (!parsed || typeof parsed !== "object" || parsed.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return { ok: false, error: "Unsupported or missing backup schemaVersion." };
  }
  for (const key of STORE_KEYS) {
    if (!Array.isArray(parsed[key])) {
      return { ok: false, error: `Backup is missing array "${key}".` };
    }
    for (const rec of parsed[key]) {
      if (!rec || typeof rec !== "object" || typeof rec.id !== "string" || !rec.id) {
        return { ok: false, error: `Every record in "${key}" requires a string id.` };
      }
    }
  }
  return { ok: true, payload: parsed };
}

export function previewBackupRestore(current, incoming, mode = "merge") {
  const summary = { mode, stores: {} };
  for (const key of STORE_KEYS) {export const BACKUP_SCHEMA_VERSION = 1;
const STORE_KEYS = ["items", "collections", "tags", "notes", "revisits"];

export function buildBackupPayload(data) {
  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    items: data.items || [],
    collections: data.collections || [],
    tags: data.tags || [],
    notes: data.notes || [],
    revisits: data.revisits || [],
  };
}

export function parseBackupText(rawText) {
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: "Invalid JSON backup file." };
  }
  if (!parsed || typeof parsed !== "object" || parsed.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return { ok: false, error: "Unsupported or missing backup schemaVersion." };
  }
  for (const key of STORE_KEYS) {
    if (!Array.isA