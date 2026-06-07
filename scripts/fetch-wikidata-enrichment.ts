/**
 * Wikidata enrichment fetcher.
 *
 * Reads scripts/channel-manifest.json (produced by fetch-channel-manifest.ts),
 * queries Wikidata SPARQL for every unique channel name, and writes the
 * merged result to src/data/channel-enrichment.json.
 *
 * Caching: per-name cache in scripts/.cache/wikidata.json so reruns only
 * query channels not yet attempted. Failed lookups are cached as `null`
 * so we don't re-query the long tail every run; delete the cache to retry.
 *
 * Rate limiting: 1 request / second (Wikidata WDQS soft limit). Honors 429.
 *
 * Usage: bun run scripts/fetch-wikidata-enrichment.ts
 */
import fs from 'fs';
import path from 'path';

const SCRIPT_DIR = path.dirname(new URL(import.meta.url).pathname);
const MANIFEST_PATH = path.resolve(SCRIPT_DIR, 'channel-manifest.json');
const CACHE_DIR = path.resolve(SCRIPT_DIR, '.cache');
const CACHE_PATH = path.resolve(CACHE_DIR, 'wikidata.json');
const OUT_PATH = path.resolve(SCRIPT_DIR, '../src/data/channel-enrichment.json');

const SPARQL_ENDPOINT = 'https://query.wikidata.org/sparql';
const USER_AGENT = 'CartoTV-Enrichment/1.0 (https://cartotv.com; hello@cartotv.com)';

interface Enrichment {
  qid?: string;
  description?: string;
  founded?: number;
  owner?: string;
  country?: string;
  website?: string;
  wikipedia?: string;
  language?: string;
}

const toChannelSlug = (name: string): string =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

/**
 * Normalize an M3U channel name into 1-3 candidate Wikidata labels.
 * Strips quality suffixes (HD/FHD/4K/SD), geo qualifiers, encoding tags,
 * trailing channel-number prefixes, and bracketed parenthetical content.
 */
function candidateNames(raw: string): string[] {
  const cleaners: ((s: string) => string)[] = [
    s => s.replace(/\s*\[[^\]]*\]\s*/g, ' '),     // [Geo-blocked], [Backup]
    s => s.replace(/\s*\([^)]*\)\s*/g, ' '),       // (US), (Backup)
    s => s.replace(/\b(FHD|UHD|HD|SD|4K|8K|HEVC|H265|H264|1080p|720p|480p)\b/gi, ' '),
    s => s.replace(/\b(Live|Stream|Online|Free|Official)\b/gi, ' '),
    s => s.replace(/^\s*\d+[.:)\-]\s*/, ''),       // "01. CNN" → "CNN"
    s => s.replace(/\s{2,}/g, ' ').trim(),
  ];
  let cleaned = raw;
  for (const c of cleaners) cleaned = c(cleaned);

  const out = new Set<string>();
  if (raw.trim()) out.add(raw.trim());
  if (cleaned) out.add(cleaned);
  // Also try dropping a trailing single-word qualifier ("CNN International" → "CNN")
  const noTail = cleaned.replace(/\s+\S+$/, '').trim();
  if (noTail && noTail.length >= 3) out.add(noTail);
  return Array.from(out);
}

/**
 * Query Wikidata for a TV-channel match. Tries each candidate label in turn:
 *   1. Exact English label, restricted to television channels (Q1616075).
 *   2. Same with any-language label.
 *   3. mwapi free-text search on Wikidata labels, restricted to TV channels.
 * Returns the first hit.
 */
