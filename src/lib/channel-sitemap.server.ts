// Live channel sitemap: built from the current iptv-org playlists at request
// time, so new/removed channels appear automatically. English-only canonicals
// (channel copy is English); geo-blocked and part-time streams are excluded.
import { countries, parseM3U } from "@/data/countries";
import { toChannelSlug } from "@/utils/channelSlug";
import { toSlug } from "@/utils/countrySlug";
import { SITE_URL } from "@/lib/site";

const EXCLUDE = /\[(geo-blocked|not 24\/7)\]/i;
const TTL = 6 * 60 * 60 * 1000;
let cache: { at: number; xml: string } | null = null;

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function buildLiveChannelSitemap(): Promise<string> {
  if (cache && Date.now() - cache.at < TTL) return cache.xml;
  const seen = new Set<string>();
  const results = await Promise.allSettled(
    countries.map(async (c) => {
      const res = await fetch(c.url);
      if (!res.ok) return [] as string[];
      const cs = toSlug(c.name);
      return parseM3U(await res.text())
        .filter((ch) => !EXCLUDE.test(ch.name))
        .map((ch) => toChannelSlug(ch.name))
        .filter(Boolean)
        .map((slug) => `${SITE_URL}/en/watch/${cs}/${slug}`);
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
