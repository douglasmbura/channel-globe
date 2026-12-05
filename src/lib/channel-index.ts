/**
 * Server-side catalog built by scripts/build-channel-index.ts.
 * Import this only from server code (server functions, server routes): the JSON is
 * about 1 MB and must not end up in the browser bundle.
 */
import data from "@/data/channel-index.json";
import { countries, type Country } from "@/data/countries";
import { GENRES, matchesGenre, type Genre } from "@/data/genres";
import { toSlug } from "@/utils/countrySlug";
import type { Channel } from "@/lib/m3u";

/** tvgId: iptv-org channel id without the feed ("BBCNews.uk"), "" when the playlist has none. */
type Row = [name: string, slug: string, category: string, logo: string, flags: number, tvgId?: string];

export interface CatalogChannel {
  name: string;
  slug: string;
  category: string;
  logo: string;
  countryName: string;
  countrySlug: string;
  countryFlag: string;
  /** iptv-org channel id, e.g. "BBCNews.uk"; undefined when the playlist has none. */
  tvgId?: string;
}

const index = data as unknown as { generatedAt: string; countries: Record<string, Row[]> };
const COUNTRY_BY_NAME = new Map(countries.map((c) => [c.name, c]));

export const catalogGeneratedAt = index.generatedAt;

const toChannel = (row: Row, country: Country): CatalogChannel => ({
  name: row[0],
  slug: row[1],
  category: row[2],
  logo: row[3],
  countryName: country.name,
  countrySlug: toSlug(country.name),
  countryFlag: country.flag,
  ...(row[5] ? { tvgId: row[5] } : {}),
});

/** Indexable channels (24/7, not geo-blocked) of one country, from the snapshot. */
export function catalogChannelsFor(country: Country): CatalogChannel[] {
  return (index.countries[country.name] ?? []).filter((r) => r[4] === 0).map((r) => toChannel(r, country));
}

/**
 * Every channel of one country from the snapshot (indexable or not), in playlist
 * order and in the shape the watch pages use. The snapshot has no stream URLs, so
 * `url` is empty: callers must link to channel pages and never try to play these.
 * Used when the live playlist cannot be fetched.
 */
export function snapshotPlaylistFor(country: Country): Channel[] {
  return (index.countries[country.name] ?? []).map((r) => ({
    name: r[0],
    slug: r[1],
    url: "",
    category: r[2],
    logo: r[3],
    geoBlocked: (r[4] & 1) !== 0,
    notAlways: (r[4] & 2) !== 0,
    ...(r[5] ? { tvgId: r[5] } : {}),
    legacySlugs: [],
  }));
}

/** Every watchable (24/7, not geo-blocked) channel of every country. */
export function catalogAll(): CatalogChannel[] {
  return countries.flatMap((country) => catalogChannelsFor(country));
}

/** Every indexable channel, grouped by country (countries with none are skipped). */
export function catalogByCountry(): { country: Country; channels: CatalogChannel[] }[] {
  return countries
    .map((country) => ({ country, channels: catalogChannelsFor(country) }))
    .filter((g) => g.channels.length > 0);
}

/**
 * Channels of a genre across all countries, interleaved one country at a time so the
 * first screen is not 200 channels from one big market.
 */
export function catalogGenreChannels(genre: Genre, limit: number, excludeCountry?: string): CatalogChannel[] {
  const buckets = catalogByCountry()
    .filter((g) => g.country.name !== excludeCountry)
    .map((g) => g.channels.filter((ch) => matchesGenre(ch.category, genre)))
    .filter((b) => b.length > 0);
  const out: CatalogChannel[] = [];
  for (let i = 0; out.length < limit; i++) {
    let added = false;
    for (const b of buckets) {
      if (b[i]) {
        out.push(b[i]);
        added = true;
        if (out.length >= limit) break;
      }
    }
    if (!added) break;
  }
  return out;
}

/** Number of indexable channels per genre for a country, from the snapshot. */
export function catalogGenreCounts(country: Country): Record<string, number> {
  const chans = catalogChannelsFor(country);
  return Object.fromEntries(GENRES.map((g) => [g.slug, chans.filter((c) => matchesGenre(c.category, g)).length]));
}

export const catalogCountry = (name: string) => COUNTRY_BY_NAME.get(name);
