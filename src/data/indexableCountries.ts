/**
 * Countries that have at least one indexable channel (24/7, not geo-blocked) in the
 * catalog snapshot. Generated with src/data/channel-index.json by
 * scripts/build-channel-index.ts; small enough for the browser bundle.
 *
 * Hub pages link only to these countries, so crawlers are never sent to an empty page.
 */
import names from './indexable-countries.json';

const INDEXABLE = new Set<string>(names as string[]);

export const hasIndexableChannels = (countryName: string): boolean => INDEXABLE.has(countryName);
