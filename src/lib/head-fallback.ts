/**
 * Sitewide fallback <title> and <meta name="description">.
 *
 * They live in the root route head() so every page answers with a browser title in
 * the very first response (tabs, bookmarks, crawlers). Pages that render their own
 * title/description through SEOHead would otherwise send Google two of each, which
 * is exactly the duplicate-metadata problem the SEO audit flagged, so this module
 * also removes the fallback whenever a page-specific value is present.
 */
export const DEFAULT_TITLE = "CartoTV – Watch Free Live TV Channels Worldwide";

export const DEFAULT_DESCRIPTION =
  "Stream 10,000+ free live TV channels from 179 countries on an interactive 3D globe. No registration, no subscription.";

function escapeForRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const DEFAULT_TITLE_RE = new RegExp(
  `<title[^>]*>\\s*${escapeForRegExp(DEFAULT_TITLE)}\\s*</title>`,
  "i",
);

const DEFAULT_DESCRIPTION_RE = new RegExp(
  `<meta[^>]*content="${escapeForRegExp(DEFAULT_DESCRIPTION)}"[^>]*>`,
  "i",
);

/** Remove the sitewide fallback title/description when the page already has its own. */
export function stripHeadFallbacks(html: string): string {
  let out = html;

  const titles = out.match(/<title[^>]*>[\s\S]*?<\/title>/gi) ?? [];
  if (titles.length > 1) {
    out = out.replace(DEFAULT_TITLE_RE, "");
  }

  const descriptions = out.match(/<meta[^>]*name=["']description["'][^>]*>/gi) ?? [];
  if (descriptions.length > 1) {
    out = out.replace(DEFAULT_DESCRIPTION_RE, "");
  }

  return out;
}

/** Response-level wrapper: keeps status and headers, drops a stale content-length. */
export async function dedupeHeadFallbacks(response: Response): Promise<Response> {
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("text/html")) return response;

  const html = await response.clone().text();
  const next = stripHeadFallbacks(html);
  if (next === html) return response;

  const headers = new Headers(response.headers);
  headers.delete("content-length");

  return new Response(next, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
