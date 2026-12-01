/**
 * Sitemap generation for CartoTV — served dynamically by the SSR server routes
 * (src/routes/sitemap*.xml.ts). Replaces the old build-time generator in
 * scripts/generate-sitemaps.ts; the files are no longer written to disk.
 *
 * <lastmod> is emitted only where an authoritative, page-specific timestamp
 * exists (blog post publication dates). It is never stamped from the build date.

 */

import manifest from "../../scripts/channel-manifest.json";
import { blogPosts } from "@/data/blog/posts";

const BASE_URL = "https://cartotv.com";
export const LANGUAGES = [
  "en",
  "es",
  "fr",
  "de",
  "pt",
  "ar",
  "zh",
  "hi",
  "sw",
  "id",
  "ru",
];
const MAX_URLS_PER_SITEMAP = 15000;

// Country names must match src/data/countries.ts exactly
const COUNTRY_NAMES = [
  "Afghanistan",
  "Albania",
  "Algeria",
  "Andorra",
  "Angola",
  "Antigua and Barbuda",
  "Argentina",
  "Armenia",
  "Australia",
  "Austria",
  "Azerbaijan",
  "Bahamas",
  "Bahrain",
  "Bangladesh",
  "Barbados",
  "Belarus",
  "Belgium",
  "Belize",
  "Benin",
  "Bhutan",
  "Bolivia",
  "Bosnia and Herzegovina",
  "Botswana",
  "Brazil",
  "Brunei",
  "Bulgaria",
  "Burkina Faso",
  "Burundi",
  "Côte d'Ivoire",
  "Cabo Verde",
  "Cambodia",
  "Cameroon",
  "Canada",
  "Central African Republic",
  "Chad",
  "Chile",
  "China",
  "Colombia",
  "Comoros",
  "Congo",
  "Costa Rica",
  "Croatia",
  "Cuba",
  "Cyprus",
  "Czech Republic",
  "DR Congo",
  "Denmark",
  "Djibouti",
  "Dominica",
  "Dominican Republic",
  "Ecuador",
  "Egypt",
  "El Salvador",
  "Equatorial Guinea",
  "Eritrea",
  "Estonia",
  "Eswatini",
  "Ethiopia",
  "Fiji",
  "Finland",
  "France",
  "Gabon",
  "Gambia",
  "Georgia",
  "Germany",
  "Ghana",
  "Greece",
  "Grenada",
  "Guatemala",
  "Guinea",
  "Guinea-Bissau",
  "Guyana",
  "Haiti",
  "Honduras",
  "Hungary",
  "Iceland",
  "India",
  "Indonesia",
  "Iran",
  "Iraq",
  "Ireland",
  "Israel",
  "Italy",
  "Jamaica",
  "Japan",
  "Jordan",
  "Kazakhstan",
  "Kenya",
  "Kiribati",
  "Kuwait",
  "Kyrgyzstan",
  "Laos",
  "Latvia",
  "Lebanon",
  "Lesotho",
  "Liberia",
  "Libya",
  "Liechtenstein",
  "Lithuania",
  "Luxembourg",
  "Madagascar",
  "Malawi",
  "Malaysia",
  "Maldives",
  "Mali",
  "Malta",
  "Mauritania",
  "Mauritius",
  "Mexico",
  "Moldova",
  "Monaco",
  "Mongolia",
  "Montenegro",
  "Morocco",
  "Mozambique",
  "Myanmar",
  "Namibia",
  "Nepal",
  "Netherlands",
  "New Zealand",
  "Nicaragua",
  "Niger",
  "Nigeria",
  "North Korea",
  "North Macedonia",
  "Norway",
  "Oman",
  "Pakistan",
  "Panama",
  "Papua New Guinea",
  "Paraguay",
  "Peru",
  "Philippines",
  "Poland",
  "Portugal",
  "Qatar",
  "Romania",
  "Russia",
  "Rwanda",
  "Saudi Arabia",
  "Senegal",
  "Serbia",
  "Sierra Leone",
  "Singapore",
  "Slovakia",
  "Slovenia",
  "Somalia",
  "South Africa",
  "South Korea",
  "South Sudan",
  "Spain",
  "Sri Lanka",
  "Sudan",
  "Suriname",
  "Sweden",
  "Switzerland",
  "Syria",
  "Taiwan",
  "Tajikistan",
  "Tanzania",
  "Thailand",
  "Togo",
  "Trinidad and Tobago",
  "Tunisia",
  "Turkey",
  "Turkmenistan",
  "Uganda",
  "Ukraine",
  "United Arab Emirates",
  "United Kingdom",
  "United States",
  "Uruguay",
  "Uzbekistan",
  "Vatican City",
  "Venezuela",
  "Vietnam",
  "Yemen",
  "Zambia",
  "Zimbabwe",
];

