/**
 * Helper for cross-country same-genre channel suggestions.
 * Drives the internal-link block on channel pages (links to 3 same-genre
 * channels from OTHER countries) — improves crawl-depth on long-tail.
 */
import manifest from '../../scripts/channel-manifest.json';
import { Genre, matchesGenre } from './genres';
import { toSlug } from '@/utils/countrySlug';
import { toChannelSlug } from '@/utils/channelSlug';

interface CountryChannels {
  [countryName: string]: string[];
}

const countries = (manifest as { countries: CountryChannels }).countries;

export interface CrossCountrySuggestion {
  channelName: string;
  channelSlug: string;
  countryName: string;
  countrySlug: string;
}

/**
 * Find up to `limit` channels matching `genre` from countries other than
 * `excludeCountryName`. Heuristic: match the genre keywords against the
 * channel name (we don't have categories in the manifest).
 */
export const getCrossCountrySameGenre = (
  genre: Genre,
  excludeCountryName: string,
  limit = 3,
): CrossCountrySuggestion[] => {
  const out: CrossCountrySuggestion[] = [];
  const seenNames = new Set<string>();
  const countryNames = Object.keys(countries);
  // Walk countries pseudo-randomly (alphabetical is fine for stable SSG)
  for (const countryName of countryNames) {
    if (countryName === excludeCountryName) continue;
    const list = countries[countryName] || [];
    for (const name of list) {
      if (seenNames.has(name)) continue;
      if (matchesGenre(name, genre)) {
        seenNames.add(name);
        out.push({
          channelName: name,
          channelSlug: toChannelSlug(name),
          countryName,
          countrySlug: toSlug(countryName),
        });
        if (out.length >= limit) return out;
        break; // one per country for diversity
      }
    }
  }
  return out;
};
