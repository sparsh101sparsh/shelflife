import { byId, createId, formatShortDate, validateItemInput } from "./utilities.js";
import { listStore, putRecord, removeRecord, replaceStore } from "./storage.js";
import {
  collectionNameById,
  createCollectionRecord,
  renameCollectionRecord,
  unlinkCollectionFromItems,
} from "./collection-manager.js";
import { createTagRecord, resolveTagObjects, unlinkTagFromItems } from "./tag-manager.js";
import { filterAndSortItems } from "./search-filter.js";
import { createNoteRecord, groupNotesByItem } from "./notes-manager.js";
import { buildTimelineEvents, groupEventsByMonth } from "./timeline-view.js";
import { createRevisitRecord, pickMemoryLaneItems } from "./memory-lane.js";
import { applyBackupPlan, buildBackupPayload, parseBackupText, previewBackupRestore } from "./backup-manager.js";
import { computeArchiveStats } from "./stats-panel.js";
import { loadPreferences, savePreferences } from "./preferences.js";

const state = {
  items: [], collections: [], tags: [], notes: [], revisits: [], activeTab: "library",
  selectedItemId: null,
  revisitIntervalDays: 30,
  pendingBackup: null,
  backupPrefix: "shelflife-backup",
  filters: { query: "", collectionId: "", tagId: "", status: "", sortBy: "newest" },
};

function switchTab(tabName) {
  state.activeTab = tabName;
  for (const btn of document.querySelectorAll("[data-tab]")) {
    const active = btn.dataset.tab === tabName;
    btn.setAttribute("aria-pressed", active ? "true" : "false");
    const panel = byId(`tab-${btn.dataset.tab}`);
    if (panel) panel.hidden = !active;
  }
}

function renderTaxonomyControls() {
  const select = byId("item-collection");
  const prev = select.value;
  select.textContent = "";
  const noneOpt = document.createElement("option");
  noneOpt.value = "";
  noneOpt.textContent = "Unassigned";
  select.appendChild(noneOpt);
  for (const col of state.collections) {
    const opt = document.createElement("option");
    opt.value = col.id;
    opt.textContent = col.name;
    select.appendChild(opt);
  }
  select.value = prev;

  const picker = byId("item-tag-picker");
  picker.textContent = "";
  for (const tag of state.tags) {
    const lbl = document.createElement("label");
    lbl.className = "tag-chip";
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.value = tag.id;
    const dot = document.createElement("span");
    dot.className = "tag-dot";
    dot.style.background = tag.color;
    lbl.append(cb, dot, document.createTextNode(tag.name));
    picker.appendChild(lbl);
  }
}

function renderTaxonomyLists() {
  const colList = byId("collections-list");
  colList.textContent = "";
  for (const col of state.collections) {
    const li = document.createElement("li");
    li.className = "compact-row";
    const label = document.createElement("span");
    const count = state.items.filter(i => i.collectionId === col.id).length;
    label.textContent = `${col.name} (${count})`;
    const actions = document.createElement("div");
    const ren = document.createElement("button");
    ren.type = "button";
    ren.textContent = "Rename";
    ren.addEventListener("click", async () => {
      const next = window.prompt("Rename collection:", col.name);
      if (!next) return;
      const updated = renameCollectionRecord(col, next);
      await putRecord("collections", updated);
      state.collections = state.collections.map(c => (c.id === col.id ? updated : c));
      renderAll();
    });
    const del = document.createElement("button");
    del.type = "button";
    del.textContent = "Delete";
    del.addEventListener("click", async () => {
      await removeRecord("collections", col.id);
      state.collections = state.collections.filter(c => c.id !== col.id);
      const changed = unlinkCollectionFromItems(state.items, col.id);
      for (let idx = 0; idx < changed.length; idx++) {
        if (changed[idx] !== state.items[idx]) await putRecord("items", changed[idx]);
      }
      state.items = changed;
      renderAll();
    });
    actions.append(ren, " ", del);
    li.append(label, actions);
    colList.appendChild(li);
  }

  const tagList = byId("tags-list");
  tagList.textContent = "";
  for (const tag of state.tags) {
    const li = document.createElement("li");
    li.className = "compact-row";
    const left = document.createElement("span");
    const dot = document.createElement("span");
    dot.className = "tag-dot";
    dot.style.background = tag.color;
    const count = state.items.filter(i => (i.tagIds || []).includes(tag.id)).length;
    left.append(dot, document.createTextNode(` ${tag.name} (${count})`));
    const del = document.createElement("button");
    del.type = "button";
    del.textContent = "Delete";
    del.addEventListener("click", async () => {
      await removeRecord("tags", tag.id);
      state.tags = state.tags.filter(t => t.id !== tag.id);
      const changed = unlinkTagFromItems(state.items, tag.id);
      for (let idx = 0; idx < changed.length; idx++) {
        if (changed[idx] !== state.items[idx]) await putRecord("items", changed[idx]);
      }
      state.items = changed;
      renderAll();
    });
    li.append(left, del);
    tagList.appendChild(li);
  }
}

