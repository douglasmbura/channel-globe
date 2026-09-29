/**
 * Build-time SSG prerender script.
 * Generates static HTML files with baked-in meta tags for ALL pages in ALL 11 languages:
 *   - Translated static pages (home, who-we-are, terms, privacy) — fully translated UI
 *   - Country pages — unique translated SEO content per language
 *   - Genre pages — unique translated SEO content per language
 *   - Channel pages — translated titles/descriptions per language
 *   - Blog index — translated per language
 *
 * Each page is self-canonical to its own language variant with full self-referential hreflang
 * for all 11 languages + x-default. This enables Google to properly index all language
 * variants as distinct content rather than duplicates.
 *
 * Total pages: ~35,000+ (179 countries + 6 genres + ~8,400 channels × 11 languages)
 */

import fs from 'fs';
import path from 'path';
import { GENRES as GENRE_DATA } from '../src/data/genres';
import { GENRE_SEO as GENRE_SEO_DATA } from '../src/data/seo/genres';
import enrichmentData from '../src/data/channel-enrichment.json';

interface Enrichment {
  description?: string; founded?: number; owner?: string;
  country?: string; website?: string; wikipedia?: string; language?: string;
}
const ENRICHMENT = enrichmentData as Record<string, Enrichment>;

// ── Language config ──────────────────────────────────────────────────────────
const LANGUAGES = [
  { code: 'en', dir: 'ltr' }, { code: 'es', dir: 'ltr' }, { code: 'fr', dir: 'ltr' },
  { code: 'pt', dir: 'ltr' }, { code: 'ar', dir: 'rtl' }, { code: 'de', dir: 'ltr' },
  { code: 'hi', dir: 'ltr' }, { code: 'zh', dir: 'ltr' }, { code: 'sw', dir: 'ltr' },
  { code: 'id', dir: 'ltr' }, { code: 'ru', dir: 'ltr' },
];
const BASE_URL = 'https://www.cartotv.com';

// ── Helpers ──────────────────────────────────────────────────────────────────
const toSlug = (name: string): string =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const escapeHtml = (str: string): string =>
  str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ── Load data ────────────────────────────────────────────────────────────────

interface BlogPostMeta {
  slug: string;
  title: string;
  description: string;
  date: string;
}

function loadCountryNames(): string[] {
  const src = fs.readFileSync(path.resolve(__dirname, '../src/data/countries.ts'), 'utf-8');
  const names: string[] = [];
  const re = /name:\s*"([^"]+)"/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src)) !== null) names.push(m[1]);
  return names;
}

function loadBlogPosts(): BlogPostMeta[] {
  const src = fs.readFileSync(path.resolve(__dirname, '../src/data/blog/posts.ts'), 'utf-8');
  const posts: BlogPostMeta[] = [];
  // Match each post object's slug, title, description, date
  const re = /slug:\s*"([^"]+)",\s*\n\s*title:\s*"([^"]+)",\s*\n\s*description:\s*"([^"]+)",\s*\n\s*date:\s*"([^"]+)"/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src)) !== null) {
    posts.push({ slug: m[1], title: m[2], description: m[3], date: m[4] });
  }
  return posts;
}

function loadTranslations(): Record<string, Record<string, any>> {
  const translations: Record<string, Record<string, any>> = {};
  for (const lang of LANGUAGES) {
    const filePath = path.resolve(__dirname, `../src/i18n/locales/${lang.code}.json`);
    if (fs.existsSync(filePath)) {
      translations[lang.code] = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    }
  }
  return translations;
}

