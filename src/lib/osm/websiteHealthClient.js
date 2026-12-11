/**
 * Shared in-browser cache + single-flight queue for website health checks.
 * Background checks dedupe by normalized URL.
 */

const cache = new Map(); // key -> result
const inflight = new Map(); // key -> Promise
const listeners = new Map(); // key -> Set<fn>

function notify(key) {
  const set = listeners.get(key);
  if (!set) return;
  const value = cache.get(key);
  for (const fn of set) fn(value);
}

export function getCachedWebsiteHealth(key) {
  return cache.get(key) || null;
}

export function subscribeWebsiteHealth(key, fn) {
  if (!listeners.has(key)) listeners.set(key, new Set());
  listeners.get(key).add(fn);
  return () => {
    listeners.get(key)?.delete(fn);
    if (listeners.get(key)?.size === 0) listeners.delete(key);
  };
}

export async function checkWebsiteHealth(rawUrl, { force = false } = {}) {
  const key = String(rawUrl || "").trim();
  if (!key) return null;

  if (!force && cache.has(key)) return cache.get(key);
  if (!force && inflight.has(key)) return inflight.get(key);

  const pending = (async () => {
    cache.set(key, { state: "checking", ok: null, status: null, error: null, ms: null });
    notify(key);

    try {
      const res = await fetch(
        `/api/admin/osm/website-check?url=${encodeURIComponent(key)}`,
        { credentials: "include" }
      );
      const data = await res.json();
      const result = data?.success
        ? data.data?.[key] || data.data?.[Object.keys(data.data || {})[0]]
        : null;

      const next = result
        ? {
            state: result.state || (result.ok ? "ok" : "broken"),
            ok: Boolean(result.ok),
            status: result.status,
            error: result.error || null,
            finalUrl: result.finalUrl || null,
            ms: result.ms ?? null,
          }
        : {
            state: "unreachable",
            ok: false,
            status: null,
            error: data?.error || "Check failed",
            finalUrl: null,
            ms: null,
          };

      cache.set(key, next);
      notify(key);
      return next;
    } catch (err) {
      const next = {
        state: "unreachable",
        ok: false,
        status: null,
        error: err?.message || "Check failed",
        finalUrl: null,
        ms: null,
      };
      cache.set(key, next);
      notify(key);
      return next;
    } finally {
      inflight.delete(key);
    }
  })();

  inflight.set(key, pending);
  return pending;
}

/** Kick off checks for many URLs without awaiting (background). */
export function queueWebsiteHealthChecks(urls) {
  const unique = [...new Set((urls || []).map((u) => String(u || "").trim()).filter(Boolean))];
  for (const url of unique) {
    if (cache.has(url) || inflight.has(url)) continue;
    // Stagger slightly so the server isn't slammed
    const delay = Math.floor(Math.random() * 400);
    setTimeout(() => {
      checkWebsiteHealth(url).catch(() => {});
    }, delay);
  }
}