function renderFilterSelects() {
  const colSel = byId("filter-collection");
  const curCol = colSel.value;
  colSel.textContent = "";
  colSel.append(new Option("All collections", ""), new Option("Unassigned", "__none__"));
  for (const c of state.collections) colSel.append(new Option(c.name, c.id));
  colSel.value = curCol;
  const tagSel = byId("filter-tag");
  const curTag = tagSel.value;
  tagSel.textContent = "";
  tagSel.append(new Option("All tags", ""));
  for (const t of state.tags) tagSel.append(new Option(t.name, t.id));
  tagSel.value = curTag;
}

function renderItems() {
  const notesByItem = groupNotesByItem(state.notes);
  const visible = filterAndSortItems(state.items, state.filters, notesByItem);
  const list = byId("items-list");
  byId("items-count").textContent = `${visible.length} / ${state.items.length}`;
  list.textContent = "";
  if (!visible.length) {
    const empty = document.createElement("li");
    empty.className = "status-msg";
    empty.textContent = state.items.length ? "No items match the current filters." : "No archive items saved yet.";
    list.appendChild(empty);
    return;
  }
  for (const item of visible) {
    const li = document.createElement("li");
    li.className = "item-card";
    const info = document.createElement("div");
    const title = document.createElement("p");
    title.className = "item-title";
    title.textContent = item.title;
    const meta = document.createElement("p");
    meta.className = "item-meta";
    const colName = collectionNameById(state.collections, item.collectionId);
    const parts = [item.medium, item.creator || "Unknown creator", colName];
    if (item.year) parts.push(String(item.year));
    parts.push(formatShortDate(item.createdAt));
    meta.textContent = parts.join(" / ");
    const chips = document.createElement("div");
    chips.className = "chip-row";
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = item.status;
    chips.appendChild(badge);
    for (const tag of resolveTagObjects(state.tags, item.tagIds)) {
      const chip = document.createElement("span");
      chip.className = "tag-chip";
      const dot = document.createElement("span");
      dot.className = "tag-dot";
      dot.style.background = tag.color;
      chip.append(dot, document.createTextNode(tag.name));
      chips.appendChild(chip);
    }
    info.append(title, meta, chips);
    const itemNotes = notesByItem.get(item.id) || [];
    if (itemNotes.length) {
      const nb = document.createElement("span");
      nb.className = "badge";
      nb.textContent = `${itemNotes.length} notes`;
      chips.appendChild(nb);
    }
    const actions = document.createElement("div");
    const openBtn = document.createElement("button");
    openBtn.type = "button";
    openBtn.textContent = "Details";
    openBtn.addEventListener("click", () => openDrawer(item.id));
    const del = document.createElement("button");
    del.type = "button";
    del.textContent = "Delete";
    del.addEventListener("click", async () => {
      await removeRecord("items", item.id);
      for (const n of state.notes.filter(x => x.itemId === item.id)) await removeRecord("notes", n.id);
      state.notes = state.notes.filter(x => x.itemId !== item.id);
      state.items = state.items.filter(x => x.id !== item.id);
      if (state.selectedItemId === item.id) closeDrawer();
      renderAll();
    });
    actions.append(openBtn, " ", del);
    li.append(info, actions);
    list.appendChild(li);
  }
}

function openDrawer(itemId) {
  state.selectedItemId = itemId;
  renderDrawer();
  byId("detail-backdrop").hidden = false;
}

function closeDrawer() {
  state.selectedItemId = null;
  byId("detail-backdrop").hidden = true;
}

