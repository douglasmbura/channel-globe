/**
 * Builds src/data/channel-index.json (and src/data/indexable-countries.json): every country's channels, parsed with the
 * app's own parser, in a compact form the server uses for genre pages, sitemaps,
 * search and cross-country links (so those never fetch ~180 playlists per request).
 *
 * Run before each deploy:  npx tsx scripts/build-channel-index.ts
 * Override the playlist host with IPTV_BASE, e.g.
 *   IPTV_BASE=https://raw.githubusercontent.com/iptv-org/iptv/gh-pages
 */
import fs from "node:fs";
import path from "node:path";
import { countries } from "../src/data/countries";
import { parseM3U } from "../src/lib/m3u";

const DEFAULT_BASE = "https://iptv-org.github.io/iptv";
const base = process.env.IPTV_BASE?.replace(/\/$/, "");

/** [name, slug, category, logo, flags] — flags: 1 = geo-blocked, 2 = not 24/7. */
type Row = [string, string, string, string, number];

async function main() {
  const out: Record<string, Row[]> = {};
  let total = 0;
  let failed = 0;
  const queue = [...countries];
  const worker = async () => {
    for (let c = queue.shift(); c; c = queue.shift()) {
      const url = base ? c.url.replace(DEFAULT_BASE, base) : c.url;
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const channels = parseM3U(await res.text());
        out[c.name] = channels.map((ch) => [
          ch.name,
          ch.slug,
          ch.category ?? "General",
          ch.logo ?? "",
          (ch.geoBlocked ? 1 : 0) | (ch.notAlways ? 2 : 0),
        ]);
        total += channels.length;
      } catch (e) {
        failed++;
        console.warn(`! ${c.name}: ${(e as Error).message}`);
      }
    }
  };
  await Promise.all(Array.from({ length: 12 }, worker));
  if (failed > countries.length / 4) throw new Error(`${failed} playlists failed; not writing index`);

  const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
  const file = path.resolve(import.meta.dirname, "../src/data/channel-index.json");
  fs.writeFileSync(file, JSON.stringify({ generatedAt: new Date().toISOString(), countries: sorted }));
  console.log(`Wrote ${total} channels from ${Object.keys(out).length} countries to ${file}`);

  // Small list the browser can load: countries with at least one indexable channel
  // (flags 0). The watch hub and home directory link only to these.
  const indexable = Object.entries(sorted)
    .filter(([, rows]) => rows.some((r) => r[4] === 0))
    .map(([name]) => name);
  const listFile = path.resolve(import.meta.dirname, "../src/data/indexable-countries.json");
  fs.writeFileSync(listFile, JSON.stringify(indexable, null, 1) + "\n");
  console.log(`Wrote ${indexable.length} indexable countries to ${listFile}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
