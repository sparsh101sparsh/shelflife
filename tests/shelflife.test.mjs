import test from "node:test";
import assert from "node:assert/strict";
import { validateItemInput } from "../js/utilities.js";
import { createCollectionRecord, unlinkCollectionFromItems } from "../js/collection-manager.js";
import { createTagRecord, unlinkTagFromItems } from "../js/tag-manager.js";
import { filterAndSortItems } from "../js/search-filter.js";
import { buildTimelineEvents, groupEventsByMonth } from "../js/timeline-view.js";
import { pickMemoryLaneItems } from "../js/memory-lane.js";
import { applyBackupPlan, buildBackupPayload, parseBackupText, previewBackupRestore } from "../js/backup-manager.js";
import { clampPreferences } from "../js/preferences.js";
import { computeMediumBreakdown, computeDecadeBreakdown } from "../js/stats-panel.js";
import { escapeCsvCell, exportItemsCsv } from "../js/backup-manager.js";

test("item validation rejects empty title and out-of-range year", () => {
  assert.equal(validateItemInput({ title: "   " }).ok, false);

  assert.equal(validateItemInput({ title: "Dune", year: 900 }).ok, false);
  const res = validateItemInput({ title: "Dune", creator: "Frank Herbert", year: "1965", status: "archived" });

  assert.equal(res.ok, true);
  assert.equal(res.value.year, 1965);
  assert.equal(res.value.status, "archived");
});

test("id-linked collections and tags unlink cleanly on delete", () => {
  const col = createCollectionRecord("Sci-Fi");
  const tag = createTagRecord("Classic", "#4d7ec7");
  const items = [{ id: "itm_1", collectionId: col.id, tagIds: [tag.id] }];
  const afterCol = unlinkCollectionFromItems(items, col.id);
  assert.equal(afterCol[0].collectionId, null);
  const afterTag = unlinkTagFromItems(afterCol, tag.id);
  assert.deepEqual(afterTag[0].tagIds, []);
});

test("search and filter matches notes, collection id, and sorts deterministically", () => {
  const items = [
    { id: "a", title: "Solaris", medium: "Book", status: "active", collectionId: "c1", tagIds: ["t1"], createdAt: "2026-01-01T00:00:00Z" },
    { id: "b", title: "Arrival", medium: "Film", status: "archived", collectionId: "c2", tagIds: [], createdAt: "2026-02-01T00:00:00Z" },
  ];
  const notes = new Map([["a", [{ body: "re-read chapter three" }]]]);
  const res = filterAndSortItems(items, { query: "chapter", collectionId: "c1", sortBy: "title" }, notes);
  assert.deepEqual(res.map(x => x.id), ["a"]);
});

test("timeline groups events by UTC month descending", () => {
  const items = [{ id: "a", title: "Book A", medium: "Book", status: "active", collectionId: null, createdAt: "2026-03-10T10:00:00Z" }];
  const notes = [{ id: "n1", itemId: "a", body: "first impression", createdAt: "2026-04-02T10:00:00Z" }];
  const events = buildTimelineEvents({ items, notes, revisits: [] });
  const groups = groupEventsByMonth(events);
  assert.equal(groups.length, 2);
  assert.equal(groups[0].key, "2026-04");
  assert.equal(groups[1].key, "2026-03");
});

test("memory lane prioritizes older or unvisited items and skips wishlist", () => {
  const nowMs = Date.parse("2026-06-01T00:00:00Z");
  const items = [
    { id: "w", title: "Wish", status: "wishlist", createdAt: "2025-01-01T00:00:00Z" },
    { id: "old", title: "Old", status: "active", createdAt: "2026-01-01T00:00:00Z", lastRevisitedAt: null },
    { id: "fresh", title: "Fresh", status: "active", createdAt: "2026-05-30T00:00:00Z", lastRevisitedAt: "2026-05-30T00:00:00Z" },
  ];
  const picks = pickMemoryLaneItems(items, { nowMs, intervalDays: 30 });
  assert.deepEqual(picks.map(p => p.item.id), ["old"]);
});

