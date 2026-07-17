import { getUnsyncedSales, markSalesSynced } from "./db";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:3001";

export type SyncStatus = "idle" | "syncing" | "offline" | "error";

const LAST_ATTEMPT_KEY = "smart-scan-last-sync-attempt";
const LAST_SUCCESS_KEY = "smart-scan-last-sync-success";

export function getLastSyncInfo() {
  return {
    lastAttempt: localStorage.getItem(LAST_ATTEMPT_KEY),
    lastSuccess: localStorage.getItem(LAST_SUCCESS_KEY),
  };
}

export async function flushSyncQueue(deviceId: string): Promise<{
  status: SyncStatus;
  synced: number;
}> {
  if (!navigator.onLine) return { status: "offline", synced: 0 };

  const pending = await getUnsyncedSales();
  if (pending.length === 0) return { status: "idle", synced: 0 };

  localStorage.setItem(LAST_ATTEMPT_KEY, new Date().toISOString());

  try {
    const res = await fetch(`${BACKEND_URL}/sync/batch`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        deviceId,
        sales: pending.map((s) => ({
          localId: s.id,
          barcode: s.barcode,
          productName: s.productName,
          price: s.price,
          quantity: s.quantity,
          source: s.source,
          confidence: s.confidence,
          createdAt: s.createdAt,
        })),
      }),
    });

    if (!res.ok) return { status: "error", synced: 0 };

    await markSalesSynced(pending.map((s) => s.id!).filter(Boolean));
    localStorage.setItem(LAST_SUCCESS_KEY, new Date().toISOString());
    return { status: "idle", synced: pending.length };
  } catch {
    return { status: "error", synced: 0 };
  }
}

export function watchConnectivity(onOnline: () => void) {
  window.addEventListener("online", onOnline);
  return () => window.removeEventListener("online", onOnline);
}
