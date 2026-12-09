const NAME = "kenteedu-offline";
const VERSION = 1;

export interface SavedRow<T = unknown> {
  id: string;
  owner: string;
  key: string;
  value: T;
  savedAt: string;
}

export interface OutboxRow {
  id: string;
  owner: string;
  key: string;
  createdAt: string;
  updatedAt: string;
  [field: string]: unknown;
}

type Table = "saved" | "outbox";

let opening: Promise<IDBDatabase> | null = null;

export function available(): boolean {
  return typeof indexedDB !== "undefined";
}

function open(): Promise<IDBDatabase> {
  if (!available()) return Promise.reject(new Error("This browser can't keep data offline."));
  opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(NAME, VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const table of ["saved", "outbox"] as const) {
        if (!db.objectStoreNames.contains(table)) {
          db.createObjectStore(table, { keyPath: "id" }).createIndex("owner", "owner");
        }
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        opening = null;
      };
      resolve(db);
    };
    request.onerror = () => {
      opening = null;
      reject(request.error ?? new Error("Couldn't open the offline store."));
    };
  });
  return opening;
}

function done(request: IDBRequest): Promise<unknown> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Offline store error."));
  });
}

async function store(table: Table, mode: IDBTransactionMode): Promise<IDBObjectStore> {
  const db = await open();
  return db.transaction(table, mode).objectStore(table);
}

export async function read<T>(table: Table, id: string): Promise<T | undefined> {
  return (await done((await store(table, "readonly")).get(id))) as T | undefined;
}

export async function write(table: Table, row: SavedRow | OutboxRow): Promise<void> {
  await done((await store(table, "readwrite")).put(row));
}

export async function remove(table: Table, id: string): Promise<void> {
  await done((await store(table, "readwrite")).delete(id));
}

export async function rowsOf<T>(table: Table, owner: string): Promise<T[]> {
  const index = (await store(table, "readonly")).index("owner");
  return (await done(index.getAll(owner))) as T[];
}

export async function owners(): Promise<string[]> {
  const found = new Set<string>();
  for (const table of ["saved", "outbox"] as const) {
    const rows = (await done((await store(table, "readonly")).getAll())) as { owner: string }[];
    for (const row of rows) if (row.owner) found.add(row.owner);
  }
  return [...found];
}

export async function removeOwner(owner: string): Promise<void> {
  for (const table of ["saved", "outbox"] as const) {
    const rows = await rowsOf<{ id: string }>(table, owner);
    const target = await store(table, "readwrite");
    await Promise.all(rows.map((row) => done(target.delete(row.id))));
  }
}
