const DB_NAME = "mangal_drafts_db";
const DB_VERSION = 1;
const STORE_NAME = "drafts";

function openDraftDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB not available"));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Failed to open IndexedDB"));
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
}

/**
 * Compresses an uploaded image client-side (max dimension 1200px, WebP/JPEG)
 * so drafts stay fast and lightweight in browser storage without hitting server disk.
 */
export async function compressImageToDataUrl(
  file: File,
  maxDimension = 900,
  quality = 0.75
): Promise<string> {
  const rawDataUrl = await readFileAsDataUrl(file);
  if (!rawDataUrl || typeof document === "undefined") return rawDataUrl;

  // Skip compression for SVGs or tiny files (< 120KB)
  if (file.type === "image/svg+xml" || file.size < 120 * 1024) {
    return rawDataUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const webpUrl = canvas.toDataURL("image/webp", quality);
        if (webpUrl && webpUrl.startsWith("data:image/webp")) {
          resolve(webpUrl.length < rawDataUrl.length ? webpUrl : rawDataUrl);
          return;
        }
        const jpegUrl = canvas.toDataURL("image/jpeg", quality);
        resolve(jpegUrl && jpegUrl.length < rawDataUrl.length ? jpegUrl : rawDataUrl);
      } catch {
        resolve(rawDataUrl);
      }
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

function stripLargeImages(draft: Record<string, any>): Record<string, any> {
  const clone: Record<string, any> = { ...draft };
  if (clone.couplePhotos && typeof clone.couplePhotos === "object") {
    clone.couplePhotos = {
      groomPhoto:
        typeof clone.couplePhotos.groomPhoto === "string" &&
        !clone.couplePhotos.groomPhoto.startsWith("data:")
          ? clone.couplePhotos.groomPhoto
          : "",
      bridePhoto:
        typeof clone.couplePhotos.bridePhoto === "string" &&
        !clone.couplePhotos.bridePhoto.startsWith("data:")
          ? clone.couplePhotos.bridePhoto
          : "",
    };
  }
  if (Array.isArray(clone.galleryPhotos)) {
    clone.galleryPhotos = clone.galleryPhotos.filter(
      (p: unknown) => typeof p === "string" && !p.startsWith("data:")
    );
  }
  return clone;
}

/**
 * Saves the full draft (including compressed couple & gallery images) to IndexedDB,
 * and mirrors a copy (or lightweight text-only copy if quota is exceeded) to localStorage.
 */
export async function saveDraftToStorage(
  slug: string,
  draft: Record<string, any>
): Promise<void> {
  const payload = { ...draft, _updatedAt: Date.now() };

  // 1. Primary storage: IndexedDB (supports large drafts & images)
  try {
    const db = await openDraftDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.put(payload, slug);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // IndexedDB unavailable (e.g. restricted private mode), continue to localStorage fallback
  }

  // 2. Secondary mirror in localStorage (for quick fallback & legacy callers)
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(`mangal_draft_${slug}`, JSON.stringify(payload));
    } catch {
      try {
        window.localStorage.setItem(
          `mangal_draft_${slug}`,
          JSON.stringify(stripLargeImages(payload))
        );
      } catch {
        // ignore if localStorage is completely full
      }
    }
  }
}

/**
 * Loads the draft from IndexedDB first, falling back to localStorage (`mangal_draft_` / `shaadi_draft_`).
 */
export async function loadDraftFromStorage(
  slug: string
): Promise<Record<string, any> | null> {
  let idbDraft: Record<string, any> | null = null;
  try {
    const db = await openDraftDb();
    idbDraft = await new Promise<Record<string, any> | null>((resolve) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(slug);
      req.onsuccess = () =>
        resolve(req.result && typeof req.result === "object" ? req.result : null);
      req.onerror = () => resolve(null);
    });
  } catch {
    idbDraft = null;
  }

  if (idbDraft) return idbDraft;

  if (typeof window === "undefined") return null;

  try {
    const mangalRaw = window.localStorage.getItem(`mangal_draft_${slug}`);
    const shaadiRaw = window.localStorage.getItem(`shaadi_draft_${slug}`);
    const mangalParsed = mangalRaw ? JSON.parse(mangalRaw) : null;
    const shaadiParsed = shaadiRaw ? JSON.parse(shaadiRaw) : null;

    if (mangalParsed && shaadiParsed) {
      return { ...shaadiParsed, ...mangalParsed };
    }
    return mangalParsed || shaadiParsed || null;
  } catch {
    return null;
  }
}
