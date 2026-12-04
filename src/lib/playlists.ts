/**
 * Cached access to iptv-org country playlists.
 *
 * Used by route loaders on the server (SSR) and in the browser (client navigation).
 * On Cloudflare the `cf` options cache the playlist at the edge for 6 hours, so a
 * crawler hitting thousands of channel pages does not refetch GitHub every time.
 * The in-memory map dedupes requests within one isolate / browser tab.
 */
import { countries, type Country } from "@/data/countries";
import { parseM3U, type Channel } from "@/lib/m3u";
import { getCountryBySlug } from "@/utils/countrySlug";

const TTL_MS = 6 * 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 8000;
const memory = new Map<string, { at: number; channels: Promise<Channel[]> }>();

async function fetchPlaylist(country: Country): Promise<Channel[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(country.url, {
      signal: controller.signal,
      // Cloudflare Workers edge cache; ignored by browsers.
      cf: { cacheTtl: TTL_MS / 1000, cacheEverything: true },
    } as RequestInit);
    // iptv-org removes a country's playlist when it has no streams left: that is "no channels", not an outage.
    if (res.status === 404) return [];
    if (!res.ok) throw new Error(`Playlist ${country.name}: HTTP ${res.status}`);
    return parseM3U(await res.text());
  } finally {
    clearTimeout(timer);
  }
}

/** All channels for a country, or throws when the playlist cannot be loaded. */
export function getChannelsForCountry(country: Country): Promise<Channel[]> {
  const hit = memory.get(country.url);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.channels;
  const channels = fetchPlaylist(country);
  memory.set(country.url, { at: Date.now(), channels });
  channels.catch(() => memory.delete(country.url));
  return channels;
}

export function getChannelsForCountrySlug(slug: string): Promise<Channel[]> | null {
  const country = getCountryBySlug(slug);
  return country ? getChannelsForCountry(country) : null;
}

/** Channels for many countries, skipping any playlist that fails. */
export async function getChannelsForCountries(
  list: Country[] = countries,
): Promise<{ country: Country; channels: Channel[] }[]> {
  const results = await Promise.allSettled(list.map((c) => getChannelsForCountry(c)));
  return results.flatMap((r, i) =>
    r.status === "fulfilled" ? [{ country: list[i], channels: r.value }] : [],
  );
}
