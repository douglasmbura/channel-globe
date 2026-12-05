/**
 * Per-channel facts for channel pages, from src/data/channel-details.json (iptv-org's
 * channel database, joined by scripts/build-channel-index.ts) and
 * src/data/channel-wiki.json (Wikidata/Wikipedia, scripts/fetch-channel-wiki.ts).
 *
 * Server-only: the JSON is large and must not end up in the browser bundle. Pages get
 * these facts through getChannelFacts() in catalog.functions.ts.
 */
import detailsData from "@/data/channel-details.json";
import wikiData from "@/data/channel-wiki.json";
import { catalogAll, type CatalogChannel } from "@/lib/channel-index";
import type {
  ChannelDetailsFile,
  ChannelWikiFile,
} from "@/lib/channel-details-types";
import { hasChannelFacts, type ChannelFacts } from "@/lib/channel-facts";

const details = detailsData as unknown as ChannelDetailsFile;
const wiki = wikiData as unknown as ChannelWikiFile;

/** "BBCNews.uk@SD" → "BBCNews.uk". */
export const channelIdOf = (tvgId?: string) =>
  (tvgId ?? "").split("@")[0].trim();

/** Facts for one channel, or null when it has no tvg-id, is unknown, NSFW or closed. */
export function channelFactsFor(tvgId?: string): ChannelFacts | null {
  const id = channelIdOf(tvgId);
  if (!id || details.skipped[id]) return null;
  const d = details.channels[id];
  const w = wiki.channels[id];
  if (!d && !w) return null;
  const { feedLanguages, ...rest } = d ?? { country: "" };
  const feed = (tvgId ?? "").split("@")[1]?.trim();
  const languages = (feed && feedLanguages?.[feed]) || rest.languages;
  return {
    id,
    ...rest,
    ...(languages && { languages }),
    ...(w && { wiki: w }),
    detailsSource: details.source,
  };
}

/** True when a catalog channel (already 24/7 and not geo-blocked) carries enough facts to be indexed. */
export const isIndexableCatalogChannel = (ch: CatalogChannel) =>
  hasChannelFacts(channelFactsFor(ch.tvgId));

let byLanguage: Map<string, CatalogChannel[]> | null = null;

/**
 * Up to `limit` indexable channels that share a language with this one. Channels of the
 * same playlist category come first; within each group the same country comes first,
 * then other countries one at a time so one big market does not fill the list.
 */
export function sameLanguageChannels(
  facts: ChannelFacts | null,
  current: { slug: string; countryName: string; category?: string },
  limit = 6,
): CatalogChannel[] {
  const lang = facts?.languages?.[0];
  if (!lang) return [];
  if (!byLanguage) {
    byLanguage = new Map();
    for (const ch of catalogAll()) {
      const f = channelFactsFor(ch.tvgId);
      if (!hasChannelFacts(f)) continue;
      for (const l of f!.languages ?? []) {
        const list = byLanguage.get(l) ?? [];
        list.push(ch);
        byLanguage.set(l, list);
      }
    }
  }
  const pool = (byLanguage.get(lang) ?? []).filter(
    (ch) =>
      !(ch.slug === current.slug && ch.countryName === current.countryName),
  );
  const out: CatalogChannel[] = [];
  const sameCategory = pool.filter((ch) => ch.category === current.category);
  const otherCategory = pool.filter((ch) => ch.category !== current.category);
  for (const group of [sameCategory, otherCategory]) {
    if (out.length >= limit) break;
    out.push(
      ...interleaveByCountry(group, current.countryName, limit - out.length),
    );
  }
  return out;
}

/** Home country first, then one channel per other country in turn. */
function interleaveByCountry(
  pool: CatalogChannel[],
  home: string,
  limit: number,
): CatalogChannel[] {
  const out = pool.filter((ch) => ch.countryName === home).slice(0, limit);
  const buckets = new Map<string, CatalogChannel[]>();
  for (const ch of pool) {
    if (ch.countryName === home) continue;
    const b = buckets.get(ch.countryName) ?? [];
    b.push(ch);
    buckets.set(ch.countryName, b);
  }
  const lists = [...buckets.values()];
  for (let i = 0; out.length < limit; i++) {
    let added = false;
    for (const b of lists) {
      if (b[i] && out.length < limit) {
        out.push(b[i]);
        added = true;
      }
    }
    if (!added) break;
  }
  return out;
}
