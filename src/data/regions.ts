import { countries, Country } from './countries';
import { africaSEO } from './seo/africa';
import { americasSEO } from './seo/americas';
import { europeSEO } from './seo/europe';
import { asiaOceaniaSEO } from './seo/asia-oceania';

export interface Region {
  slug: string;
  name: string;
  countries: Country[];
}

const SETS: { slug: string; name: string; keys: Set<string> }[] = [
  { slug: 'africa', name: 'Africa', keys: new Set(Object.keys(africaSEO)) },
  { slug: 'americas', name: 'Americas', keys: new Set(Object.keys(americasSEO)) },
  { slug: 'europe', name: 'Europe', keys: new Set(Object.keys(europeSEO)) },
  { slug: 'asia-oceania', name: 'Asia & Oceania', keys: new Set(Object.keys(asiaOceaniaSEO)) },
];

/** Fallback classification by coordinates for countries missing from the SEO sets. */
const byCoords = (c: Country): string => {
  if (c.lng >= -170 && c.lng <= -25) return 'americas';
  if (c.lat < 37 && c.lng > -25 && c.lng < 52) return 'africa';
  if (c.lng >= -25 && c.lng <= 45 && c.lat >= 34) return 'europe';
  return 'asia-oceania';
};

const buckets: Record<string, Country[]> = {
  africa: [], americas: [], europe: [], 'asia-oceania': [],
};

for (const country of countries) {
  const match = SETS.find((s) => s.keys.has(country.name));
  buckets[match ? match.slug : byCoords(country)].push(country);
}

export const REGIONS: Region[] = SETS.map((s) => ({
  slug: s.slug,
  name: s.name,
  countries: buckets[s.slug].sort((a, b) => a.name.localeCompare(b.name)),
}));

export const getRegionBySlug = (slug: string): Region | undefined =>
  REGIONS.find((r) => r.slug === slug);