function renderDrawer() {
  const item = state.items.find(i => i.id === state.selectedItemId);
  if (!item) return;
  byId("drawer-title").textContent = item.title;
  byId("drawer-meta").textContent = `${item.medium} / ${item.creator || "Unknown creator"} / Added ${formatShortDate(item.createdAt)}`;
  byId("drawer-status").value = item.status;
  const colSel = byId("drawer-collection");
  colSel.textContent = "";
  colSel.append(new Option("Unassigned", ""));
  for (const c of state.collections) colSel.append(new Option(c.name, c.id));
  colSel.value = item.collectionId || "";
  const notesBox = byId("drawer-notes");
  notesBox.textContent = "";
  const itemNotes = (groupNotesByItem(state.notes).get(item.id) || []);
  for (const note of itemNotes) {
    const card = document.createElement("div");
    card.className = "note-card";
    const p = document.createElement("p");
    p.textContent = note.body;
    const row = document.createElement("div");
    row.className = "compact-row";
    const ts = document.createElement("span");
    ts.className = "note-time";
    ts.textContent = formatShortDate(note.createdAt);
    const rm = document.createElement("button");
    rm.type = "button";
    rm.textContent = "Remove";
    rm.addEventListener("click", async () => {
      await removeRecord("notes", note.id);
      state.notes = state.notes.filter(n => n.id !== note.id);
      renderDrawer();
      renderItems();
    });
    row.append(ts, rm);
    card.append(p, row);
    notesBox.appendChild(card);
  }
}

function renderTimeline() {
  const sel = byId("timeline-collection");
  const cur = sel.value;
  sel.textContent = "";
  sel.append(new Option("All collections", ""));
  for (const c of state.collections) sel.append(new Option(c.name, c.id));
  sel.value = cur;
  const events = buildTimelineEvents({
    items: state.items,
    notes: state.notes,
    revisits: state.revisits,
    collectionId: sel.value,
  });
  const box = byId("timeline-container");
  box.textContent = "";
  const groups = groupEventsByMonth(events);
  if (!groups.length) {
    const empty = document.createElement("p");
    empty.className = "status-msg";
    empty.textContent = "No timeline events recorded yet.";
    box.appendChild(empty);
    return;
  }
  for (const grp of groups) {
    const wrap = document.createElement("div");
    wrap.className = "timeline-group";
    const h3 = document.createElement("h3");
    h3.textContent = grp.label;
    const ul = document.createElement("ul");
    ul.className = "timeline-list";
    for (const ev of grp.events) {
      const li = document.createElement("li");
      li.className = "timeline-event";
      const head = document.createElement("div");
      head.className = "timeline-event-head";
      const titleBtn = document.createElement("button");
      titleBtn.type = "button";
      titleBtn.textContent = ev.title;
      titleBtn.addEventListener("click", () => openDrawer(ev.itemId));
      const meta = document.createElement("span");
      meta.className = "status-msg";
      meta.textContent = `${ev.type} / ${formatShortDate(ev.date)}`;
      head.append(titleBtn, meta);
      const p = document.createElement("p");
      p.className = "item-meta";
      p.textContent = ev.detail;
      li.append(head, p);
      ul.appendChild(li);
    }
    wrap.append(h3, ul);
    box.appendChild(wrap);
  }
}

function renderMemoryLane() {
  const list = byId("memory-list");
  list.textContent = "";
  const picks = pickMemoryLaneItems(state.items, { intervalDays: state.revisitIntervalDays });
  if (!picks.length) {
    const empty = document.createElement("li");
    empty.className = "status-msg";
    empty.textContent = "No items due in Memory Lane yet.";
    list.appendChild(empty);
    return;
  }
  for (const { item, score } of picks) {
    const li = document.createElement("li");
    li.className = "item-card";
    const info = document.createElement("div");
    const title = document.createElement("p");
    title.className = "item-title";
    title.textContent = item.title;
    const meta = document.createElement("p");
    meta.className = "item-meta";
    const last = item.lastRevisitedAt ? `Last revisited ${formatShortDate(item.lastRevisitedAt)}` : "Never revisited";
    meta.textContent = `${item.medium} / ${last} / Priority ${score}`;
    info.append(title, meta);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "primary";
    btn.textContent = "Mark revisited";
    btn.addEventListener("click", async () => {
      const noteText = window.prompt("Optional revisit reflection:", "") || "";
      const rev = createRevisitRecord(item.id, noteText);
      if (!rev) return;
      item.lastRevisitedAt = rev.visitedAt;
      item.revisitCount = (item.revisitCount || 0) + 1;
      item.updatedAt = rev.visitedAt;
      await Promise.all([putRecord("revisits", rev), putRecord("items", item)]);
      state.revisits.push(rev);
      renderAll();
    });
    li.append(info, btn);
    list.appendChild(li);
  }
}

