const DB_NAME = "shelflife-archive";
const DB_VERSION = 1;
export const STORES = ["items", "collections", "tags", "notes", "revisits"];

function openDatabase() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const name of STORES) {
        if (!db.objectStoreNames.contains(name)) {
          db.createObjectStore(name, { keyPath: "id" });
        }
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function withStore(storeName, mode, runner) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    const req = runner(store);
    tx.oncomplete = () => { db.close(); resolve(req?.result); };
    tx.onerror = () => { db.close(); reject(tx.error || req?.error); };
    tx.onabort = () => { db.close(); reject(tx.error || new Error("Transaction aborted")); };
  });
}

export const listStore = name => withStore(name, "readonly", s => s.getAll());
export const putRecord = (name, rec) => withStore(name, "readwrite", s => s.put(rec));
export const removeRecord = (name, id) => withStore(name, "readwrite", s => s.delete(id));
export const clearStore = name => withStore(name, "readwrite", s => s.clear());

export async function replaceStore(name, records) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(name, "readwrite");
    const store = tx.objectStore(name);
    store.clear();
    for (const rec of records) store.put(rec);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}