function loadChannelManifest(): Record<string, string[]> {
  const manifestPath = path.resolve(__dirname, 'channel-manifest.json');
  if (!fs.existsSync(manifestPath)) {
    console.warn('⚠️ channel-manifest.json not found, skipping channel prerender.');
    return {};
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
  return manifest.countries || {};
}

function loadCountrySEO(lang: string = 'en'): Record<string, string> {
  const seoContent: Record<string, string> = {};
  const seoFiles = ['africa.ts', 'americas.ts', 'europe.ts', 'asia-oceania.ts'];
  
  // Try to load translated SEO content, fall back to English
  const seoDir = lang === 'en' ? 'seo' : `seo/${lang}`;
  
  for (const file of seoFiles) {
    const filePath = path.resolve(__dirname, `../src/data/${seoDir}/${file}`);
    if (!fs.existsSync(filePath)) {
      // If translated file doesn't exist, try English as fallback
      if (lang !== 'en') {
        return loadCountrySEO('en');
      }
      continue;
    }
    const src = fs.readFileSync(filePath, 'utf-8');
    // Match: "CountryName": `...content...`
    const re = /"([^"]+)":\s*`([\s\S]*?)`/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(src)) !== null) {
      seoContent[m[1]] = m[2];
    }
  }
  return seoContent;
}

function getTranslation(translations: Record<string, any>, key: string, fallback: string, vars?: Record<string, string>): string {
  const parts = key.split('.');
  let val: any = translations;
  for (const p of parts) {
    if (val && typeof val === 'object' && p in val) val = val[p];
    else return fallback;
  }
  if (typeof val !== 'string') return fallback;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      val = val.replace(new RegExp(`\\{\\{${k}\\}\\}`, 'g'), v);
    }
  }
  return val;
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

// ── HTML generation ──────────────────────────────────────────────────────────

interface PageMeta {
  title: string;
  description: string;
  canonicalUrl: string;
  pathWithoutLang: string; // e.g. "" or "/watch" or "/watch/france"
  lang: string;
  dir: string;
  jsonLd?: object[];
  bodyContent?: string; // Semantic HTML for crawlers
}

// Map our short language codes to BCP-47-ish locales used by Open Graph.
const OG_LOCALE: Record<string, string> = {
  en: 'en_US', es: 'es_ES', fr: 'fr_FR', pt: 'pt_BR', ar: 'ar_AR',
  de: 'de_DE', hi: 'hi_IN', zh: 'zh_CN', sw: 'sw_KE', id: 'id_ID', ru: 'ru_RU',
};

/**
 * Build self-referential hreflang alternates for all 11 languages.
 * Each language version links to every language variant (including itself).
 */
function buildHreflangTags(pathWithoutLang: string): string {
  const tags = LANGUAGES.map(l =>
    `  <link rel="alternate" hreflang="${l.code}" href="${BASE_URL}/${l.code}${pathWithoutLang || ''}" />`
  );
  tags.push(`  <link rel="alternate" hreflang="x-default" href="${BASE_URL}/en${pathWithoutLang || ''}" />`);
  return tags.join('\n');
}

function buildMetaBlock(meta: PageMeta): string {
  const ogImage = `${BASE_URL}/og-image.png`;
  const jsonLdScripts = (meta.jsonLd || []).map(
    (schema, i) => `  <script type="application/ld+json" data-prerender="${i}">${JSON.stringify(schema)}</script>`
  ).join('\n');

  const ogLocale = OG_LOCALE[meta.lang] || 'en_US';
  const ogLocaleAlternates = LANGUAGES
    .filter(l => l.code !== meta.lang)
    .map(l => `  <meta property="og:locale:alternate" content="${OG_LOCALE[l.code] || l.code}" />`)
    .join('\n');

  return `
  <title>${escapeHtml(meta.title)}</title>
  <meta name="description" content="${escapeHtml(meta.description)}" />
  <link rel="canonical" href="${meta.canonicalUrl}" />
${buildHreflangTags(meta.pathWithoutLang)}
  <meta property="og:title" content="${escapeHtml(meta.title)}" />
  <meta property="og:description" content="${escapeHtml(meta.description)}" />
  <meta property="og:url" content="${meta.canonicalUrl}" />
  <meta property="og:image" content="${ogImage}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Carto TV" />
  <meta property="og:locale" content="${ogLocale}" />
${ogLocaleAlternates}
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(meta.title)}" />
  <meta name="twitter:description" content="${escapeHtml(meta.description)}" />
  <meta name="twitter:image" content="${ogImage}" />
  <meta name="twitter:site" content="@CartoTV" />
${jsonLdScripts}`;
}

