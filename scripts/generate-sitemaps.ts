/**
 * Sitemap generator for CartoTV
 * Used by the Vite plugin to generate sitemap-index.xml, sitemap-pages.xml, sitemap-watch.xml,
 * and sitemap-channels-*.xml (when channel-manifest.json exists) at build time.
 */

import fs from 'fs';
import path from 'path';

const BASE_URL = 'https://cartotv.com';
const LANGUAGES = ['en', 'es', 'fr', 'de', 'pt', 'ar', 'zh', 'hi', 'sw', 'id', 'ru'];
const TODAY = new Date().toISOString().split('T')[0];
const MAX_URLS_PER_SITEMAP = 15000;

// Country names must match src/data/countries.ts exactly
const COUNTRY_NAMES = [
  "Afghanistan","Albania","Algeria","Andorra","Angola","Antigua and Barbuda","Argentina","Armenia","Australia","Austria","Azerbaijan",
  "Bahamas","Bahrain","Bangladesh","Barbados","Belarus","Belgium","Belize","Benin","Bhutan","Bolivia","Bosnia and Herzegovina","Botswana","Brazil","Brunei","Bulgaria","Burkina Faso","Burundi",
  "Côte d'Ivoire","Cabo Verde","Cambodia","Cameroon","Canada","Central African Republic","Chad","Chile","China","Colombia","Comoros","Congo","Costa Rica","Croatia","Cuba","Cyprus","Czech Republic",
  "DR Congo","Denmark","Djibouti","Dominica","Dominican Republic",
  "Ecuador","Egypt","El Salvador","Equatorial Guinea","Eritrea","Estonia","Eswatini","Ethiopia",
  "Fiji","Finland","France",
  "Gabon","Gambia","Georgia","Germany","Ghana","Greece","Grenada","Guatemala","Guinea","Guinea-Bissau","Guyana",
  "Haiti","Honduras","Hungary",
  "Iceland","India","Indonesia","Iran","Iraq","Ireland","Israel","Italy",
  "Jamaica","Japan","Jordan",
  "Kazakhstan","Kenya","Kiribati","Kuwait","Kyrgyzstan",
  "Laos","Latvia","Lebanon","Lesotho","Liberia","Libya","Liechtenstein","Lithuania","Luxembourg",
  "Madagascar","Malawi","Malaysia","Maldives","Mali","Malta","Mauritania","Mauritius","Mexico","Moldova","Monaco","Mongolia","Montenegro","Morocco","Mozambique","Myanmar",
  "Namibia","Nepal","Netherlands","New Zealand","Nicaragua","Niger","Nigeria","North Korea","North Macedonia","Norway",
  "Oman",
  "Pakistan","Panama","Papua New Guinea","Paraguay","Peru","Philippines","Poland","Portugal",
  "Qatar",
  "Romania","Russia","Rwanda",
  "Saudi Arabia","Senegal","Serbia","Sierra Leone","Singapore","Slovakia","Slovenia","Somalia","South Africa","South Korea","South Sudan","Spain","Sri Lanka","Sudan","Suriname","Sweden","Switzerland","Syria",
  "Taiwan","Tajikistan","Tanzania","Thailand","Togo","Trinidad and Tobago","Tunisia","Turkey","Turkmenistan",
  "Uganda","Ukraine","United Arab Emirates","United Kingdom","United States","Uruguay","Uzbekistan",
  "Vatican City","Venezuela","Vietnam",
  "Yemen","Zambia","Zimbabwe"
];

interface ChannelManifest {
  countries: Record<string, string[]>;
}

function toSlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

/**
 * Build hreflang alternates for a URL.
 * @param path  Path without language prefix (e.g. "/watch/france")
 * @param canonicalLang  If set, content is consolidated to this language —
 *                       every hreflang points to /{canonicalLang}{path}, matching
 *                       the canonical tag emitted by prerender/SEOHead.
 */
function hreflangBlock(path: string, canonicalLang?: string): string {
  const links = LANGUAGES.map(lang => {
    const target = canonicalLang || lang;
    return `    <xhtml:link rel="alternate" hreflang="${lang}" href="${BASE_URL}/${target}${path}" />`;
  });
  const xDefault = canonicalLang || 'en';
  links.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${BASE_URL}/${xDefault}${path}" />`);
  return links.join('\n');
}

function urlEntry(lang: string, path: string, changefreq: string, priority: string, canonicalLang?: string): string {
  return `  <url>
    <loc>${BASE_URL}/${lang}${path}</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
${hreflangBlock(path, canonicalLang)}
  </url>`;
}

