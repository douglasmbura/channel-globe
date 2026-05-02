
## Goal

Create genre/category landing pages — **News, Sports, Kids, Entertainment, Music, Movies** — at `/:lang/watch/genre/:genre`, fully optimized across all 11 languages to capture high-volume search traffic (e.g. "watch live news online", "free sports streaming").

This adds **66 new indexable URLs** (6 genres × 11 languages), each with unique metadata, breadcrumbs, JSON-LD, internal links, and prerendered HTML.

## What gets built

### 1. New route + page

- **Route:** `/:lang/watch/genre/:genre` added to `src/App.tsx`
- **Page:** new `src/pages/WatchGenre.tsx` that:
  - Validates `:genre` against the 6 supported slugs (404-style fallback to `/:lang/watch` otherwise)
  - Aggregates channels from all 179 countries (uses existing `countries` data + `parseM3U`) and filters by genre keyword match against `category`
  - Streams in batches with a loading state; caps display at ~500 channels for performance
  - Lists each matching channel as a `Link` to its existing `/:lang/watch/:country/:channel` landing page (preserves crawl equity to channel pages)
  - Includes search box, breadcrumb (Home › Watch › Genre), and country-grouped sections for internal linking
  - Renders `<SEOHead>` with genre-specific title/description
  - Renders semantic `<article>` SEO content (300-500 words) per genre

### 2. Genre data module

New `src/data/genres.ts` exports:

```ts
export interface Genre {
  slug: string;          // 'news' | 'sports' | 'kids' | 'entertainment' | 'music' | 'movies'
  name: string;          // English display name
  keywords: string[];    // M3U category keywords to match (e.g. news → ['news', 'noticias', 'info'])
  icon: string;          // lucide icon name
}
export const GENRES: Genre[] = [...6 entries...];
export const getGenreBySlug = (slug: string) => GENRES.find(g => g.slug === slug);
```

Per-genre keyword arrays are deliberately broad to maximize matches across multilingual M3U metadata.

### 3. SEO content per genre

New `src/data/seo/genres.ts` exports a `Record<genreSlug, { title, description, longContent }>` with unique 300-500 word English copy per genre covering: what the genre offers on CartoTV, top countries to watch from, viewing tips, and a closing CTA. (Long-form content stays in English following existing country-page convention; UI strings localized via i18n.)

### 4. i18n strings

Add a `genrePage` namespace to all 11 locale files (`en.json` first, then mirrored to es/fr/de/pt/ar/zh/hi/sw/id/ru):

```json
"genrePage": {
  "breadcrumbWatch": "Watch",
  "breadcrumbGenres": "Genres",
  "channelCount": "{{count}} channels",
  "searchPlaceholder": "Search {{genre}} channels...",
  "browseAll": "Browse all genres",
  "loading": "Loading channels...",
  "genres": {
    "news": "News",
    "sports": "Sports",
    "kids": "Kids",
    "entertainment": "Entertainment",
    "music": "Music",
    "movies": "Movies"
  },
  "titles": {
    "news": "Watch Live News Channels Free Online | CartoTV",
    "sports": "Watch Free Live Sports Channels Online | CartoTV",
    "kids": "Free Kids TV Channels - Watch Online | CartoTV",
    "entertainment": "Free Entertainment TV Channels Online | CartoTV",
    "music": "Free Music TV Channels - Live Streaming | CartoTV",
    "movies": "Free Movie Channels - Watch Films Live | CartoTV"
  },
  "descriptions": { ...one per genre, < 160 chars... }
}
```

### 5. Genre index hub

Add a small genre-grid section to the existing watch index (`/:lang/watch`) so users (and crawlers) discover genre pages. 6 cards linking to `/:lang/watch/genre/<slug>`.

### 6. Sitemap

Update `scripts/generate-sitemaps.ts`:

- Add new `generateGenresSitemap()` returning all 6 × 11 = 66 URLs with hreflang
- Register `sitemap-genres.xml` in `generateSitemapIndex()`
- Wire it into the Vite build plugin alongside existing sitemaps

### 7. Prerender (SSG)

Update `scripts/prerender.ts`:

- Add a "genre index" route per language linking to all 6 genres
- Add a route per genre × language with:
  - Self-canonical URL + full hreflang block
  - Title/description from `seo/genres.ts`
  - JSON-LD: `BreadcrumbList` + `CollectionPage` with `WatchAction`
  - Body content: `<article>` with the long-form SEO copy + internal links to top 20 country pages relevant to that genre

This produces ~66 prerendered HTML files (well within deployment budget).

## Technical details

**Genre matching:** The M3U `group-title` field carries category. We match case-insensitively against keyword arrays. Example mapping:

```
news        → news, noticias, nachrichten, info, actualités, информация
sports      → sport, sports, deportes, foot, futebol
kids        → kids, children, niños, enfants, cartoon, anime
entertainment → entertainment, general, variety, lifestyle
music       → music, musica, música, musique, hits, mtv
movies      → movies, films, cinema, película, peliculas
```

**Performance:** Loading 179 M3U files client-side would be too slow. Strategy:
- Use a **2-tier fetch**: kick off all 179 fetches in parallel via `Promise.allSettled`, render results progressively as they resolve, cap rendered list at 500 channels
- Show skeleton + count while loading
- Cache parsed results in `sessionStorage` keyed by country URL for repeat visits

**Routing safety:** `/:lang/watch/genre/:genre` must come **before** `/:lang/watch/:country/:channel` in the route table — otherwise React Router would treat `genre` as a country slug. Ordering will be explicit in `App.tsx`.

**Channel-link preservation:** Each channel card links to `/:lang/watch/:country/:channel` (existing channel landing page), reinforcing internal link graph for channel pages already in the sitemap.

## Files touched

**Created**
- `src/pages/WatchGenre.tsx`
- `src/data/genres.ts`
- `src/data/seo/genres.ts`

**Modified**
- `src/App.tsx` (add route)
- `src/pages/WatchCountry.tsx` (add genre-grid hub on `/watch` index)
- `src/i18n/locales/{en,es,fr,de,pt,ar,zh,hi,sw,id,ru}.json` (add `genrePage` namespace)
- `scripts/generate-sitemaps.ts` (add `generateGenresSitemap` + register in index)
- `scripts/prerender.ts` (add genre routes for SSG)
- `vite.config.ts` (if needed, to emit `sitemap-genres.xml`)

## Out of scope (can follow up)

- Country × Genre combo pages (e.g. `/watch/genre/news/usa`) — would add ~1,200 URLs; worth a separate iteration if these prove to rank
- Full translation of long-form genre copy beyond English (matches current country-page convention)