function generatePageHtml(template: string, meta: PageMeta): string {
  // Remove existing dynamic meta from template (title, description, og, twitter, canonical, hreflang)
  let html = template;

  // Replace <html lang="en"> with correct lang/dir
  html = html.replace(/<html\s+lang="[^"]*"/, `<html lang="${meta.lang}" dir="${meta.dir}"`);

  // Remove existing title tag
  html = html.replace(/<title>[^<]*<\/title>\s*/g, '');

  // Remove existing meta description
  html = html.replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>\s*/g, '');

  // Remove existing OG tags (property="og:*")
  html = html.replace(/<meta\s+property="og:(title|description|url|locale|locale:alternate)"\s+content="[^"]*"\s*\/?>\s*/g, '');

  // Remove existing twitter tags
  html = html.replace(/<meta\s+name="twitter:(title|description)"\s+content="[^"]*"\s*\/?>\s*/g, '');

  // Remove existing canonical and hreflang alternates from template
  html = html.replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>\s*/g, '');
  html = html.replace(/<link\s+rel="alternate"[^>]*hreflang="[^"]*"[^>]*\/?>\s*/g, '');

  // Inject our meta block right after <head> + charset + viewport
  const metaBlock = buildMetaBlock(meta);
  html = html.replace(
    /(<meta\s+name="viewport"[^>]*\/>)/,
    `$1\n${metaBlock}`
  );

  // Inject crawler body content before </body> if provided
  if (meta.bodyContent) {
    const crawlerDiv = `
  <div id="prerender-content" style="position:absolute;left:-9999px;overflow:hidden;width:1px;height:1px;">
${meta.bodyContent}
  </div>`;
    html = html.replace('</body>', `${crawlerDiv}\n</body>`);
  }

  return html;
}

// ── Route definitions ────────────────────────────────────────────────────────

interface RouteConfig {
  pathWithoutLang: string;
  getTitle: (lang: string, translations: Record<string, any>) => string;
  getDescription: (lang: string, translations: Record<string, any>) => string;
  getJsonLd?: (lang: string, canonicalUrl: string) => object[];
  getBodyContent?: (lang: string, translations: Record<string, any>) => string;
  /** English-only content (blog posts, channel pages) consolidated to the /en URL. */
  englishOnly?: boolean;
  /** Force canonical + hreflang to this language version. */
  canonicalLang?: string;
}

const toChannelSlug = (name: string): string =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

