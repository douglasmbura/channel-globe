// Live channel sitemap: built from the current iptv-org playlists at request
// time, so new/removed channels appear automatically. English-only canonicals
// (channel copy is English); geo-blocked and part-time streams are excluded.
import { countries } from "@/data/countries";
import { isIndexableChannel } from "@/lib/m3u";
import { getChannelsForCountry } from "@/lib/playlists";
import { toSlug } from "@/utils/countrySlug";
import { SITE_URL } from "@/lib/site";

const TTL = 6 * 60 * 60 * 1000;
let cache: { at: number; xml: string } | null = null;

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function buildLiveChannelSitemap(): Promise<string> {
  if (cache && Date.now() - cache.at < TTL) return cache.xml;
  const seen = new Set<string>();
  const results = await Promise.allSettled(
    countries.map(async (c) => {
      const cs = toSlug(c.name);
      return (await getChannelsForCountry(c))
        .filter(isIndexableChannel)
        .map((ch) => `${SITE_URL}/en/watch/${cs}/${ch.slug}`);
    }),
  );
  const urls: string[] = [];
  for (const r of results) {
    if (r.status !== "fulfilled") continue;
    for (const u of r.value) {
      if (seen.has(u) || urls.length >= 50000) continue;
      seen.add(u);
      urls.push(`  <url>\n    <loc>${esc(u)}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.6</priority>\n  </url>`);
    }
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`;
  if (urls.length) cache = { at: Date.now(), xml };
  return xml;
}
