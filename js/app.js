import { byId, createId, formatShortDate, validateItemInput } from "./utilities.js";
import { listStore, putRecord, removeRecord } from "./storage.js";

const state = { items: [] };

function renderItems() {
  const list = byId("items-list");
  const count = byId("items-count");
  count.textContent = String(state.items.length);
  list.textContent = "";
  if (!state.items.length) {
    const empty = document.createElement("li");
    empty.className = "status-msg";
    empty.textContent = "No archive items saved yet.";
    list.appendChild(empty);
    return;
  }
  for (const item of state.items) {
    const li = document.createElement("li");
    li.className = "item-card";
    const info = document.createElement("div");
    const title = document.createElement("p");
    title.className = "item-title";
    title.textContent = item.title;
    const meta = document.createElement("p");
    meta.className = "item-meta";
    const parts = [item.medium, item.creator || "Unknown creator"];
    if (item.year) parts.push(String(item.year));
    parts.push(formatShortDate(item.createdAt));
    meta.textContent = parts.join(" / ");
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = item.status;
    info.append(title, meta, badge);
    const del = document.createElement("button");
    del.type = "button";
    del.textContent = "Delete";
    del.addEventListener("click", async () => {
      await removeRecord("items", item.id);
      state.items = state.items.filter(x => x.id !== item.id);
      renderItems();
    });
    li.append(info, del);
    list.appendChild(li);
  }
}

async function init() {
  state.items = (await listStore("items")).sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  renderItems();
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
    const now = new Date().toISOString();
    const record = {
      id: createId("itm"),
      ...check.value,
      collectionId: null,
      tagIds: [],
      createdAt: now,
      updatedAt: now,
      lastRevisitedAt: null,
      revisitCount: 0,
    };
    await putRecord("items", record);
    state.items.unshift(record);
    event.target.reset();
    msg.textContent = `Saved "${record.title}".`;
    renderItems();
  });
}

init();
