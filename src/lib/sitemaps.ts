/**
 * Sitemap generation for CartoTV — served dynamically by the SSR server routes
 * (src/routes/sitemap*.xml.ts). Replaces the old build-time generator in
 * scripts/generate-sitemaps.ts; the files are no longer written to disk.
 *
 * <lastmod> is emitted only where an authoritative, page-specific timestamp
 * exists (blog post publication dates). It is never stamped from the build date.

 */

import { blogPosts } from "@/data/blog/posts";
import { blogAuthors } from "@/data/blog/authors";
import { catalogByCountry, catalogGenreCounts } from "@/lib/channel-index";
import { toSlug as countrySlug } from "@/utils/countrySlug";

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

/** Minimum indexable channels for a country x genre page to be listed. */
const MIN_COUNTRY_GENRE_CHANNELS = 3;

function watchPaths(): PathSpec[] {
  const out: PathSpec[] = [
    { path: "/watch", changefreq: "daily", priority: "0.7" },
  ];
  // Only countries that currently have watchable channels.
  for (const { country } of catalogByCountry()) {
    out.push({ path: `/watch/${countrySlug(country.name)}`, changefreq: "weekly", priority: "0.6" });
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
  for (const { country } of catalogByCountry()) {
    const cs = countrySlug(country.name);
    const counts = catalogGenreCounts(country);
    for (const slug of GENRE_SLUGS) {
      if ((counts[slug] ?? 0) < MIN_COUNTRY_GENRE_CHANNELS) continue;
      out.push({
        path: `/watch/${cs}/genre/${slug}`,
        changefreq: "weekly",
        priority: "0.4",
      });
    }
  }
  return out;
}

// <lastmod> comes from each post's own dates in src/data/blog/posts.ts (dateModified,
// falling back to the publication date) — a page-specific timestamp, never the build date.
// Author bio pages are listed with the blog and take the newest date of their posts.
function blogPaths(lang: string): PathSpec[] {
  if (lang !== "en") return [];
  const posts = blogPosts.map((post) => ({
    path: `/blog/${post.slug}`,
    changefreq: "weekly",
    priority: "0.9",
    lastmod: post.dateModified ?? post.date,
  }));
  const authors = blogAuthors.map((author) => {
    const dates = blogPosts
      .filter((post) => post.authorSlug === author.slug)
      .map((post) => post.dateModified ?? post.date)
      .sort();
    return {
      path: `/authors/${author.slug}`,
      changefreq: "monthly",
      priority: "0.5",
      ...(dates.length ? { lastmod: dates[dates.length - 1] } : {}),
    };
  });
  return [...posts, ...authors];
}


const CONTENT_TYPES: Record<
  string,
  { paths: (lang: string) => PathSpec[]; hreflang: boolean; languages?: readonly string[] }
> = {
  pages: { paths: pagesPaths, hreflang: true },
  // Listing pages are indexed in English only until the core pages are indexed;
  // the other languages stay available to visitors but are noindex.
  watch: { paths: watchPaths, hreflang: false, languages: ["en"] },
  genres: { paths: genrePaths, hreflang: false, languages: ["en"] },
  "country-genres": { paths: countryGenrePaths, hreflang: false, languages: ["en"] },
  blog: { paths: blogPaths, hreflang: false, languages: ["en"] },
};
// Channel pages are served by the live sitemap (/sitemaps/channels-live.xml).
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