function renderBackupPreview() {
  const box = byId("backup-preview");
  if (!state.pendingBackup) { box.hidden = true; return; }
  const mode = byId("restore-strategy").value;
  const diff = previewBackupRestore(state, state.pendingBackup, mode);
  const grid = byId("backup-preview-grid");
  grid.textContent = "";
  for (const [storeName, info] of Object.entries(diff.stores)) {
    const cell = document.createElement("div");
    cell.className = "note-card";
    cell.textContent = `${storeName}: +${info.added} new, ${info.updated} updated, ${info.unchanged} same, -${info.removed} removed`;
    grid.appendChild(cell);
  }
  box.hidden = false;
}

function renderStats() {
  const box = byId("archive-stats");
  if (!box) return;
  const st = computeArchiveStats(state);
  const cells = [
    `Items: ${st.total}`,
    `Archived: ${st.archived} (${st.archivedShare}%)`,
    `Collections: ${st.collections} (${st.uncollected} unassigned)`,
    `Tags: ${st.tags} (${st.unusedTags} unused)`,
    `Notes: ${st.notes}`,
    `Revisits: ${st.revisits} (${st.revisitedItems} items)`,
  ];
  box.textContent = "";
  for (const label of cells) {
    const div = document.createElement("div");
    div.className = "note-card";
    div.textContent = label;
    box.appendChild(div);
  }
}

function renderAll() {
  renderTaxonomyControls();
  renderFilterSelects();
  renderTaxonomyLists();
  renderItems();
  renderTimeline();
  renderMemoryLane();
  renderStats();
}

function applyPrefs(prefs) {
  state.revisitIntervalDays = prefs.revisitIntervalDays;
  state.backupPrefix = prefs.backupPrefix;
  state.filters.sortBy = prefs.sortBy;
  byId("sort-order").value = prefs.sortBy;
  byId("pref-interval").value = String(prefs.revisitIntervalDays);
  byId("pref-sort").value = prefs.sortBy;
  byId("pref-prefix").value = prefs.backupPrefix;
}

