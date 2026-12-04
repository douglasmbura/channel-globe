export const SITE_URL = "https://cartotv.com";

/**
 * Response header a route sets (via its `headers` option) to ask src/server.ts for a
 * status the router cannot produce itself, e.g. "503". Stripped before the response leaves.
 */
export const STATUS_OVERRIDE_HEADER = "x-cartotv-status";