function xmlHeader(): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">`;
}

function loadChannelManifest(): ChannelManifest | null {
  try {
    const scriptDir = import.meta.dirname || path.dirname(new URL(import.meta.url).pathname);
    const manifestPath = path.resolve(scriptDir, 'channel-manifest.json');
    if (!fs.existsSync(manifestPath)) return null;
    return JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
  } catch {
    return null;
  }
}

export function getChannelSitemapCount(): number {
  const manifest = loadChannelManifest();
  if (!manifest) return 0;

  let totalUrls = 0;
  for (const country of Object.keys(manifest.countries)) {
    totalUrls += manifest.countries[country].length; // English-only canonicals
  }
  return Math.ceil(totalUrls / MAX_URLS_PER_SITEMAP);
}

// Blog post slugs — keep in sync with src/data/blog/posts.ts
const BLOG_SLUGS = [
  "best-free-tv-channels-from-india", "best-free-tv-channels-from-united-states",
  "best-free-tv-channels-from-united-kingdom", "best-free-tv-channels-from-france",
  "best-free-tv-channels-from-brazil", "best-free-tv-channels-from-germany",
  "best-free-tv-channels-from-japan", "watch-live-news-channels-free-worldwide",
  "best-free-sports-channels-to-watch-online", "best-free-tv-channels-from-nigeria",
  "best-free-tv-channels-from-turkey", "best-free-tv-channels-from-south-korea",
  "best-free-tv-channels-from-mexico", "best-free-arabic-tv-channels-to-watch-online",
  "best-free-tv-channels-from-italy", "best-free-tv-channels-from-spain",
  "best-free-tv-channels-from-egypt", "best-free-tv-channels-from-russia",
  "how-to-watch-free-tv-channels-online-without-cable", "best-free-tv-channels-from-china",
  "best-free-tv-channels-from-kenya", "best-free-tv-channels-from-indonesia",
  "best-free-tv-channels-from-pakistan", "best-free-tv-channels-from-argentina",
];

const GENRE_SLUGS = ['news', 'sports', 'kids', 'entertainment', 'music', 'movies'];
const ALT_LANGUAGES = LANGUAGES.filter(l => l !== 'en');

/** Collects all (changefreq, priority, path) tuples for a content type. */
interface PathSpec { path: string; changefreq: string; priority: string }

function watchPaths(): PathSpec[] {
  const out: PathSpec[] = [{ path: '/watch', changefreq: 'daily', priority: '0.8' }];
  for (const slug of COUNTRY_NAMES.map(toSlug)) {
    out.push({ path: `/watch/${slug}`, changefreq: 'weekly', priority: '0.7' });
  }
  return out;
}

function genrePaths(): PathSpec[] {
  const out: PathSpec[] = [{ path: '/watch/genre', changefreq: 'weekly', priority: '0.8' }];
  for (const slug of GENRE_SLUGS) {
    out.push({ path: `/watch/genre/${slug}`, changefreq: 'daily', priority: '0.9' });
  }
  return out;
}

/** Country × Genre matrix: 180 countries × 6 genres = 1,080 high-intent landing pages. */
function countryGenrePaths(): PathSpec[] {
  const out: PathSpec[] = [];
  for (const country of COUNTRY_NAMES) {
    const cs = toSlug(country);
    for (const slug of GENRE_SLUGS) {
      out.push({ path: `/watch/${cs}/genre/${slug}`, changefreq: 'weekly', priority: '0.7' });
    }
  }
  return out;
}

function blogPaths(): PathSpec[] {
  return BLOG_SLUGS.map(slug => ({
    path: `/blog/${slug}`, changefreq: 'monthly', priority: '0.7',
  }));
}

function channelPaths(): PathSpec[] {
  const manifest = loadChannelManifest();
  if (!manifest) return [];
  const out: PathSpec[] = [];
  for (const [country, channels] of Object.entries(manifest.countries)) {
    const cs = toSlug(country);
    for (const ch of channels) {
      out.push({ path: `/watch/${cs}/${toSlug(ch)}`, changefreq: 'weekly', priority: '0.6' });
    }
  }
  return out;
}

