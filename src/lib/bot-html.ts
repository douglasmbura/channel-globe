/**
 * Leaner HTML for search-engine crawlers.
 *
 * The SSR output already contains the full, indexable content of every page.
 * Crawlers do not need the client hydration bundle, the module preloads, or the
 * duplicated <noscript> fallback — stripping them keeps the exact same visible
 * content and metadata while cutting bytes and render cost, which improves the
 * crawl budget Google spends on the ~106k URLs of this site.
 *
 * Nothing content-bearing is removed: title, meta, canonical, hreflang,
 * JSON-LD and the rendered body markup are all preserved byte-for-byte.
 */

const BOT_PATTERN =
  /(googlebot|google-inspectiontool|storebot-google|google-extended|bingbot|slurp|duckduckbot|baiduspider|yandex(bot|images)|sogou|exabot|facebot|facebookexternalhit|twitterbot|linkedinbot|embedly|quora link preview|showyoubot|outbrain|pinterest|slackbot|vkshare|w3c_validator|whatsapp|telegrambot|applebot|petalbot|seznambot|ia_archiver)/i;

export function isCrawler(userAgent: string | null): boolean {
  if (!userAgent) return false;
  return BOT_PATTERN.test(userAgent);
}

/** Strip hydration-only payloads from a fully rendered SSR HTML document. */
export function leanifyHtml(html: string): string {
  return (
    html
      // Client entry + router hydration scripts (keep JSON-LD and other typed scripts).
      .replace(/<script\b(?![^>]*type=["'](?:application\/ld\+json|text\/template)["'])[^>]*>[\s\S]*?<\/script>/gi, "")
      // Module/asset preloads only useful to a real browser.
      .replace(/<link\b[^>]*rel=["'](?:modulepreload|preload|prefetch|preconnect|dns-prefetch)["'][^>]*>/gi, "")
      // The noscript fallback duplicates content already present in the SSR body.
      .replace(/<noscript\b[\s\S]*?<\/noscript>/gi, "")
      .replace(/\n{3,}/g, "\n")
  );
}

const HTML_TYPE = /text\/html/i;

/** Wrap an SSR response, returning the lean variant for crawler user agents. */
export async function maybeServeLeanHtml(request: Request, response: Response): Promise<Response> {
  if (!isCrawler(request.headers.get("user-agent"))) return response;
  if (!response.ok) return response;
  if (!HTML_TYPE.test(response.headers.get("content-type") ?? "")) return response;

  const html = await response.text();
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  headers.set("x-rendered-for", "crawler");
  headers.set("cache-control", "public, max-age=600, s-maxage=3600");
  // Same URL can be served two ways; tell caches which one they hold.
  headers.append("vary", "User-Agent");

  return new Response(leanifyHtml(html), {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
