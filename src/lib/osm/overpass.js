import https from "node:https";
import { getOsmUserAgent } from "@/lib/osm/userAgent";
import { getBboxTiles } from "@/lib/osm/bbox";
import { EMAIL_SCAN_KEY } from "@/lib/osm/businessTypes";

/**
 * Public Overpass mirrors. Main FOSSGIS instance is most complete for Pakistan;
 * others are fallbacks when it is busy.
 */
const OVERPASS_URLS = [
  "https://overpass-api.de/api/interpreter",
  "https://lz4.overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];

const CHUNK_DELAY_MS = 500;
const MAX_RETRIES = 5;
const QUERY_TIMEOUT_SEC = 60;
const REQUEST_TIMEOUT_MS = 80_000;

function tagSelector(key, value) {
  if (value === null || value === undefined) {
    return `["${key}"]`;
  }
  return `["${key}"="${value}"]`;
}

function buildFilterClause(filters) {
  return filters
    .filter((f) => f.key !== EMAIL_SCAN_KEY)
    .map(({ key, value }) => tagSelector(key, value))
    .join("");
}

function bboxClause(bbox) {
  const { south, west, north, east } = bbox;
  return `(${south},${west},${north},${east})`;
}

function isEmailScan(filters) {
  return Array.isArray(filters) && filters.some((f) => f.key === EMAIL_SCAN_KEY);
}

/**
 * Lead search only needs POIs with an email on OSM.
 * Prefer nodes — ways/relations with email are rare and slower.
 */
function buildQuery(bbox, filterSets, { requireEmail = true, includeWays = false } = {}) {
  const area = bboxClause(bbox);
  const emailKeys = requireEmail ? ["email", "contact:email"] : [null];
  const geoms = includeWays ? ["node", "way"] : ["node"];

  const lines = filterSets.flatMap((filters) => {
    const emailOnly = isEmailScan(filters);
    const tagClause = emailOnly ? "" : buildFilterClause(filters);

    return emailKeys.flatMap((emailKey) => {
      const emailClause = emailKey ? `["${emailKey}"]` : "";
      if (!tagClause && !emailClause) return [];
      return geoms.map((geom) => `  ${geom}${tagClause}${emailClause}${area};`);
    });
  });

  return `
[out:json][timeout:${QUERY_TIMEOUT_SEC}];
(
${lines.join("\n")}
);
out center tags;
`.trim();
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableError(err) {
  const msg = String(err?.message || err || "").toLowerCase();
  return (
    msg.includes("timed out") ||
    msg.includes("fetch failed") ||
    msg.includes("timeout") ||
    msg.includes("econnreset") ||
    msg.includes("econnrefused") ||
    msg.includes("socket") ||
    msg.includes("network") ||
    msg.includes("overpass error 429") ||
    msg.includes("overpass error 502") ||
    msg.includes("overpass error 503") ||
    msg.includes("overpass error 504") ||
    msg.includes("invalid response") ||
    msg.includes("at capacity") ||
    msg.includes("busy") ||
    msg.includes("runtime error")
  );
}

function isPermanentBan(err) {
  const msg = String(err?.message || err || "").toLowerCase();
  return msg.includes("permanently banned");
}

function postOverpass(url, body, requestTimeoutMs = REQUEST_TIMEOUT_MS) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const payload = `data=${encodeURIComponent(body)}`;

    const req = https.request(
      {
        hostname: parsed.hostname,
        port: parsed.port || 443,
        path: parsed.pathname,
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "Content-Length": Buffer.byteLength(payload),
          "User-Agent": getOsmUserAgent(),
          Accept: "application/json",
        },
      },
      (res) => {
        let text = "";
        res.on("data", (chunk) => {
          text += chunk;
        });
        res.on("end", () => {
          resolve({ status: res.statusCode || 0, text, host: parsed.hostname });
        });
      }
    );

    req.setTimeout(requestTimeoutMs, () => {
      req.destroy(new Error(`Overpass request timed out (${parsed.hostname})`));
    });

    req.on("error", reject);
    req.write(payload);
    req.end();
  });
}

