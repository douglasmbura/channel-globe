// Channel sitemap: built from the catalog snapshot (src/data/channel-index.json,
// refreshed by scripts/build-channel-index.ts). English-only canonicals; geo-blocked
// and part-time streams are excluded, and so are channels without facts (those pages
// are noindex, see channelHead()). Using the snapshot avoids fetching ~180
// playlists per request, which exceeds Cloudflare's subrequest limits.
import { catalogByCountry } from "@/lib/channel-index";
import { isIndexableCatalogChannel } from "@/lib/channel-details";
import { SITE_URL } from "@/lib/site";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

let cache: string | null = null;

export async function buildLiveChannelSitemap(): Promise<string> {
  if (cache) return cache;
  const seen = new Set<string>();
  const urls: string[] = [];
  for (const { channels } of catalogByCountry()) {
    for (const ch of channels) {
      if (!isIndexableCatalogChannel(ch)) continue;
      const u = `${SITE_URL}/en/watch/${ch.countrySlug}/${ch.slug}`;
      if (seen.has(u) || urls.length >= 50000) continue;
      seen.add(u);
      urls.push(`  <url>\n    <loc>${esc(u)}</loc>\n  </url>`);
    }
  }
  cache = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`;
  return cache;
}