const channelManifest = manifest as { countries: Record<string, string[]> };

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function hreflangBlock(path: string): string {
  const links = LANGUAGES.map(
    (lang) =>
      `    <xhtml:link rel="alternate" hreflang="${lang}" href="${BASE_URL}/${lang}${path}" />`,
  );
  links.push(
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${BASE_URL}/en${path}" />`,
  );
  return links.join("\n");
}

function urlEntry(
  lang: string,
  path: string,
  changefreq: string,
  priority: string,
  withHreflang = false,
  lastmod?: string,
): string {
  const hreflang = withHreflang ? `\n${hreflangBlock(path)}` : "";
  const lastmodLine = lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : "";
  return `  <url>
    <loc>${BASE_URL}/${lang}${path}</loc>${lastmodLine}
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>${hreflang}
  </url>`;
}

function xmlHeader(): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">`;
}

const GENRE_SLUGS = [
  "news",
  "sports",
  "kids",
  "entertainment",
  "music",
  "movies",
];

interface PathSpec {
  path: string;
  changefreq: string;
  priority: string;
  lastmod?: string;
  hreflang?: boolean;
}

/**
 * Core translated pages, per language.
 * The blog index is translated per language and participates in the
 * same hreflang cluster as the localized blog posts.
 */
function pagesPaths(lang: string): PathSpec[] {
  // Crawl-budget policy: the 11 language home pages are the top priority in
  // every language (1.0), followed by blog content. Deep, long-tail listing
  // pages are deliberately ranked lower so crawlers reach the important
  // pages first.
  const core = [
    { path: "", changefreq: "daily", enPriority: "1.0", otherPriority: "1.0" },
    {
      path: "/tv-guide",
      changefreq: "daily",
      enPriority: "0.9",
      otherPriority: "0.8",
    },
    {
      path: "/who-we-are",
      changefreq: "monthly",
      enPriority: "0.6",
      otherPriority: "0.5",
    },
    {
      path: "/terms",
      changefreq: "yearly",
      enPriority: "0.3",
      otherPriority: "0.3",
    },
    {
      path: "/privacy",
      changefreq: "yearly",
      enPriority: "0.3",
      otherPriority: "0.3",
    },
  ];
  const out: PathSpec[] = core.map((p) => ({
    path: p.path,
    changefreq: p.changefreq,
    priority: lang === "en" ? p.enPriority : p.otherPriority,
    hreflang: true,
  }));
  if (lang === "en") {
    out.push({
      path: "/blog",
      changefreq: "daily",
      priority: "0.9",
      hreflang: false,
    });
  }
  return out;
}

function watchPaths(): PathSpec[] {
  const out: PathSpec[] = [
    { path: "/watch", changefreq: "daily", priority: "0.7" },
  ];
  for (const slug of COUNTRY_NAMES.map(toSlug)) {
    out.push({ path: `/watch/${slug}`, changefreq: "weekly", priority: "0.6" });
  }
  return out;
}

function genrePaths(): PathSpec[] {
  const out: PathSpec[] = [
    { path: "/watch/genre", changefreq: "weekly", priority: "0.7" },
  ];
  for (const slug of GENRE_SLUGS) {
    out.push({
      path: `/watch/genre/${slug}`,
      changefreq: "daily",
      priority: "0.7",
    });
  }
  return out;
}

function countryGenrePaths(): PathSpec[] {
  const out: PathSpec[] = [];
  for (const country of COUNTRY_NAMES) {
    const cs = toSlug(country);
    for (const slug of GENRE_SLUGS) {
      out.push({
        path: `/watch/${cs}/genre/${slug}`,
        changefreq: "monthly",
        priority: "0.4",
      });
    }
  }
  return out;
}

// <lastmod> comes from each post's own publication date in src/data/blog/posts.ts —
// a page-specific timestamp, never the build date.
function blogPaths(lang: string): PathSpec[] {
  if (lang !== "en") return [];
  return blogPosts.map((post) => ({
    path: `/blog/${post.slug}`,
    changefreq: "weekly",
    priority: "0.9",
    lastmod: post.date,
  }));
}

