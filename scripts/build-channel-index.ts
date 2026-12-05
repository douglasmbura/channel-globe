/**
 * Builds the server-side catalog snapshot:
 *
 *  - src/data/channel-index.json: every country's channels, parsed with the app's own
 *    parser, in a compact form the server uses for genre pages, sitemaps, search and
 *    cross-country links (so those never fetch ~180 playlists per request).
 *  - src/data/indexable-countries.json: countries with at least one watchable channel.
 *  - src/data/channel-details.json: facts about each playlist channel from iptv-org's
 *    channel database (https://iptv-org.github.io/api/channels.json), joined on the
 *    playlist tvg-id. NSFW and closed channels get no facts at all.
 *
 * Wikidata/Wikipedia descriptions are fetched separately by
 * scripts/fetch-channel-wiki.ts, which writes src/data/channel-wiki.json. QIDs found
 * there are copied into channel-details.json here, so either script can run first.
 *
 * Run before each deploy:  npx tsx scripts/build-channel-index.ts
 * Override the playlist host with IPTV_BASE and the database host with IPTV_API_BASE, e.g.
 *   IPTV_BASE=https://raw.githubusercontent.com/iptv-org/iptv/gh-pages \
 *   IPTV_API_BASE=https://raw.githubusercontent.com/iptv-org/api/gh-pages
 */
import fs from "node:fs";
import path from "node:path";
import { countries } from "../src/data/countries";
import { parseM3U } from "../src/lib/m3u";
import type { ChannelDetails, ChannelDetailsFile, ChannelWikiFile } from "../src/lib/channel-details-types";

const DEFAULT_BASE = "https://iptv-org.github.io/iptv";
const base = process.env.IPTV_BASE?.replace(/\/$/, "");
const apiBase = (process.env.IPTV_API_BASE ?? "https://iptv-org.github.io/api").replace(/\/$/, "");

/**
 * [name, slug, category, logo, flags, tvgId] — flags: 1 = geo-blocked, 2 = not 24/7.
 * tvgId is the playlist's id with its feed ("DW.de@Russian"), "" when the playlist has none.
 */
type Row = [string, string, string, string, number, string];

const DATA_DIR = path.resolve(import.meta.dirname, "../src/data");

/* iptv-org database shapes (only the fields we read). */
interface ApiChannel {
  id: string;
  name: string;
  owners: string[];
  country: string;
  categories: string[];
  is_nsfw: boolean;
  launched: string | null;
  closed: string | null;
  website: string | null;
}
interface ApiFeed {
  channel: string;
  id: string;
  is_main: boolean;
  broadcast_area: string[];
  languages: string[];
}
type Named = { code?: string; id?: string; name: string };

