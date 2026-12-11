/** Normalize lead website strings into absolute http(s) URLs. */
export function normalizeWebsiteUrl(raw) {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return null;

  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    if (!parsed.hostname) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Soft heuristics — warn without a network check.
 * Returns { level: "ok"|"warn", reasons: string[] }
 */
export function getWebsiteSoftWarnings(raw) {
  const trimmed = String(raw || "").trim();
  const reasons = [];

  if (!trimmed) {
    return { level: "ok", reasons };
  }

  if (/\s/.test(trimmed)) {
    reasons.push("URL contains spaces");
  }

  if (!/^https?:\/\//i.test(trimmed)) {
    reasons.push("Missing http/https — will try https://");
  }

  const normalized = normalizeWebsiteUrl(trimmed);
  if (!normalized) {
    reasons.push("URL looks invalid");
    return { level: "warn", reasons };
  }

  let host = "";
  try {
    const parsed = new URL(normalized);
    host = parsed.hostname.toLowerCase();

    if (parsed.protocol === "http:") {
      reasons.push("Uses http (not https)");
    }

    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
      reasons.push("Host is an IP address");
    }

    if (host === "localhost" || host.endsWith(".local")) {
      reasons.push("Local/dev host");
    }

    if (!host.includes(".")) {
      reasons.push("Host has no domain suffix");
    }

    // Very rough junk signals — soft only
    if (/\.(tk|ml|ga|cf|gq)$/i.test(host)) {
      reasons.push("Uncommon free TLD — double-check");
    }
  } catch {
    reasons.push("Could not parse host");
  }

  return {
    level: reasons.length ? "warn" : "ok",
    reasons,
  };
}

export function websiteDisplayHost(raw) {
  const normalized = normalizeWebsiteUrl(raw);
  if (!normalized) return String(raw || "").trim() || "—";
  try {
    return new URL(normalized).hostname.replace(/^www\./i, "");
  } catch {
    return String(raw).trim();
  }
}
