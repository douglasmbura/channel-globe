## Goal

Ship two high-ROI SEO expansions:

- **(A) Genre × Country matrix pages** — `/:lang/watch/:country/genre/:genre` — 180 countries × 6 genres = **1,080 new high-intent URLs** targeting "watch [genre] tv [country] online" (e.g. "watch sports tv brazil online", "noticias en vivo méxico").
- **(B) Richer channel pages** — augment existing `/:lang/watch/:country/:channel` pages with Wikidata-sourced descriptions (founded year, owner, headquarters, official site, Wikipedia link) and add `BroadcastService` JSON-LD alongside the existing `VideoObject`/`TVSeries` schemas for stronger entity grounding.

Together this adds ~1,080 net-new indexable URLs and meaningfully upgrades the ~8,400 existing channel pages — the biggest structural and per-page-quality lift available without a full multilingual prerender expansion.

---

## (A) Genre × Country matrix pages

### Route & page

- Route: `/:lang/watch/:country/genre/:genre` added to `src/App.tsx` (must be ordered **before** `/:lang/watch/:country/:channel` so the literal `genre` segment wins).
- New page `src/pages/WatchCountryGenre.tsx`:
  - Validates `:country` (via `getCountryBySlug`) and `:genre` (via `getGenreBySlug`); invalid → redirect to `/:lang/watch/:country` or `/:lang/watch`.
  - Loads M3U for **just that one country** (no 179-country fan-out → fast, single fetch with `sessionStorage` cache reusing the existing key scheme).
  - Filters with `matchesGenre()` from `src/data/genres.ts`.
  - Renders breadcrumb (Home › Watch › Country › Genres › Genre), search box, channel list linking each item to its existing `/:lang/watch/:country/:channel` page (preserves crawl equity), and a "Browse other genres in {country}" footer linking the 5 sibling matrix pages.
  - `<SEOHead>` with title `"Watch Free {Genre} TV Channels from {Country} Online | CartoTV"` and a unique 150-char meta description.
  - Injects `CollectionPage` + `BreadcrumbList` JSON-LD inline (same pattern as `WatchGenre.tsx`).
  - Hidden semantic crawler block with 200-300 words of country+genre-specific copy (template-generated from country + genre data).

### Internal link wiring

- On `WatchCountry.tsx`: add a "Browse by genre" chip row above the channel list (6 chips → matrix pages).
- On `WatchGenre.tsx` (global genre page): add a "Top countries for {genre}" section linking the top 20 country matrix pages, replacing the current generic 30-country list.
- On channel page (`WatchChannel.tsx`): add "More {genre} channels from {country}" link near the related-channels section.

### Sitemap & prerender

