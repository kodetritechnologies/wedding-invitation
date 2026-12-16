/**
 * Lightweight Upstash Redis REST client for Vercel serverless caching.
 * Zero TCP connection pooling issues and safe no-op fallback when
 * UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN are not configured.
 */

const REDIS_TIMEOUT_MS = 1500;

export const CACHE_KEYS = {
  publicSettings: "public:settings",
  publicCategories: "public:categories",
  publicNavigation: "public:navigation",
  publicTestimonials: "public:testimonials",
  publicFaqs: (slug: string) => `public:faqs:${slug || "all"}`,
  templatesList: (category: string, format: string) =>
    `templates:list:${category || "all"}:${format || "all"}`,
  templateDetail: (slug: string) => `templates:detail:${slug}`,
  templatePreview: (slug: string, page?: number | null) =>
    `templates:preview:${slug}:p${page && page > 0 ? page : "all"}`,
} as const;

function getRedisConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/+$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;
  return { url, token };
}

export function isRedisEnabled(): boolean {
  const isProd = process.env.NODE_ENV === "production";
  const allowInDev = process.env.REDIS_CACHE_IN_DEV === "true";
  if (!isProd && !allowInDev) return false;
  return getRedisConfig() !== null;
}

/**
 * Returns CDN/browser Cache-Control headers in production only.
 * In development, returns no-store so edits and DB changes reflect immediately.
 */
export function getPublicCacheHeaders(
  sMaxAge = 300,
  staleWhileRevalidate = 3600,
  browserMaxAge = 60
): Record<string, string> {
  if (process.env.NODE_ENV !== "production") {
    return { "Cache-Control": "no-store, max-age=0" };
  }
  return {
    "Cache-Control": `public, max-age=${browserMaxAge}, s-maxage=${sMaxAge}, stale-while-revalidate=${staleWhileRevalidate}`,
  };
}

const REDIS_COOLDOWN_MS = 60_000;
let redisCooldownUntil = 0;

async function runRedisCommand<T = unknown>(command: unknown[]): Promise<T | null> {
  if (Date.now() < redisCooldownUntil) return null;
  const cfg = getRedisConfig();
  if (!cfg) return null;

  try {
    const res = await fetch(cfg.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(command),
      cache: "no-store",
      signal: AbortSignal.timeout(REDIS_TIMEOUT_MS),
    });

    if (!res.ok) {
      redisCooldownUntil = Date.now() + REDIS_COOLDOWN_MS;
      return null;
    }
    const data = (await res.json()) as { result?: T; error?: string };
    if (data.error) return null;
    return data.result ?? null;
  } catch {
    redisCooldownUntil = Date.now() + REDIS_COOLDOWN_MS;
    return null;
  }
}

export async function redisGetJson<T>(key: string): Promise<T | null> {
  const raw = await runRedisCommand<string | null>(["GET", key]);
  if (!raw || typeof raw !== "string") return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function redisSetJson(
  key: string,
  value: unknown,
  ttlSeconds = 300
): Promise<void> {
  try {
    const serialized = JSON.stringify(value);
    if (ttlSeconds > 0) {
      await runRedisCommand(["SET", key, serialized, "EX", ttlSeconds]);
    } else {
      await runRedisCommand(["SET", key, serialized]);
    }
  } catch {
    // ignore cache write errors
  }
}

export async function redisDel(...keys: string[]): Promise<void> {
  const validKeys = keys.filter(Boolean);
  if (!validKeys.length) return;
  await runRedisCommand(["DEL", ...validKeys]);
}

export async function redisDelByPrefix(prefix: string): Promise<void> {
  if (!prefix || !isRedisEnabled()) return;
  let cursor = "0";
  let iterations = 0;

  do {
    const res = await runRedisCommand<[string, string[]]>(
      ["SCAN", cursor, "MATCH", `${prefix}*`, "COUNT", 100]
    );
    if (!Array.isArray(res) || res.length < 2) break;
    cursor = String(res[0] || "0");
    const keys = Array.isArray(res[1]) ? res[1] : [];
    if (keys.length > 0) {
      await redisDel(...keys);
    }
    iterations += 1;
  } while (cursor !== "0" && iterations < 20);
}

/**
 * Cache-aside helper: reads from Redis if available; on miss, runs fetcher
 * and stores the result in Redis with TTL. Always falls back to fetcher.
 */
export async function getOrSetCache<T>(
  key: string,
  ttlSeconds: number,
  fetcher: () => Promise<T>
): Promise<T> {
  if (isRedisEnabled()) {
    const cached = await redisGetJson<T>(key);
    if (cached !== null) {
      return cached;
    }
  }

  const fresh = await fetcher();

  if (isRedisEnabled() && fresh !== null && fresh !== undefined) {
    // Fire-and-forget cache write so response is not delayed
    void redisSetJson(key, fresh, ttlSeconds);
  }

  return fresh;
}

export async function invalidateTemplateCaches(slug?: string): Promise<void> {
  if (!isRedisEnabled()) return;
  await Promise.all([
    redisDelByPrefix("templates:list:"),
    slug ? redisDel(CACHE_KEYS.templateDetail(slug)) : redisDelByPrefix("templates:detail:"),
    slug
      ? redisDelByPrefix(`templates:preview:${slug}:`)
      : redisDelByPrefix("templates:preview:"),
  ]);
}