async function getJson<T>(name: string): Promise<T> {
  const url = `${apiBase}/${name}.json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return (await res.json()) as T;
}

/** "BBCNews.uk@SD" → "BBCNews.uk" (the database keys channels without the feed). */
const channelIdOf = (tvgId?: string) => (tvgId ?? "").split("@")[0].trim();

async function buildIndex(): Promise<Record<string, Row[]>> {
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
          (ch.tvgId ?? "").trim(),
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
  console.log(`Parsed ${total} channels from ${Object.keys(out).length} countries`);
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
}

async function buildDetails(index: Record<string, Row[]>): Promise<ChannelDetailsFile> {
  const [apiChannels, feeds, languages, cities, categories] = await Promise.all([
    getJson<ApiChannel[]>("channels"),
    getJson<ApiFeed[]>("feeds"),
    getJson<Named[]>("languages"),
    getJson<Named[]>("cities"),
    getJson<Named[]>("categories"),
  ]);
  const langName = new Map(languages.map((l) => [l.code!, l.name]));
  const cityName = new Map(cities.map((c) => [c.code!, c.name]));
  const categoryName = new Map(categories.map((c) => [c.id!, c.name]));
  const byId = new Map(apiChannels.map((c) => [c.id, c]));
  const feedsByChannel = new Map<string, ApiFeed[]>();
  for (const f of feeds) {
    const list = feedsByChannel.get(f.channel) ?? [];
    list.push(f);
    feedsByChannel.set(f.channel, list);
  }

  // QIDs already resolved by scripts/fetch-channel-wiki.ts.
  const wikiFile = path.join(DATA_DIR, "channel-wiki.json");
  const wiki: ChannelWikiFile["channels"] = fs.existsSync(wikiFile)
    ? (JSON.parse(fs.readFileSync(wikiFile, "utf8")) as ChannelWikiFile).channels
    : {};

  // Channel ids in the playlists, and the feeds each one is played from.
  const wanted = new Map<string, Set<string>>();
  for (const rows of Object.values(index))
    for (const r of rows) {
      const id = channelIdOf(r[5]);
      if (!id) continue;
      const feeds = wanted.get(id) ?? new Set<string>();
      const feed = r[5].split("@")[1];
      if (feed) feeds.add(feed);
      wanted.set(id, feeds);
    }

  const channels: Record<string, ChannelDetails> = {};
  const skipped: ChannelDetailsFile["skipped"] = {};
  let unmatched = 0;
  for (const id of [...wanted.keys()].sort()) {
    const c = byId.get(id);
    if (!c) {
      unmatched++;
      continue;
    }
    // NSFW and closed channels are left out entirely: no facts, so their pages stay noindex.
    if (c.is_nsfw || c.closed) {
      skipped[id] = { is_nsfw: c.is_nsfw, closed: c.closed };
      continue;
    }
    const chFeeds = feedsByChannel.get(id) ?? [];
    const main = chFeeds.find((f) => f.is_main) ?? chFeeds[0];
    const langCodes = main?.languages?.length ? main.languages : [...new Set(chFeeds.flatMap((f) => f.languages))];
    // A city only when the main feed is aimed at exactly one city ("ct/USNYC").
    const area = main?.broadcast_area ?? [];
    const city = area.length === 1 && area[0].startsWith("ct/") ? cityName.get(area[0].slice(3)) : undefined;
    const launchedYear = c.launched ? Number(c.launched.slice(0, 4)) : NaN;

    const d: ChannelDetails = { country: c.country };
    if (c.owners?.length) d.owners = c.owners;
    if (Number.isFinite(launchedYear)) d.launched = launchedYear;
    if (c.website && /^https?:\/\//i.test(c.website)) d.website = c.website;
    const langs = langCodes.map((l) => langName.get(l)).filter((n): n is string => !!n);
    if (langs.length) d.languages = langs;
    // Feeds played in a different language than the main one (DW.de@Russian vs DW.de@Deutsch).
    for (const feedId of wanted.get(id)!) {
      const feed = chFeeds.find((f) => f.id === feedId);
      const names = (feed?.languages ?? []).map((l) => langName.get(l)).filter((n): n is string => !!n);
      if (names.length && names.join() !== langs.join()) (d.feedLanguages ??= {})[feedId] = names;
    }
    if (city) d.city = city;
    const cats = (c.categories ?? []).map((k) => categoryName.get(k) ?? k);
    if (cats.length) d.categories = cats;
    if (wiki[id]?.qid) d.qid = wiki[id].qid;
    channels[id] = d;
  }
  console.log(
    `Details: ${Object.keys(channels).length} channels, ${Object.keys(skipped).length} skipped (NSFW/closed), ` +
      `${unmatched} tvg-ids not in the database`,
  );
  return {
    generatedAt: new Date().toISOString(),
    source: `${apiBase}/channels.json`,
    channels,
    skipped,
  };
}

async function main() {
  const sorted = await buildIndex();
  // Fetch the database before writing anything, so a failure leaves all files consistent.
  const details = await buildDetails(sorted);

  const file = path.join(DATA_DIR, "channel-index.json");
  fs.writeFileSync(file, JSON.stringify({ generatedAt: new Date().toISOString(), countries: sorted }));
  console.log(`Wrote ${file}`);

  const detailsFile = path.join(DATA_DIR, "channel-details.json");
  fs.writeFileSync(detailsFile, JSON.stringify(details, null, 0) + "\n");
  console.log(`Wrote ${detailsFile}`);

  // Small list the browser can load: countries with at least one indexable channel
  // (flags 0). The watch hub and home directory link only to these.
  const indexable = Object.entries(sorted)
    .filter(([, rows]) => rows.some((r) => r[4] === 0))
    .map(([name]) => name);
  const listFile = path.join(DATA_DIR, "indexable-countries.json");
  fs.writeFileSync(listFile, JSON.stringify(indexable, null, 1) + "\n");
  console.log(`Wrote ${indexable.length} indexable countries to ${listFile}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
