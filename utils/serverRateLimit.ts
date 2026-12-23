import "server-only";

type Entry = { count: number; resetAt: number };

const stores = new Map<string, Map<string, Entry>>();
const MAX_CLIENTS_PER_LIMITER = 10_000;

export function getClientIp(headers: Headers) {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip") ||
    "unknown"
  );
}

export function checkRateLimit(
  namespace: string,
  clientId: string,
  limit: number,
  windowMs = 60_000,
) {
  const now = Date.now();
  let store = stores.get(namespace);
  if (!store) {
    store = new Map();
    stores.set(namespace, store);
  }

  if (store.size >= MAX_CLIENTS_PER_LIMITER) {
    for (const [key, entry] of store) {
      if (entry.resetAt <= now) store.delete(key);
    }
    if (store.size >= MAX_CLIENTS_PER_LIMITER) {
      const oldestKey = store.keys().next().value as string | undefined;
      if (oldestKey) store.delete(oldestKey);
    }
  }

  const current = store.get(clientId);
  if (!current || current.resetAt <= now) {
    store.set(clientId, { count: 1, resetAt: now + windowMs });
    return { limited: false, retryAfter: Math.ceil(windowMs / 1000) };
  }

  current.count += 1;
  return {
    limited: current.count > limit,
    retryAfter: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
  };
}
