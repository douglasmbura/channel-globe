/**
 * Sitemap generator for CartoTV
 * Used by the Vite plugin to generate sitemap-index.xml, sitemap-pages.xml, sitemap-watch.xml,
 * and sitemap-channels-*.xml (when channel-manifest.json exists) at build time.
 */

import fs from 'fs';
import path from 'path';

const BASE_URL = 'https://www.cartotv.com';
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
 * Build self-referential hreflang alternates for a genuinely multilingual URL.
 * Each language points to its own localized URL; x-default points to /en.
 * Only used for fully translated pages (home, who-we-are, terms, privacy).
 * @param path  Path without language prefix (e.g. "/who-we-are")
 */
function hreflangBlock(path: string): string {
  const links = LANGUAGES.map(lang =>
    `    <xhtml:link rel="alternate" hreflang="${lang}" href="${BASE_URL}/${lang}${path}" />`
  );
  links.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${BASE_URL}/en${path}" />`);
  return links.join('\n');
}

/**
 * Build a single <url> entry.
 * @param withHreflang  When true (translated pages) emit self-referential hreflang
 *                      alternates. When false (English-only consolidated content)
 *                      emit no hreflang — the page is a single-language /en URL.
 */
function urlEntry(lang: string, path: string, changefreq: string, priority: string, withHreflang = false): string {
  const hreflang = withHreflang ? `\n${hreflangBlock(path)}` : '';
  return `  <url>
    <loc>${BASE_URL}/${lang}${path}</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>${hreflang}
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
 * Build multilingual sitemap(s) for a content type.
 *
 * Generates one sitemap file per language, with each URL including
 * self-referential hreflang alternates for all 11 languages + x-default.
 * This tells Google that all language variants are valid, distinct content,
 * not duplicates of each other.
 */
function buildContentTypeSitemaps(
  type: string,
  paths: PathSpec[],
  selfCanonical = true,
): { filename: string; content: string }[] {
  if (paths.length === 0) return [];
  const out: { filename: string; content: string }[] = [];

  for (const lang of LANGUAGES) {
    // Build URLs for this language, all with self-referential hreflang
    const urls = paths.map(p => urlEntry(lang, p.path, p.changefreq, p.priority, selfCanonical));
    out.push(...chunked(`sitemap-${type}-${lang}`, urls));
  }

  return out;
}

// Public generators — return all files for each content type × 11 languages
export function generateWatchSitemaps()    { return buildContentTypeSitemaps('watch',    watchPaths()); }
export function generateGenresSitemaps()   { return buildContentTypeSitemaps('genres',   genrePaths()); }
export function generateCountryGenresSitemaps() { return buildContentTypeSitemaps('country-genres', countryGenrePaths()); }
export function generateBlogSitemaps()     { return buildContentTypeSitemaps('blog',     blogPaths()); }
export function generateChannelsSitemaps() { return buildContentTypeSitemaps('channels', channelPaths()); }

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
      // Translated pages: self-referential per-language URLs with hreflang.
      urls.push(urlEntry(lang, page.path, page.changefreq, priority, true));
    }
  }
  // Blog index is English-only content — single canonical /en URL, no hreflang.
  urls.push(urlEntry('en', '/blog', 'weekly', '0.8'));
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