function buildRoutes(countryNames: string[], countrySEO: Record<string, string>, channelManifest: Record<string, string[]>, blogPosts: BlogPostMeta[]): RouteConfig[] {
  const routes: RouteConfig[] = [];

  // Static pages
  routes.push({
    pathWithoutLang: '',
    getTitle: (lang, tr) => getTranslation(tr, 'seo.title', 'Carto TV - Watch Live TV | Streaming Global Channels Worldwide'),
    getDescription: (lang, tr) => getTranslation(tr, 'seo.description', 'Watch 10,000+ free TV channels from 179 countries.'),
    getJsonLd: (lang, url) => [{
      "@context": "https://schema.org",
      "@type": "WebApplication",
      "name": "Carto TV",
      "url": url,
      "applicationCategory": "Entertainment",
      "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" }
    }]
  });

  routes.push({
    pathWithoutLang: '/who-we-are',
    getTitle: (lang, tr) => getTranslation(tr, 'aboutPage.seoTitle', 'About Carto TV - Who We Are'),
    getDescription: (lang, tr) => getTranslation(tr, 'aboutPage.seoDescription', 'Learn about Carto TV and our mission to provide free live TV worldwide.'),
    getJsonLd: (lang, url) => [{
      "@context": "https://schema.org", "@type": "AboutPage",
      "name": "About Carto TV", "url": url
    }]
  });

  routes.push({
    pathWithoutLang: '/tv-guide',
    getTitle: () => 'Free TV Guide by Region — Watch Live Channels Without Signup | CartoTV',
    getDescription: () => 'Browse a free TV guide of live channels by region — Africa, the Americas, Europe, Asia and Oceania. Real channel logos, one-click watch links, no signup or subscription.',
    getBodyContent: (lang) => {
      const links = countryNames.map(c =>
        `    <li><a href="/${lang}/watch/${toSlug(c)}">${c} TV channels</a></li>`
      ).join('\n');
      return `  <h1>Free TV Guide — Live Channels by Region</h1>\n  <p>Pick a region and watch live TV instantly. Every channel streams free in your browser — no signup, no account, no subscription.</p>\n  <nav aria-label="Countries"><h2>All countries</h2>\n  <ul>\n${links}\n  </ul></nav>`;
    },
    getJsonLd: (lang, url) => [{
      "@context": "https://schema.org", "@type": "CollectionPage",
      "name": "Free TV Guide by Region", "url": url
    }]
  });

  routes.push({
    pathWithoutLang: '/terms',
    getTitle: (lang, tr) => getTranslation(tr, 'termsPage.seoTitle', 'Terms of Service - Carto TV'),
    getDescription: (lang, tr) => getTranslation(tr, 'termsPage.seoDescription', 'Read the terms of service for using Carto TV.'),
  });

  routes.push({
    pathWithoutLang: '/privacy',
    getTitle: (lang, tr) => getTranslation(tr, 'privacyPage.seoTitle', 'Privacy Policy - Carto TV'),
    getDescription: (lang, tr) => getTranslation(tr, 'privacyPage.seoDescription', 'Read how Carto TV protects your privacy.'),
  });

  // Watch index — localized title/desc per language, self-referential canonical
  routes.push({
    pathWithoutLang: '/watch',
    getTitle: (lang, tr) => getTranslation(tr, 'countryPage.watchLiveTV', 'Watch Live TV by Country') + ' | Carto TV',
    getDescription: (lang, tr) => getTranslation(tr, 'countryPage.selectCountry', 'Select a country to browse free live TV channels on Carto TV.'),
    getBodyContent: (_lang, _tr) => {
      const links = countryNames.map(c =>
        `    <li><a href="/${_lang}/watch/${toSlug(c)}">${c}</a></li>`
      ).join('\n');
      return `  <nav aria-label="Countries"><h2>Browse TV Channels by Country</h2>\n  <ul>\n${links}\n  </ul></nav>`;
    }
  });

  // Country pages — localized title/desc per language, self-referential canonical.
  // Each language version is genuinely unique (translated meta), so no duplicate-canonical risk.
  for (const country of countryNames) {
    const slug = toSlug(country);
    const seoHtml = countrySEO[country] || '';
    const seoPlain = stripHtml(seoHtml).slice(0, 300);

    routes.push({
      pathWithoutLang: `/watch/${slug}`,
      getTitle: (_lang, tr) => getTranslation(tr, 'countryPage.watchTitle', `Watch ${country} TV Channels Free Online`, { country }) + ' | Carto TV',
      getDescription: (_lang, tr) => {
        // Prefer unique per-country long-form copy (from src/data/seo/*) so each country
        // page ships a genuinely different meta description. Fall back to the translated
        // template only when no bespoke SEO copy exists for that country.
        if (seoPlain) return seoPlain.slice(0, 160);
        const translated = getTranslation(tr, 'countryPage.watchDescription', '', { country });
        return translated
          ? translated.slice(0, 160)
          : `Watch free live TV channels from ${country}. Stream news, sports, entertainment on Carto TV.`;
      },
      getJsonLd: (lang, url) => [
        {
          "@context": "https://schema.org", "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": `${BASE_URL}/${lang}` },
            { "@type": "ListItem", "position": 2, "name": "Watch", "item": `${BASE_URL}/${lang}/watch` },
            { "@type": "ListItem", "position": 3, "name": country, "item": url }
          ]
        },
        {
          "@context": "https://schema.org", "@type": "WebPage",
          "name": `Watch ${country} TV Channels`,
          "description": `Free live TV channels from ${country}`,
          "url": url,
          "isPartOf": { "@type": "WebSite", "name": "Carto TV", "url": BASE_URL },
          "potentialAction": { "@type": "WatchAction", "target": url }
        }
      ],
      getBodyContent: (_lang) => {
        if (!seoHtml) return `<article><h1>Watch ${country} TV Channels Free Online</h1><p>Stream live TV from ${country} for free on Carto TV.</p></article>`;
        return `<article>${seoHtml}</article>`;
      }
    });
    // Channel pages for this country
    const channels = channelManifest[country] || [];
    for (const channelName of channels) {
      const channelSlug = toChannelSlug(channelName);
      if (!channelSlug) continue;
      const enr = ENRICHMENT[channelSlug];

      // Unique meta description per channel. When Wikidata enrichment is present, weave
      // owner/founding year/native language into a factual sentence — no two channels
      // produce the same string. Otherwise fall back to the templated line.
      const enrichedFacts: string[] = [];
      if (enr?.owner) enrichedFacts.push(`operated by ${enr.owner}`);
      if (enr?.founded) enrichedFacts.push(`on air since ${enr.founded}`);
      if (enr?.language) enrichedFacts.push(`broadcasting in ${enr.language}`);
      const enrichedDesc = enrichedFacts.length
        ? `Watch ${channelName} live from ${country}${enr?.description ? ` — ${enr.description}` : ''}, ${enrichedFacts.join(', ')}. Free stream, no sign-up on CartoTV.`
        : '';

      routes.push({
        pathWithoutLang: `/watch/${slug}/${channelSlug}`,
        englishOnly: true,
        canonicalLang: 'en',
        getTitle: (_lang, tr) => {
          const fallback = `${channelName} Live – ${country} | CartoTV`;
          const t = getTranslation(tr, 'channelPage.seoTitle', fallback, { channel: channelName, country });
          return t.length > 60 ? `${channelName} – ${country} | CartoTV`.slice(0, 60) : t;
        },
        getDescription: (_lang, tr) => {
          if (enrichedDesc) return enrichedDesc.slice(0, 160);
          const fallback = `Watch ${channelName} live from ${country} free on CartoTV. No sign-up — stream news, sports, entertainment instantly.`;
          return getTranslation(tr, 'channelPage.seoDescription', fallback, { channel: channelName, country }).slice(0, 160);
        },
        getJsonLd: (lang, url) => {
          const sameAs = [enr?.wikipedia, enr?.website].filter(Boolean) as string[];
          return [
            {
              "@context": "https://schema.org", "@type": "BreadcrumbList",
              "itemListElement": [
                { "@type": "ListItem", "position": 1, "name": "Home", "item": `${BASE_URL}/${lang}` },
                { "@type": "ListItem", "position": 2, "name": "Watch", "item": `${BASE_URL}/${lang}/watch` },
                { "@type": "ListItem", "position": 3, "name": country, "item": `${BASE_URL}/${lang}/watch/${slug}` },
                { "@type": "ListItem", "position": 4, "name": channelName, "item": url }
              ]
            },
            {
              "@context": "https://schema.org",
              "@type": "TelevisionChannel",
              "name": channelName,
              "description": enr?.description || `Live stream of ${channelName} from ${country}`,
              "url": url,
              ...(sameAs.length ? { sameAs } : {}),
              ...(enr?.founded ? { foundingDate: String(enr.founded) } : {}),
              ...(enr?.owner ? { provider: { "@type": "Organization", name: enr.owner } } : {}),
              "broadcastServiceTier": "Free",
              "inLanguage": enr?.language || undefined,
              "potentialAction": { "@type": "WatchAction", "target": url }
            }
          ];
        },
        getBodyContent: (_lang) => {
          const factLines: string[] = [];
          if (enr?.owner) factLines.push(`<li><strong>Owner:</strong> ${escapeHtml(enr.owner)}</li>`);
          if (enr?.founded) factLines.push(`<li><strong>Founded:</strong> ${enr.founded}</li>`);
          if (enr?.language) factLines.push(`<li><strong>Language:</strong> ${escapeHtml(enr.language)}</li>`);
          if (enr?.country) factLines.push(`<li><strong>Country:</strong> ${escapeHtml(enr.country)}</li>`);
          const links: string[] = [];
          if (enr?.website) links.push(`<a href="${escapeHtml(enr.website)}" rel="nofollow noopener">Official website</a>`);
          if (enr?.wikipedia) links.push(`<a href="${escapeHtml(enr.wikipedia)}" rel="nofollow noopener">Wikipedia</a>`);
          const factsBlock = factLines.length
            ? `<aside><h2>About ${escapeHtml(channelName)}</h2>${enr?.description ? `<p>${escapeHtml(enr.description)}.</p>` : ''}<ul>${factLines.join('')}</ul>${links.length ? `<p>${links.join(' · ')}</p>` : ''}</aside>`
            : '';
          return `<article><h1>Watch ${escapeHtml(channelName)} from ${escapeHtml(country)} - Free Live Stream</h1>` +
            `<p>Stream ${escapeHtml(channelName)} live from ${escapeHtml(country)} on Carto TV. Completely free, no sign-up required.</p>` +
            factsBlock +
            `<nav><a href="/${_lang}/watch/${slug}">← More ${escapeHtml(country)} channels</a></nav></article>`;
        }
      });
    }
  }

  // Genre hub index — localized per language
  routes.push({
    pathWithoutLang: '/watch/genre',
    getTitle: () => 'Browse Free TV Channels by Genre | CartoTV',
    getDescription: () => 'Browse free live TV channels by genre — news, sports, kids, entertainment, music and movies. Watch instantly worldwide.',
    getJsonLd: (lang, url) => [{
      "@context": "https://schema.org", "@type": "CollectionPage",
      "name": "TV Channels by Genre", "url": url,
      "isPartOf": { "@type": "WebSite", "name": "Carto TV", "url": BASE_URL }
    }],
    getBodyContent: (_lang) => {
      const items = GENRE_DATA.map(g =>
        `    <li><a href="/${_lang}/watch/genre/${g.slug}">${g.name}</a></li>`
      ).join('\n');
      return `<nav aria-label="Genres"><h1>Browse TV Channels by Genre</h1>\n<ul>\n${items}\n</ul></nav>`;
    }
  });

  // Individual genre landing pages — localized title/desc per language
  for (const g of GENRE_DATA) {
    const seo = GENRE_SEO_DATA[g.slug];
    if (!seo) continue;
    routes.push({
      pathWithoutLang: `/watch/genre/${g.slug}`,
      getTitle: () => seo.title,
      getDescription: () => seo.description.slice(0, 160),
      getJsonLd: (lang, url) => [
        {
          "@context": "https://schema.org", "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": `${BASE_URL}/${lang}` },
            { "@type": "ListItem", "position": 2, "name": "Watch", "item": `${BASE_URL}/${lang}/watch` },
            { "@type": "ListItem", "position": 3, "name": "Genres", "item": `${BASE_URL}/${lang}/watch/genre` },
            { "@type": "ListItem", "position": 4, "name": g.name, "item": url }
          ]
        },
        {
          "@context": "https://schema.org", "@type": "CollectionPage",
          "name": seo.title,
          "description": seo.description,
          "url": url,
          "isPartOf": { "@type": "WebSite", "name": "Carto TV", "url": BASE_URL },
          "potentialAction": { "@type": "WatchAction", "target": url }
        }
      ],
      getBodyContent: (_lang) => {
        const countryLinks = countryNames.slice(0, 25).map(c =>
          `<li><a href="/${_lang}/watch/${toSlug(c)}">${c}</a></li>`
        ).join('');
        return `<article>${seo.longContent}<nav aria-label="Top countries"><h2>Top Countries for ${g.name}</h2><ul>${countryLinks}</ul></nav></article>`;
      }
    });
  }

  // Country × Genre matrix pages — 180 × 6 = 1,080 high-intent EN landing pages.
  // English-only to match existing channel-page SSG convention.
  for (const country of countryNames) {
    const slug = toSlug(country);
    for (const g of GENRE_DATA) {
      routes.push({
        pathWithoutLang: `/watch/${slug}/genre/${g.slug}`,
        englishOnly: true,
        canonicalLang: 'en',
        getTitle: () => `Watch Free ${g.name} TV from ${country} | CartoTV`.slice(0, 60),
        getDescription: () => `Stream free live ${g.name.toLowerCase()} TV channels from ${country}. Watch instantly, no signup — every ${g.name.toLowerCase()} broadcaster in ${country} on CartoTV.`.slice(0, 160),
        getJsonLd: (lang, url) => [
          {
            "@context": "https://schema.org", "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "Home", "item": `${BASE_URL}/${lang}` },
              { "@type": "ListItem", "position": 2, "name": "Watch", "item": `${BASE_URL}/${lang}/watch` },
              { "@type": "ListItem", "position": 3, "name": country, "item": `${BASE_URL}/${lang}/watch/${slug}` },
              { "@type": "ListItem", "position": 4, "name": g.name, "item": url },
            ],
          },
          {
            "@context": "https://schema.org", "@type": "CollectionPage",
            "name": `${g.name} TV Channels from ${country}`,
            "description": `Free live ${g.name.toLowerCase()} TV channels from ${country}`,
            "url": url,
            "isPartOf": { "@type": "WebSite", "name": "Carto TV", "url": BASE_URL },
            "potentialAction": { "@type": "WatchAction", "target": url },
          },
        ],
        getBodyContent: (_lang) => {
          const siblings = GENRE_DATA.filter(other => other.slug !== g.slug)
            .map(other => `<li><a href="/${_lang}/watch/${slug}/genre/${other.slug}">${other.name} channels from ${escapeHtml(country)}</a></li>`)
            .join('');
          return `<article>` +
            `<h1>Watch Free ${g.name} TV Channels from ${escapeHtml(country)} Online</h1>` +
            `<p>CartoTV streams every free-to-air ${g.name.toLowerCase()} television channel available from ${escapeHtml(country)} in one place — no subscription, no signup, just click and watch. Every stream plays instantly in your browser on desktop, mobile and smart TVs.</p>` +
            `<h2>About ${g.name} TV in ${escapeHtml(country)}</h2>` +
            `<p>The ${g.name.toLowerCase()} broadcasting landscape in ${escapeHtml(country)} reflects the country's culture, language and viewing habits. Tune in live to follow ${g.name.toLowerCase()} programming exactly as locals see it, with no regional blackouts and no paywall.</p>` +
            `<nav><h2>Browse Other Genres in ${escapeHtml(country)}</h2><ul>${siblings}</ul></nav>` +
            `<nav><a href="/${_lang}/watch/${slug}">← All ${escapeHtml(country)} channels</a></nav>` +
            `</article>`;
        },
      });
    }
  }


  // Blog index page — English-only content; only an /en page is generated.
  routes.push({
    pathWithoutLang: '/blog',
    englishOnly: true,
    canonicalLang: 'en',
    getTitle: () => 'Carto TV Blog - Free Live TV Streaming Tips & Guides',
    getDescription: () => 'Discover the best free TV channels from around the world. Tips, guides, and country-by-country reviews.',
    getJsonLd: (lang, url) => [{
      "@context": "https://schema.org", "@type": "Blog",
      "name": "Carto TV Blog", "url": url,
      "publisher": { "@type": "Organization", "name": "Carto TV" }
    }],
    getBodyContent: (_lang) => {
      const links = blogPosts.map(p =>
        `    <li><a href="/${_lang}/blog/${p.slug}">${escapeHtml(p.title)}</a></li>`
      ).join('\n');
      return `<nav aria-label="Blog Posts"><h2>Latest Articles</h2>\n<ul>\n${links}\n</ul></nav>`;
    }
  });

  // Individual blog posts
  for (const post of blogPosts) {
    routes.push({
      pathWithoutLang: `/blog/${post.slug}`,
      englishOnly: true,
      canonicalLang: 'en',
      getTitle: () => `${post.title} | Carto TV`,
      getDescription: () => post.description.slice(0, 160),
      getJsonLd: (lang, url) => [{
        "@context": "https://schema.org", "@type": "BlogPosting",
        "headline": post.title,
        "description": post.description,
        "datePublished": post.date,
        "author": { "@type": "Organization", "name": "Carto TV" },
        "publisher": { "@type": "Organization", "name": "Carto TV", "url": BASE_URL },
        "mainEntityOfPage": url
      }],
      getBodyContent: () =>
        `<article><h1>${escapeHtml(post.title)}</h1><p>${escapeHtml(post.description)}</p></article>`
    });
  }

  return routes;
}