- `scripts/generate-sitemaps.ts`: add `generateCountryGenresSitemap()` producing 1,080 × 11 lang hreflang entries; register `sitemap-country-genres.xml` in the sitemap index.
- `scripts/prerender.ts`: prerender all 1,080 matrix pages **in English only** (matches the existing English-only channel-page SSG convention to stay within the platform's page-output budget). Other languages get the routed React shell + dynamic `<SEOHead>` (already what country/channel pages do for non-English).

### i18n

Add a `countryGenrePage` namespace to all 11 locale files: breadcrumb labels, chip labels, search placeholder, "browse other genres" heading, "more channels" CTA. Long-form copy stays English (matches existing country-page convention).

---

## (B) Wikidata enrichment + BroadcastService JSON-LD

### Build-time channel manifest

Extend the existing `scripts/fetch-channel-manifest.ts`:

- For each unique channel name across all country M3Us, query **Wikidata SPARQL** (`https://query.wikidata.org/sparql`) batched 50 names per request via `wdt:P31/wdt:P279* wd:Q1616075` (television channel) filter, returning:
  - Wikidata QID
  - Official short description
  - Inception year (`wdt:P571`)
  - Owner/operator label (`wdt:P127` / `wdt:P137`)
  - Country of origin (`wdt:P495`) — used to validate match
  - Official website (`wdt:P856`)
  - English Wikipedia article URL (sitelink)
  - Native language (`wdt:P364`)
- Write merged output to `src/data/channel-enrichment.json` (gitignored produced artifact, but committed initially so prerender has data). Schema:

```json
{
  "bbc-news": {
    "qid": "Q9531",
    "description": "British free-to-air news channel",
    "founded": 1997,
    "owner": "BBC",
    "country": "United Kingdom",
    "website": "https://www.bbc.co.uk/news",
    "wikipedia": "https://en.wikipedia.org/wiki/BBC_News_(TV_channel)",
    "language": "English"
  }
}
```

Key = `toChannelSlug(name)`. Lookups O(1).

Caching: script writes a `.cache/wikidata.json` so reruns only query new channels. SPARQL is rate-limited politely (1 req/sec, retry on 429).

### Per-channel page upgrades

In `src/pages/WatchChannel.tsx`:

- Look up enrichment by channel slug at render time (sync JSON import).
- When present, render a new "About {channel}" section above the player with: description, founded year, owner, "Visit official site" + "Read on Wikipedia" outbound links (`rel="noopener"`). When absent, page falls back to existing copy unchanged.
- Pass enrichment into `ChannelJsonLd` so:
  - `VideoObject.description` uses the real Wikidata description when available.
  - A new **`BroadcastService`** schema is emitted (in addition to existing `VideoObject` + `TVSeries` + `BreadcrumbList`):

```json
{
  "@context": "https://schema.org",
  "@type": "BroadcastService",
  "name": "BBC News",
  "broadcastDisplayName": "BBC News",
  "broadcastTimezone": "Europe/London",
  "inLanguage": "English",
  "areaServed": { "@type": "Country", "name": "United Kingdom" },
  "broadcaster": { "@type": "Organization", "name": "BBC", "url": "https://bbc.co.uk" },
  "parentService": { "@type": "BroadcastService", "name": "BBC" },
  "sameAs": ["https://www.wikidata.org/wiki/Q9531", "https://en.wikipedia.org/wiki/BBC_News_(TV_channel)"]
}
```

`sameAs` with Wikidata + Wikipedia URLs is the single highest-value signal for entity matching in Google's Knowledge Graph.

### Prerender pickup

`scripts/prerender.ts` already renders channel pages — no structural change; the script will naturally include the new About section and JSON-LD because they come from React render output.

---

## Files touched

**Created**
- `src/pages/WatchCountryGenre.tsx`
- `src/data/channel-enrichment.json` (build artifact; starts as `{}`, populated by script)
- `src/data/channelEnrichment.ts` (typed loader + lookup helper)
- `scripts/fetch-wikidata-enrichment.ts` (new SPARQL fetcher)

**Modified**
- `src/App.tsx` — add matrix route before channel route
- `src/pages/WatchCountry.tsx` — add genre chip row
- `src/pages/WatchGenre.tsx` — swap generic country list for genre-relevant top 20
- `src/pages/WatchChannel.tsx` — render About section, pass enrichment to JSON-LD
- `src/components/SEO/ChannelJsonLd.tsx` — accept enrichment, emit `BroadcastService` schema, enrich `VideoObject.description`
- `src/i18n/locales/{en,es,fr,de,pt,ar,zh,hi,sw,id,ru}.json` — add `countryGenrePage` namespace
- `scripts/generate-sitemaps.ts` — add `generateCountryGenresSitemap()`, register in index
- `scripts/prerender.ts` — add 1,080 EN matrix routes, ensure enrichment JSON is imported at SSG time
- `package.json` — npm script `enrich:wikidata` to run the fetcher

---

## Risk & mitigation

- **Wikidata coverage gap:** Many regional channels won't have Wikidata entries. Pages must degrade gracefully — enrichment is purely additive. We expect ~30-40% match rate, weighted toward the high-traffic channels users actually search for.
- **SPARQL rate limits:** Polite 1 req/sec + on-disk cache means a full enrichment pass takes ~10-15 min one-time, then incremental.
- **Route ordering bug:** Matrix route must come before `/:lang/watch/:country/:channel`. Will add a test-style comment + manual verification.
- **Sitemap growth:** Adding 1,080 URLs is well within the 15k/file limit already in place.

## Out of scope (next iterations)

- Prerendering matrix pages in all 11 languages (currently English-only to match existing convention)
- Channel logo upgrades from Wikidata `P154`
- "Currently airing" schedule data (would need EPG feed; separate project)