function channelPaths(): PathSpec[] {
  const out: PathSpec[] = [];
  for (const [country, channels] of Object.entries(channelManifest.countries)) {
    const cs = toSlug(country);
    for (const ch of channels) {
      out.push({
        path: `/watch/${cs}/${toSlug(ch)}`,
        changefreq: "weekly",
        priority: "0.6",
      });
    }
  }
  return out;
}

const CONTENT_TYPES: Record<
  string,
  { paths: (lang: string) => PathSpec[]; hreflang: boolean; languages?: readonly string[] }
> = {
  pages: { paths: pagesPaths, hreflang: true },
  watch: { paths: watchPaths, hreflang: true },
  genres: { paths: genrePaths, hreflang: true },
  "country-genres": { paths: countryGenrePaths, hreflang: true },
  blog: { paths: blogPaths, hreflang: false, languages: ["en"] },
};
// Channel pages are served by the live sitemap (/sitemaps/channels-live.xml).
void channelPaths;
export const LIVE_CHANNEL_SITEMAP = "channels-live";

function chunkCount(total: number): number {
  return Math.max(1, Math.ceil(total / MAX_URLS_PER_SITEMAP));
}

function filenamesFor(
  type: string,
  count: number,
  languages: readonly string[] = LANGUAGES,
): string[] {
  const chunks = chunkCount(count);
  const out: string[] = [];
  for (const lang of languages) {
    if (chunks === 1) {
      out.push(`${type}-${lang}`);
    } else {
      for (let i = 1; i <= chunks; i++) out.push(`${type}-${lang}-${i}`);
    }
  }
  return out;
}

/**
 * All child sitemap names, computed without rendering any XML.
 * Each is served at /sitemaps/<name>.xml.
 */
export function listSitemapFilenames(): string[] {
  const out: string[] = [];
  for (const [type, def] of Object.entries(CONTENT_TYPES)) {
    out.push(...filenamesFor(type, def.paths("en").length, def.languages));
  }
  return out;
}

/** Legacy alias: the English pages sitemap. */
export function generatePagesSitemap(): string {
  return renderSitemap("pages", "en", 1)!;
}

function renderSitemap(
  type: string,
  lang: string,
  chunk: number,
): string | null {
  const def = CONTENT_TYPES[type];
  if (!def || (def.languages && !def.languages.includes(lang))) return null;
  const paths = def.paths(lang);
  const chunks = chunkCount(def.paths("en").length);
  if (chunk < 1 || chunk > chunks) return null;

  const slice = paths.slice(
    (chunk - 1) * MAX_URLS_PER_SITEMAP,
    chunk * MAX_URLS_PER_SITEMAP,
  );
  const urls = slice.map((p) =>
    urlEntry(
      lang,
      p.path,
      p.changefreq,
      p.priority,
      p.hreflang ?? def.hreflang,
      p.lastmod,
    ),
  );
  return `${xmlHeader()}\n\n${urls.join("\n\n")}\n\n</urlset>`;
}

/**
 * Render one named child sitemap on demand, or null when the name is unknown.
 * @param name e.g. "pages-en", "watch-en", "channels-fr", "channels-fr-2"
 */
export function generateSitemapByName(name: string): string | null {
  // Legacy single-file pages sitemap.
  if (name === "pages") return generatePagesSitemap();

  // Parse `${type}-${lang}` or `${type}-${lang}-${chunk}`
  const match = name.match(/^([a-z-]+)-([a-z]{2})(?:-(\d+))?$/);
  if (!match) return null;
  const [, type, lang, chunkStr] = match;
  if (!type || !lang || !LANGUAGES.includes(lang)) return null;
  const def = CONTENT_TYPES[type];
  if (!def) return null;

  const chunks = chunkCount(def.paths("en").length);
  if (chunks === 1 && chunkStr) return null;
  if (chunks > 1 && !chunkStr) return null;

  return renderSitemap(type, lang, chunkStr ? parseInt(chunkStr, 10) : 1);
}

/** Sitemap index referencing every child sitemap. */
export function generateSitemapIndex(): string {
  const entries = [...listSitemapFilenames(), LIVE_CHANNEL_SITEMAP]
    .map(
      (f) =>
        `  <sitemap>\n    <loc>${BASE_URL}/sitemaps/${f}.xml</loc>\n  </sitemap>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</sitemapindex>`;
}

export function xmlResponse(body: string): Response {
  return new Response(body, {
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  });
}