test("backup preview and restore handles merge and replace accurately", () => {
  const current = {
    items: [{ id: "i1", title: "One" }, { id: "i2", title: "Two" }],
    collections: [], tags: [], notes: [], revisits: [],
  };
  const payload = buildBackupPayload({
    items: [{ id: "i1", title: "One" }, { id: "i3", title: "Three" }],
    collections: [], tags: [], notes: [], revisits: [],
  });
  const parsed = parseBackupText(JSON.stringify(payload));
  assert.equal(parsed.ok, true);
  const mergeDiff = previewBackupRestore(current, parsed.payload, "merge");
  assert.equal(mergeDiff.stores.items.added, 1);
  assert.equal(mergeDiff.stores.items.unchanged, 1);
  assert.equal(mergeDiff.stores.items.removed, 0);
  const replaceDiff = previewBackupRestore(current, parsed.payload, "replace");
  assert.equal(replaceDiff.stores.items.removed, 1);
  const merged = applyBackupPlan(current, parsed.payload, "merge");
  assert.equal(merged.items.length, 3);
});

test("preferences clamp out-of-bounds values", () => {
  const p = clampPreferences({ sortBy: "invalid", revisitIntervalDays: 999, backupPrefix: "my/bad prefix!" });
  assert.equal(p.sortBy, "newest");
  assert.equal(p.revisitIntervalDays, 365);
  assert.equal(p.backupPrefix, "mybadprefix");
});


test("search filters by medium and year range and sorts by creator or year", () => {
  const items = [
    { id: "1", title: "Dune", creator: "Frank Herbert", medium: "Book", year: 1965, status: "active", createdAt: "2026-01-01T00:00:00Z" },
    { id: "2", title: "Arrival", creator: "Denis Villeneuve", medium: "Film", year: 2016, status: "active", createdAt: "2026-01-02T00:00:00Z" },
    { id: "3", title: "Foundation", creator: "Isaac Asimov", medium: "Book", year: 1951, status: "archived", createdAt: "2026-01-03T00:00:00Z" },
  ];
  const books = filterAndSortItems(items, { medium: "book", yearFrom: 1950, yearTo: 1970, sortBy: "year" });
  assert.deepEqual(books.map(x => x.id), ["1", "3"]);
  const byCreator = filterAndSortItems(items, { sortBy: "creator" });
  assert.deepEqual(byCreator.map(x => x.id), ["2", "1", "3"]);
});

test("stats breakdown aggregates mediums and decades deterministically", () => {
  const items = [
    { id: "1", title: "A", medium: "Book", year: 1965 },
    { id: "2", title: "B", medium: "Book", year: 1969 },
    { id: "3", title: "C", medium: "Film", year: null },
  ];
  assert.deepEqual(computeMediumBreakdown(items), [
    { label: "Book", count: 2 },
    { label: "Film", count: 1 },
  ]);
  assert.deepEqual(computeDecadeBreakdown(items), [
    { label: "1960s", count: 2 },
    { label: "Undated", count: 1 },
  ]);
});

test("csv export escapes special characters and resolves collection and tag names", () => {
  assert.equal(escapeCsvCell('hello, "world"'), '"hello, ""world"""');
  const csv = exportItemsCsv(
    [{ id: "i1", title: "Dune, Part 1", creator: "Herbert", medium: "Book", status: "active", year: 1965, collectionId: "c1", tagIds: ["t1", "t2"] }],
    [{ id: "c1", name: "Sci-Fi" }],
    [{ id: "t1", name: "Classic" }, { id: "t2", name: "Favorite" }],
  );
  const lines = csv.split("\n");
  assert.equal(lines.length, 2);
  assert.equal(lines[1], 'i1,"Dune, Part 1",Herbert,Book,active,1965,Sci-Fi,Classic; Favorite');
});