function parseOverpassBody(text, host) {
  const trimmed = String(text || "").trim();
  if (!trimmed) {
    throw new Error(`Overpass returned an empty response (${host}).`);
  }

  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) {
    const lower = trimmed.toLowerCase();
    if (lower.includes("at capacity") || lower.includes("502") || lower.includes("504")) {
      throw new Error(`Overpass is at capacity (${host}).`);
    }
    if (lower.includes("runtime error") || lower.includes("no such file")) {
      throw new Error(`Overpass mirror is down (${host}).`);
    }
    throw new Error(`Overpass returned an invalid response (${host}).`);
  }

  let data;
  try {
    data = JSON.parse(trimmed);
  } catch {
    throw new Error(`Overpass returned an invalid response (${host}).`);
  }

  if (data?.error) {
    const msg = String(data.error);
    if (msg.toLowerCase().includes("banned")) {
      throw new Error(`Overpass permanently banned this User-Agent (${host}). Update OSM contact email / UA.`);
    }
    throw new Error(`Overpass error: ${msg.slice(0, 180)}`);
  }

  // remark can be a string or array of runtime warnings
  const remark = data?.remark;
  if (typeof remark === "string" && /error/i.test(remark)) {
    throw new Error(`Overpass runtime error (${host}): ${remark.slice(0, 160)}`);
  }

  return Array.isArray(data.elements) ? data.elements : [];
}

async function runOverpassQuery(query, attempt = 0) {
  const url = OVERPASS_URLS[attempt % OVERPASS_URLS.length];

  try {
    const { status, text, host } = await postOverpass(url, query, REQUEST_TIMEOUT_MS);

    if (status < 200 || status >= 300) {
      const retryable = status === 429 || status === 502 || status === 503 || status === 504 || status === 406;
      if (retryable && attempt < MAX_RETRIES) {
        await sleep(1500 * (attempt + 1));
        return runOverpassQuery(query, attempt + 1);
      }
      throw new Error(`Overpass error ${status} (${host || "mirror"})`);
    }

    return parseOverpassBody(text, host);
  } catch (err) {
    if (isPermanentBan(err)) throw err;
    if (attempt < MAX_RETRIES && isRetryableError(err)) {
      await sleep(1500 * (attempt + 1));
      return runOverpassQuery(query, attempt + 1);
    }
    throw err;
  }
}

/** Query one tile for one or more filter sets (email-tagged POIs by default) */
export async function queryTileFilterSets(bbox, filterSets, options = {}) {
  if (!bbox || filterSets.length === 0) return [];
  const requireEmail = options.requireEmail !== false;
  const includeWays = options.includeWays === true;
  const query = buildQuery(bbox, filterSets, { requireEmail, includeWays });
  return runOverpassQuery(query);
}

/** Query full area synchronously (small areas only) */
export async function queryPoisInArea({ bbox, filterSets, onProgress, requireEmail = true }) {
  if (!bbox || filterSets.length === 0) return [];

  const tiles = getBboxTiles(bbox);
  const merged = new Map();
  let step = 0;
  const totalSteps = tiles.length * filterSets.length;

  for (let ti = 0; ti < tiles.length; ti++) {
    for (let fi = 0; fi < filterSets.length; fi++) {
      const chunk = [filterSets[fi]];
      try {
        const elements = await queryTileFilterSets(tiles[ti], chunk, { requireEmail });
        for (const el of elements) {
          merged.set(`${el.type}-${el.id}`, el);
        }
      } catch (err) {
        if (filterSets.length === 1) throw err;
        console.warn("Overpass chunk skipped:", err.message);
      }

      step += 1;
      if (onProgress) {
        await onProgress({
          step,
          totalSteps,
          tileIndex: ti,
          tileCount: tiles.length,
          leadsFound: merged.size,
        });
      }

      if (fi + 1 < filterSets.length || ti < tiles.length - 1) {
        await sleep(CHUNK_DELAY_MS);
      }
    }
  }

  return [...merged.values()];
}

export { getBboxTiles, buildQuery };
