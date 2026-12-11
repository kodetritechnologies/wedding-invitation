/**
 * Lightweight client-side in-memory + in-flight promise cache for public API
 * endpoints so multiple components (Header, Footer, FloatingWhatsApp, pages)
 * do not fire duplicate network requests for the same data.
 */

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const TTL_MS = 60_000;
const dataCache = new Map<string, CacheEntry<unknown>>();
const inflightCache = new Map<string, Promise<unknown>>();

async function fetchCachedJson<T>(url: string): Promise<T | null> {
  const now = Date.now();
  const cached = dataCache.get(url);
  if (cached && cached.expiresAt > now) {
    return cached.data as T;
  }

  const inflight = inflightCache.get(url);
  if (inflight) {
    return inflight as Promise<T | null>;
  }

  const promise = fetch(url)
    .then(async (res) => {
      if (!res.ok) return null;
      const json = (await res.json()) as T;
      dataCache.set(url, { data: json, expiresAt: Date.now() + TTL_MS });
      return json;
    })
    .catch(() => null)
    .finally(() => {
      inflightCache.delete(url);
    });

  inflightCache.set(url, promise);
  return promise;
}

export function fetchPublicSettings<T = Record<string, any>>() {
  return fetchCachedJson<{ success: boolean; settings?: T }>("/api/public/settings");
}

export function fetchPublicCategories<T = any>() {
  return fetchCachedJson<{ success: boolean; categories?: T[] }>("/api/public/categories");
}

export function fetchPublicNavigation<T = any>() {
  return fetchCachedJson<{ success: boolean; navItems?: T[] }>("/api/public/navigation");
}

export function fetchPublicTemplates<T = any>() {
  return fetchCachedJson<{ success: boolean; templates?: T[]; defaultTemplate?: T | null }>(
    "/api/templates"
  );
}
