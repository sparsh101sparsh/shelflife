# ShelfLife
a browser collection and archive manager with id-linked collections and tags, timestamped notes, a chronological timeline, spaced revisits, and previewed json backup restore.

![ShelfLife library overview and archive items](screenshots/library-overview.png)
four saved items across books and films with archive statistics, colored tag chips, and live search filters.

> stores everything locally in indexeddb and localstorage so your catalog stays on your own machine with zero backend or build tools


# Motive
- wanted one local place to track books, films, albums, articles, games, and physical objects without locking notes inside a cloud service
- needed collections and tags linked by stable ids instead of plain strings so renaming or deleting a tag never breaks items
- wanted a spaced revisit queue and a monthly timeline so older saved items actually resurface over time


# How to Run/Test
## Use Online
- open the live site on [github pages](https://sparsh101sparsh.github.io/shelflife/) in any modern browser
- everything stays in your own browser storage (indexeddb and localstorage), so no account or server is needed
## Download
- grab the source zip from the [latest release](https://github.com/sparsh101sparsh/shelflife/releases/latest) (Source code (zip) under Assets)
- unzip the folder, open a terminal inside it, and start a local static server:
```
python3 -m http.server 8080
```
- open `http://localhost:8080` in your browser (es modules wont load over file:// urls)
## Run & Build locally
1. clone the repository and enter the folder:
```
git clone https://github.com/sparsh101sparsh/shelflife.git
cd shelflife
```
2. start any static file server from the project root because es modules need http instead of file urls:
```
python3 -m http.server 8080
```
3. open `http://localhost:8080` in a modern browser.
4. run the unit test suite with node 20 or newer:
```
node --test tests/shelflife.test.mjs
```
### Note
> - no npm install or build step is required
> - shortcuts: press `/` in the workspace to jump to library search, or `Escape` to close the item detail drawer
> - all 7 unit tests cover item validation, id-linked collection/tag unlinking, search and note filtering, utc month timeline grouping, memory lane priority scoring, merge/replace backup previews, and preference clamping
## Flow
1. add items on the library tab with medium, status, year, source, collection, and color-coded tags, or manage collections and tags on the collections tab.
2. click details on any item card to open the side drawer, update its status or collection, and attach timestamped notes.
![ShelfLife item detail drawer](screenshots/detail-drawer.png)
3. switch to timeline to inspect additions, notes, and revisits grouped by month, use memory lane to mark spaced revisits, or preview merge/replace diffs on the backup tab.
![ShelfLife chronological timeline view](screenshots/timeline-view.png)


# Features
### Implementation of Storage, Taxonomy & Search
IndexedDB Stores : keeps five object stores (items, collections, tags, notes, revisits) with full-store replacement support for restores
ID-Linked Taxonomy : links items to collection and tag ids so renaming a collection updates views everywhere and deleting unlinks cleanly
Live Search & Sort : filters across title, creator, medium, source, and attached note text, with newest, oldest, title, and revisit sorting
### Implementation of Timeline, Memory Lane & Backups
UTC Month Timeline : merges added items, notes, and revisit logs into descending chronological buckets filterable by collection
Memory Lane Queue : ranks non-wishlist items by age since creation or last revisit and adds a bonus for items never revisited
Previewed Restore : parses versioned json backups, diffs added, updated, unchanged, and removed counts per store, and previews merge or replace before writing
## Workspace & Preference Features
- archive overview -> live counts for total items, archived share, unassigned items, unused tags, notes, and revisited items
- keyboard navigation -> `/` focuses library search from any tab and `Escape` closes the detail drawer
- local preferences -> saves memory lane revisit interval (1 to 365 days), default sort order, and sanitized backup filename prefix in localstorage
## Project Files
index.html -> workspace layout with tabs for library, collections & tags, timeline, memory lane, backup, and the detail drawer
css/ -> modular dark theme stylesheets for base layout, components, slide-over drawer, and timeline groups
js/app.js -> state management, tab switching, event wiring, and live rendering across all five stores
js/utilities.js -> random id generation, input trimming, item validation, and short date formatting
js/storage.js -> indexeddb initialization and transaction helpers for all five object stores
js/collection-manager.js -> collection creation, renaming, id lookup, and safe item unlinking
js/tag-manager.js -> hex-validated tag creation, object resolution, and item unlinking
js/search-filter.js -> multi-field search including note bodies plus collection, tag, status, and sort handling
js/notes-manager.js -> timestamped note creation and per-item grouping
js/timeline-view.js -> chronological event merging and utc month grouping
js/memory-lane.js -> spaced revisit priority scoring and reflection record creation
js/backup-manager.js -> schema-versioned json export, validation, diff preview, and merge/replace apply logic
js/stats-panel.js -> archive overview counts and unused tag calculations
js/preferences.js -> localstorage preference loading, saving, and bounds clamping
tests/shelflife.test.mjs -> 7 node unit tests covering validation, taxonomy unlinking, search, timeline, memory lane, backup, and preferences


# The Challenges I Faced
- storing collection or tag names directly on items meant renaming a category required rewriting every matching item, so i switched to generated ids with helper lookups and unlinking on delete
- restoring a json backup blindly could wipe or overwrite existing notes, so i added a dry-run diff step that counts additions, updates, and removals before touching indexeddb
- month grouping in local browser timezones shifted boundary dates near midnight utc, so i grouped timeline keys explicitly in utc year-month buckets
- wishlist items kept showing up in memory lane even though i had not read or watched them yet, so i filtered them out of spaced revisit scoring


# Future Versions
- csv import and markdown export alongside full json archive snapshots
- custom saved filter presets for frequent collection and tag combinations
- optional cover thumbnails stored as compressed blobs in indexeddb


## Resources
https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API
https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API
https://developer.mozilla.org/en-US/docs/Web/API/Blob
https://developer.mozilla.org/en-US/docs/Web/API/Crypto/randomUUID


# AI Use
- used to learn indexeddb upgrade transactions and clean dom fragment rendering without frameworks
- used some mdn examples as reference for blob file downloads and localstorage fallbacks


# Some Example Revisit Scoring
```
const anchor = item.lastRevisitedAt || item.createdAt;
const anchorMs = new Date(anchor).getTime();
if (Number.isNaN(anchorMs)) return 0;
const ageDays = Math.max(0, (nowMs - anchorMs) / DAY_MS);
const dueRatio = ageDays / Math.max(1, intervalDays);
const neverPenalty = item.lastRevisitedAt ? 0 : 0.4;
return Number((dueRatio + neverPenalty).toFixed(3));
```
# Some Example Backup Diff Preview
```
for (const rec of incList) {
  const existing = curMap.get(rec.id);
  if (!existing) added++;
  else if (JSON.stringify(existing) === JSON.stringify(rec)) unchanged++;
  else updated++;
}
```

# Upcoming
- wire the `yearFrom`/`yearTo` and `medium` filters plus `creator`/`year` sort options directly into the library toolbar controls
- render medium and decade breakdown bars inside the archive stats panel
- add a one-click csv download button in the backup tab using `exportItemsCsv`
- bulk-edit collections and tags across multiple selected archive items
- optional keyboard navigation (`j`/`k`) across library cards and timeline entries
