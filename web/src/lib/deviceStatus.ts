const MODEL_CACHE = "smart-scan-model-v1";

export async function getCameraPermissionState(): Promise<"granted" | "denied" | "prompt" | "unknown"> {
  try {
    if (!navigator.permissions) return "unknown";
    const status = await navigator.permissions.query({ name: "camera" as PermissionName });
    return status.state as "granted" | "denied" | "prompt";
  } catch {
    return "unknown";
  }
}

export async function isRecognitionModelCached(): Promise<boolean> {
  try {
    if (!("caches" in window)) return false;
    const cache = await caches.open(MODEL_CACHE);
    const keys = await cache.keys();
    return keys.length > 0;
  } catch {
    return false;
  }
}
