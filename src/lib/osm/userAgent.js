/**
 * OSM services (Nominatim / Overpass) require an identifying User-Agent with contact info.
 * Never fall back to a generic address — overpass-api.de permanently bans some of those.
 */
export function getOsmUserAgent() {
  const email =
    process.env.ADMIN_GOOGLE_EMAIL ||
    process.env.GMAIL_USER ||
    process.env.CONTACT_TO_EMAIL ||
    process.env.OSM_CONTACT_EMAIL ||
    null;

  if (!email) {
    console.warn(
      "OSM User-Agent: set ADMIN_GOOGLE_EMAIL (or GMAIL_USER / CONTACT_TO_EMAIL) so Overpass does not ban this app."
    );
  }

  const contact = email || "localhost-dev";
  return `HamzaDev-OSM/1.2 (contact: ${contact}; lead-search)`;
}
