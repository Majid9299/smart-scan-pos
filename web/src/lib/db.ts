import { openDB, type DBSchema, type IDBPDatabase } from "idb";

export interface Product {
  barcode: string;
  name: string;
  price: number;
}

export type SaleSource = "barcode" | "vision";

export interface SaleRecord {
  id?: number;
  barcode: string | null;
  productName: string;
  price: number;
  quantity: number;
  source: SaleSource;
  confidence: number | null;
  createdAt: string;
  synced: boolean;
}

interface SmartScanDB extends DBSchema {
  products: {
    key: string;
    value: Product;
  };
  sales: {
    key: number;
    value: SaleRecord;
    indexes: { "by-synced": string };
  };
}

let dbPromise: Promise<IDBPDatabase<SmartScanDB>> | null = null;

export function getDb() {
  if (!dbPromise) {
    dbPromise = openDB<SmartScanDB>("smart-scan-pos", 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("products")) {
          db.createObjectStore("products", { keyPath: "barcode" });
        }
        if (!db.objectStoreNames.contains("sales")) {
          const store = db.createObjectStore("sales", {
            keyPath: "id",
            autoIncrement: true,
          });
          store.createIndex("by-synced", "synced");
        }
      },
    });
  }
  return dbPromise;
}

export async function seedProducts(products: Product[]) {
  const db = await getDb();
  const tx = db.transaction("products", "readwrite");
  await Promise.all(products.map((p) => tx.store.put(p)));
  await tx.done;
}

export async function findProductByBarcode(barcode: string) {
  const db = await getDb();
  return db.get("products", barcode);
}

export async function recordSale(sale: Omit<SaleRecord, "id" | "synced">) {
  const db = await getDb();
  const id = await db.add("sales", { ...sale, synced: false });
  return id;
}

export async function getUnsyncedSales() {
  const db = await getDb();
  const all = await db.getAll("sales");
  return all.filter((s) => !s.synced);
}

export async function markSalesSynced(ids: number[]) {
  const db = await getDb();
  const tx = db.transaction("sales", "readwrite");
  for (const id of ids) {
    const record = await tx.store.get(id);
    if (record) {
      record.synced = true;
      await tx.store.put(record);
    }
  }
  await tx.done;
}

export async function getAllSales() {
  const db = await getDb();
  return db.getAll("sales");
}