async function init() {
  const [items, collections, tags, notes, revisits] = await Promise.all([
    listStore("items"),
    listStore("collections"),
    listStore("tags"),
    listStore("notes"),
    listStore("revisits"),
  ]);
  state.items = items.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  state.collections = collections.sort((a, b) => a.name.localeCompare(b.name));
  state.tags = tags.sort((a, b) => a.name.localeCompare(b.name));
  state.notes = notes;
  state.revisits = revisits;
  applyPrefs(loadPreferences());
  renderAll();

  for (const btn of document.querySelectorAll("[data-tab]")) {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  }

  byId("collection-form").addEventListener("submit", async event => {
    event.preventDefault();
    const col = createCollectionRecord(byId("collection-name").value);
    if (!col) return;
    await putRecord("collections", col);
    state.collections.push(col);
    state.collections.sort((a, b) => a.name.localeCompare(b.name));
    event.target.reset();
    renderAll();
  });
  byId("filter-query").addEventListener("input", e => { state.filters.query = e.target.value; renderItems(); });
  byId("filter-collection").addEventListener("change", e => { state.filters.collectionId = e.target.value; renderItems(); });
  byId("filter-tag").addEventListener("change", e => { state.filters.tagId = e.target.value; renderItems(); });
  byId("filter-status").addEventListener("change", e => { state.filters.status = e.target.value; renderItems(); });
  byId("sort-order").addEventListener("change", e => { state.filters.sortBy = e.target.value; renderItems(); });
  byId("timeline-collection").addEventListener("change", renderTimeline);
  byId("export-backup").addEventListener("click", () => {
    const payload = buildBackupPayload(state);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${state.backupPrefix}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    byId("backup-status").textContent = "Backup JSON downloaded.";
  });
  byId("import-backup-file").addEventListener("change", async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    const parsed = parseBackupText(await file.text());
    if (!parsed.ok) {
      state.pendingBackup = null;
      byId("backup-status").textContent = parsed.error;
      renderBackupPreview();
      return;
    }
    state.pendingBackup = parsed.payload;
    byId("backup-status").textContent = `Loaded backup (${file.name}). Review changes below before applying.`;
    renderBackupPreview();
  });
  byId("restore-strategy").addEventListener("change", renderBackupPreview);
  byId("prefs-form").addEventListener("submit", e => {
    e.preventDefault();
    const saved = savePreferences({
      revisitIntervalDays: byId("pref-interval").value,
      sortBy: byId("pref-sort").value,
      backupPrefix: byId("pref-prefix").value,
    });
    applyPrefs(saved);
    renderAll();
    byId("backup-status").textContent = "Preferences saved.";
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && state.selectedItemId) closeDrawer();
    if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "")) {
      e.preventDefault();
      switchTab("library");
      byId("filter-query").focus();
    }
  });
  byId("cancel-restore").addEventListener("click", () => {
    state.pendingBackup = null;
    byId("import-backup-file").value = "";
    renderBackupPreview();
  });
  byId("confirm-restore").addEventListener("click", async () => {
    if (!state.pendingBackup) return;
    const mode = byId("restore-strategy").value;
    const next = applyBackupPlan(state, state.pendingBackup, mode);
    await Promise.all(Object.entries(next).map(([k, recs]) => replaceStore(k, recs)));
    state.items = next.items.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
    state.collections = next.collections.sort((a, b) => a.name.localeCompare(b.name));
    state.tags = next.tags.sort((a, b) => a.name.localeCompare(b.name));
    state.notes = next.notes;
    state.revisits = next.revisits;
    state.pendingBackup = null;
    byId("import-backup-file").value = "";
    byId("backup-status").textContent = `Restore applied (${mode}).`;
    renderBackupPreview();
    renderAll();
  });
  byId("drawer-close").addEventListener("click", closeDrawer);
  byId("detail-backdrop").addEventListener("click", e => { if (e.target.id === "detail-backdrop") closeDrawer(); });
  byId("drawer-status").addEventListener("change", async e => {
    const item = state.items.find(i => i.id === state.selectedItemId);
    if (!item) return;
    item.status = e.target.value;
    item.updatedAt = new Date().toISOString();
    await putRecord("items", item);
    renderAll();
  });
  byId("drawer-collection").addEventListener("change", async e => {
    const item = state.items.find(i => i.id === state.selectedItemId);
    if (!item) return;
    item.collectionId = e.target.value || null;
    item.updatedAt = new Date().toISOString();
    await putRecord("items", item);
    renderAll();
  });
  byId("note-form").addEventListener("submit", async event => {
    event.preventDefault(); 
    const note = createNoteRecord(state.selectedItemId, byId("note-body").value);
    if (!note) return;
    await putRecord("notes", note);
    state.notes.push(note);
    event.target.reset();
    renderDrawer();
    renderItems();
  });

  byId("tag-form").addEventListener("submit", async event => {
    event.preventDefault();
    const tag = createTagRecord(byId("tag-name").value, byId("tag-color").value);
    if (!tag) return;
    await putRecord("tags", tag);
    state.tags.push(tag);
    state.tags.sort((a, b) => a.name.localeCompare(b.name));
    event.target.reset();
    renderAll();
  });

  byId("item-form").addEventListener("submit", async event => {
    event.preventDefault();
    const check = validateItemInput({
      title: byId("item-title").value,
      creator: byId("item-creator").value,
      medium: byId("item-medium").value,
      status: byId("item-status").value,
      year: byId("item-year").value,
      source: byId("item-source").value,
    });
    const msg = byId("item-status-msg");
    if (!check.ok) {
      msg.textContent = check.error;
      return;
    }
    const tagIds = Array.from(byId("item-tag-picker").querySelectorAll("input:checked")).map(el => el.value);
    const now = new Date().toISOString();
    const record = {
      id: createId("itm"),
      ...check.value,
      collectionId: byId("item-collection").value || null,
      tagIds,
      createdAt: now,
      updatedAt: now,
      lastRevisitedAt: null,
      revisitCount: 0,
    };
    await putRecord("items", record);
    state.items.unshift(record);
    event.target.reset();
    msg.textContent = `Saved "${record.title}".`;
    renderAll();
  });
}

init();