function buildExactQuery(label: string, anyLang = false): string {
  const escaped = label.replace(/["\\]/g, ' ').trim();
  const labelClause = anyLang
    ? `?item rdfs:label "${escaped}"@en, "${escaped}"@es, "${escaped}"@fr, "${escaped}"@de, "${escaped}"@pt, "${escaped}"@ar, "${escaped}"@ru . ?item rdfs:label ?lbl . FILTER(STR(?lbl) = "${escaped}")`
    : `?item rdfs:label "${escaped}"@en .`;
  return `
SELECT ?item ?desc ?inception ?ownerLabel ?countryLabel ?website ?article ?languageLabel WHERE {
  ${labelClause}
  ?item wdt:P31/wdt:P279* wd:Q1616075 .
  OPTIONAL { ?item schema:description ?desc . FILTER(LANG(?desc) = "en") }
  OPTIONAL { ?item wdt:P571 ?inception }
  OPTIONAL { ?item wdt:P127 ?owner }
  OPTIONAL { ?item wdt:P495 ?country }
  OPTIONAL { ?item wdt:P856 ?website }
  OPTIONAL { ?item wdt:P364 ?language }
  OPTIONAL {
    ?article schema:about ?item ;
             schema:isPartOf <https://en.wikipedia.org/> .
  }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
LIMIT 1`;
}

function buildSearchQuery(label: string): string {
  const escaped = label.replace(/["\\]/g, ' ').trim();
  return `
SELECT ?item ?desc ?inception ?ownerLabel ?countryLabel ?website ?article ?languageLabel WHERE {
  SERVICE wikibase:mwapi {
    bd:serviceParam wikibase:api "EntitySearch" ;
                    wikibase:endpoint "www.wikidata.org" ;
                    mwapi:search "${escaped}" ;
                    mwapi:language "en" .
    ?item wikibase:apiOutputItem mwapi:item .
  }
  ?item wdt:P31/wdt:P279* wd:Q1616075 .
  OPTIONAL { ?item schema:description ?desc . FILTER(LANG(?desc) = "en") }
  OPTIONAL { ?item wdt:P571 ?inception }
  OPTIONAL { ?item wdt:P127 ?owner }
  OPTIONAL { ?item wdt:P495 ?country }
  OPTIONAL { ?item wdt:P856 ?website }
  OPTIONAL { ?item wdt:P364 ?language }
  OPTIONAL {
    ?article schema:about ?item ;
             schema:isPartOf <https://en.wikipedia.org/> .
  }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
LIMIT 1`;
}

async function runQuery(query: string): Promise<Enrichment | null> {
  const url = `${SPARQL_ENDPOINT}?query=${encodeURIComponent(query)}&format=json`;
  let attempt = 0;
  while (attempt < 3) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'application/sparql-results+json' },
      });
      if (res.status === 429) {
        const wait = Number(res.headers.get('retry-after') || 5) * 1000;
        await sleep(wait);
        attempt++;
        continue;
      }
      if (!res.ok) return null;
      const json = await res.json();
      const b = json.results?.bindings?.[0];
      if (!b) return null;
      const qid = b.item?.value?.split('/').pop();
      const inception = b.inception?.value ? new Date(b.inception.value).getFullYear() : undefined;
      const out: Enrichment = { qid };
      if (b.desc?.value) out.description = b.desc.value;
      if (inception && !Number.isNaN(inception)) out.founded = inception;
      if (b.ownerLabel?.value) out.owner = b.ownerLabel.value;
      if (b.countryLabel?.value) out.country = b.countryLabel.value;
      if (b.website?.value) out.website = b.website.value;
      if (b.article?.value) out.wikipedia = b.article.value;
      if (b.languageLabel?.value) out.language = b.languageLabel.value;
      return out;
    } catch {
      attempt++;
      await sleep(2000);
    }
  }
  return null;
}

async function queryWikidata(name: string): Promise<Enrichment | null> {
  const candidates = candidateNames(name);
  // 1. Exact English label
  for (const c of candidates) {
    const r = await runQuery(buildExactQuery(c, false));
    if (r) return r;
    await sleep(400);
  }
  // 2. EntitySearch fallback (uses Wikidata's own fuzzy search)
  const first = candidates[0];
  if (first) {
    const r = await runQuery(buildSearchQuery(first));
    if (r) return r;
  }
  return null;
}

async function main() {
  if (!fs.existsSync(MANIFEST_PATH)) {
    console.error(`Channel manifest not found at ${MANIFEST_PATH}. Run fetch-channel-manifest first.`);
    process.exit(1);
  }

  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf-8'));
  const allNames = new Set<string>();
  for (const channels of Object.values(manifest.countries as Record<string, string[]>)) {
    for (const name of channels) allNames.add(name);
  }
  console.log(`Found ${allNames.size} unique channel names.`);

  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const cache: Record<string, Enrichment | null> = fs.existsSync(CACHE_PATH)
    ? JSON.parse(fs.readFileSync(CACHE_PATH, 'utf-8'))
    : {};

  let processed = 0;
  let hits = 0;
  let newQueries = 0;

  for (const name of allNames) {
    const slug = toChannelSlug(name);
    if (!slug) continue;
    if (slug in cache) {
      if (cache[slug]) hits++;
      processed++;
      continue;
    }
    const result = await queryWikidata(name);
    cache[slug] = result;
    newQueries++;
    if (result) hits++;
    processed++;
    if (processed % 25 === 0) {
      fs.writeFileSync(CACHE_PATH, JSON.stringify(cache, null, 2));
      console.log(`[${processed}/${allNames.size}] hits: ${hits}, queries this run: ${newQueries}`);
    }
    await sleep(1100); // Polite rate-limit
  }

  fs.writeFileSync(CACHE_PATH, JSON.stringify(cache, null, 2));

  // Filter out nulls when writing the production enrichment file.
  const out: Record<string, Enrichment> = {};
  for (const [slug, val] of Object.entries(cache)) {
    if (val) out[slug] = val;
  }
  fs.writeFileSync(OUT_PATH, JSON.stringify(out, null, 2));
  console.log(`Done. ${hits} channels enriched out of ${allNames.size} (${((hits / allNames.size) * 100).toFixed(1)}%).`);
  console.log(`Wrote ${OUT_PATH}`);
}

main().catch(err => { console.error(err); process.exit(1); });