export function prerender(outDir: string) {
  const templatePath = path.join(outDir, 'index.html');
  if (!fs.existsSync(templatePath)) {
    console.warn('⚠️ Prerender: dist/index.html not found, skipping.');
    return 0;
  }
  const template = fs.readFileSync(templatePath, 'utf-8');

  const countryNames = loadCountryNames();
  const translations = loadTranslations();
  const countrySEO = loadCountrySEO();
  const channelManifest = loadChannelManifest();
  const blogPosts = loadBlogPosts();
  const routes = buildRoutes(countryNames, countrySEO, channelManifest, blogPosts);

  let count = 0;

  // Hard cap: publishing rejects builds above 50,000 files. Keep well below it.
  const MAX_PRERENDER_PAGES = Number(process.env.MAX_PRERENDER_PAGES || 45000);
  let capped = false;

  outer: for (const lang of LANGUAGES) {
    const tr = translations[lang.code] || translations['en'] || {};

    for (const route of routes) {
      // English-only content (channel pages, matrix pages, blog) is emitted once
      // under /en — localized copies would be byte-identical duplicates that
      // canonicalize back to /en anyway, and they blow past the file-count limit.
      const forcedLang = route.canonicalLang || (route.englishOnly ? 'en' : undefined);
      if (forcedLang && lang.code !== forcedLang) continue;

      if (count >= MAX_PRERENDER_PAGES) {
        capped = true;
        break outer;
      }

      const pathWithoutLang = route.pathWithoutLang;
      const canonicalUrl = `${BASE_URL}/${lang.code}${pathWithoutLang}`;

      const meta: PageMeta = {
        title: route.getTitle(lang.code, tr),
        description: route.getDescription(lang.code, tr),
        canonicalUrl,
        pathWithoutLang,
        lang: lang.code,
        dir: lang.dir,
        jsonLd: route.getJsonLd?.(lang.code, canonicalUrl),
        bodyContent: route.getBodyContent?.(lang.code, tr),
      };

      const html = generatePageHtml(template, meta);

      // Write to dist/{lang}{path}/index.html
      const dirPath = path.join(outDir, lang.code, pathWithoutLang.replace(/^\//, ''));
      fs.mkdirSync(dirPath, { recursive: true });
      fs.writeFileSync(path.join(dirPath, 'index.html'), html);
      count++;
    }
  }

  if (capped) {
    console.warn(`⚠️  Prerender capped at ${MAX_PRERENDER_PAGES} pages — remaining routes are served dynamically.`);
  }

  return count;
}
