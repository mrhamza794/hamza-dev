import { requireAdmin } from "@/lib/requireAdmin";
import { normalizeWebsiteUrl } from "@/lib/osm/websiteUrl";
import { sendJson, methodNotAllowed } from "@/lib/pagesApi";

export const config = {
  api: {
    externalResolver: true,
  },
  maxDuration: 30,
};

const REQUEST_TIMEOUT_MS = 10_000;

async function probeUrl(url) {
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    // Prefer HEAD (cheap). Some hosts reject HEAD — fall back to GET.
    let res = await fetch(url, {
      method: "HEAD",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": "HamzaDev-OSM/1.2 (website-health-check; contact: admin)",
        Accept: "*/*",
      },
    });

    if (res.status === 405 || res.status === 501 || res.status === 403) {
      res = await fetch(url, {
        method: "GET",
        redirect: "follow",
        signal: controller.signal,
        headers: {
          "User-Agent": "HamzaDev-OSM/1.2 (website-health-check; contact: admin)",
          Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
        },
      });
      // Don't download the whole body
      try {
        await res.body?.cancel?.();
      } catch {
        /* ignore */
      }
    }

    const ms = Date.now() - started;
    const status = res.status;
    const ok = status >= 200 && status < 400;

    return {
      ok,
      status,
      finalUrl: res.url || url,
      ms,
      state: ok ? "ok" : "broken",
      error: ok ? null : `HTTP ${status}`,
    };
  } catch (err) {
    const ms = Date.now() - started;
    const msg = err?.name === "AbortError" ? "Timed out" : err?.message || "Request failed";
    return {
      ok: false,
      status: null,
      finalUrl: url,
      ms,
      state: "unreachable",
      error: msg,
    };
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req, res) {
  if (!(await requireAdmin(req, res))) return;

  if (req.method !== "GET" && req.method !== "POST") {
    return methodNotAllowed(res, ["GET", "POST"]);
  }

  try {
    let urls = [];
    if (req.method === "GET") {
      const one = String(req.query.url || "").trim();
      if (one) urls = [one];
    } else {
      const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
      urls = Array.isArray(body.urls) ? body.urls : body.url ? [body.url] : [];
    }

    urls = [...new Set(urls.map((u) => String(u || "").trim()).filter(Boolean))].slice(0, 25);

    if (urls.length === 0) {
      return sendJson(res, 400, { success: false, error: "url is required" });
    }

    const results = {};
    // Sequential keeps us polite to remote hosts and avoids burst timeouts
    for (const raw of urls) {
      const normalized = normalizeWebsiteUrl(raw);
      if (!normalized) {
        results[raw] = {
          ok: false,
          status: null,
          finalUrl: null,
          ms: 0,
          state: "broken",
          error: "Invalid URL",
        };
        continue;
      }
      results[raw] = await probeUrl(normalized);
      results[normalized] = results[raw];
    }

    return sendJson(res, 200, { success: true, data: results });
  } catch (error) {
    console.error("Website check error:", error);
    return sendJson(res, 500, { success: false, error: "Website check failed" });
  }
}