/** Render N URLs into one or more chunked sitemap files. */
function chunked(filenamePrefix: string, urls: string[]): { filename: string; content: string }[] {
  if (urls.length === 0) return [];
  if (urls.length <= MAX_URLS_PER_SITEMAP) {
    return [{ filename: `${filenamePrefix}.xml`, content: `${xmlHeader()}\n\n${urls.join('\n\n')}\n\n</urlset>` }];
  }
  const out: { filename: string; content: string }[] = [];
  for (let i = 0; i < urls.length; i += MAX_URLS_PER_SITEMAP) {
    const chunk = urls.slice(i, i + MAX_URLS_PER_SITEMAP);
    const idx = Math.floor(i / MAX_URLS_PER_SITEMAP) + 1;
    out.push({ filename: `${filenamePrefix}-${idx}.xml`, content: `${xmlHeader()}\n\n${chunk.join('\n\n')}\n\n</urlset>` });
  }
  return out;
}

/**
 * Build sitemaps for a content type.
 *
 * - selfCanonical=true: each language gets its own canonical URL with hreflang
 *   pointing to every language version individually (true multi-language content
 *   with localized titles/descriptions per page).
 * - selfCanonical=false: a single /en canonical with all hreflangs pointing to
 *   /en (shared English-only content consolidated to a single canonical).
 */
function buildContentTypeSitemaps(
  type: string,
  paths: PathSpec[],
  selfCanonical: boolean,
): { filename: string; content: string }[] {
  if (paths.length === 0) return [];
  const out: { filename: string; content: string }[] = [];

  if (selfCanonical) {
    // One sitemap per language; each URL is its own canonical with full hreflang set.
    for (const lang of LANGUAGES) {
      const urls = paths.map(p => urlEntry(lang, p.path, p.changefreq, p.priority));
      out.push(...chunked(`sitemap-${type}-${lang}`, urls));
    }
  } else {
    // Canonical /en sitemap (all hreflangs consolidated to /en).
    const enUrls = paths.map(p => urlEntry('en', p.path, p.changefreq, p.priority, 'en'));
    out.push(...chunked(`sitemap-${type}-en`, enUrls));
    // Per-language alternate sitemaps for the non-English URLs that exist in the SPA;
    // their hreflang and canonical agree by pointing every alternate to /en.
    for (const lang of ALT_LANGUAGES) {
      const urls = paths.map(p => urlEntry(lang, p.path, p.changefreq, p.priority, 'en'));
      out.push(...chunked(`sitemap-${type}-${lang}`, urls));
    }
  }

  return out;
}

// Public generators — watch & genres have localized meta per language (self-canonical),
// channels & blog have shared English content (consolidated to /en).
export function generateWatchSitemaps()         { return buildContentTypeSitemaps('watch',          watchPaths(),         true); }
export function generateGenresSitemaps()        { return buildContentTypeSitemaps('genres',         genrePaths(),         true); }
export function generateCountryGenresSitemaps() { return buildContentTypeSitemaps('country-genres', countryGenrePaths(),  false); }
export function generateBlogSitemaps()          { return buildContentTypeSitemaps('blog',           blogPaths(),          false); }
export function generateChannelsSitemaps()      { return buildContentTypeSitemaps('channels',       channelPaths(),       false); }

// Pages sitemap stays per-language (each page has unique localized content)
export function generatePagesSitemap(): string {
  const multilingualPages = [
    { path: '', changefreq: 'daily', enPriority: '1.0', otherPriority: '0.9' },
    { path: '/who-we-are', changefreq: 'monthly', enPriority: '0.7', otherPriority: '0.6' },
    { path: '/terms', changefreq: 'yearly', enPriority: '0.5', otherPriority: '0.4' },
    { path: '/privacy', changefreq: 'yearly', enPriority: '0.5', otherPriority: '0.4' },
  ];
  const urls: string[] = [];
  for (const page of multilingualPages) {
    for (const lang of LANGUAGES) {
      const priority = lang === 'en' ? page.enPriority : page.otherPriority;
      urls.push(urlEntry(lang, page.path, page.changefreq, priority));
    }
  }
  urls.push(urlEntry('en', '/blog', 'weekly', '0.8', 'en'));
  return `${xmlHeader()}\n\n${urls.join('\n\n')}\n\n</urlset>`;
}

/** Build the sitemap index referencing every generated child sitemap. */
export function generateSitemapIndex(childFilenames: string[]): string {
  const entries = childFilenames.map(f =>
    `  <sitemap>\n    <loc>${BASE_URL}/${f}</loc>\n    <lastmod>${TODAY}</lastmod>\n  </sitemap>`
  ).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</sitemapindex>`;
}

