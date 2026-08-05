/**
 * Sitemap generation for CartoTV — served dynamically by the SSR server routes
 * (src/routes/sitemap*.xml.ts). Replaces the old build-time generator in
 * scripts/generate-sitemaps.ts; the files are no longer written to disk.
 *
 * <lastmod> is intentionally omitted: the old generator stamped the build date,
 * which is not a page-specific change timestamp.
 */

import manifest from "../../scripts/channel-manifest.json";

const BASE_URL = "https://cartotv.com";
export const LANGUAGES = ["en", "es", "fr", "de", "pt", "ar", "zh", "hi", "sw", "id", "ru"];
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

const channelManifest = manifest as { countries: Record<string, string[]> };

function toSlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function hreflangBlock(path: string): string {
  const links = LANGUAGES.map(
    (lang) => `    <xhtml:link rel="alternate" hreflang="${lang}" href="${BASE_URL}/${lang}${path}" />`,
  );
  links.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${BASE_URL}/en${path}" />`);
  return links.join("\n");
}

function urlEntry(lang: string, path: string, changefreq: string, priority: string, withHreflang = false): string {
  const hreflang = withHreflang ? `\n${hreflangBlock(path)}` : "";
  return `  <url>
    <loc>${BASE_URL}/${lang}${path}</loc>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>${hreflang}
  </url>`;
}

function xmlHeader(): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">`;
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

const GENRE_SLUGS = ["news", "sports", "kids", "entertainment", "music", "movies"];

interface PathSpec { path: string; changefreq: string; priority: string }

function watchPaths(): PathSpec[] {
  const out: PathSpec[] = [{ path: "/watch", changefreq: "daily", priority: "0.8" }];
  for (const slug of COUNTRY_NAMES.map(toSlug)) {
    out.push({ path: `/watch/${slug}`, changefreq: "weekly", priority: "0.7" });
  }
  return out;
}

function genrePaths(): PathSpec[] {
  const out: PathSpec[] = [{ path: "/watch/genre", changefreq: "weekly", priority: "0.8" }];
  for (const slug of GENRE_SLUGS) {
    out.push({ path: `/watch/genre/${slug}`, changefreq: "daily", priority: "0.9" });
  }
  return out;
}

function countryGenrePaths(): PathSpec[] {
  const out: PathSpec[] = [];
  for (const country of COUNTRY_NAMES) {
    const cs = toSlug(country);
    for (const slug of GENRE_SLUGS) {
      out.push({ path: `/watch/${cs}/genre/${slug}`, changefreq: "weekly", priority: "0.7" });
    }
  }
  return out;
}

function blogPaths(): PathSpec[] {
  return BLOG_SLUGS.map((slug) => ({ path: `/blog/${slug}`, changefreq: "monthly", priority: "0.7" }));
}

function channelPaths(): PathSpec[] {
  const out: PathSpec[] = [];
  for (const [country, channels] of Object.entries(channelManifest.countries)) {
    const cs = toSlug(country);
    for (const ch of channels) {
      out.push({ path: `/watch/${cs}/${toSlug(ch)}`, changefreq: "weekly", priority: "0.6" });
    }
  }
  return out;
}

const CONTENT_TYPES: Record<string, { paths: () => PathSpec[]; hreflang: boolean }> = {
  "watch": { paths: watchPaths, hreflang: true },
  "genres": { paths: genrePaths, hreflang: true },
  "country-genres": { paths: countryGenrePaths, hreflang: true },
  "blog": { paths: blogPaths, hreflang: true },
  "channels": { paths: channelPaths, hreflang: true },
};

function chunkCount(total: number): number {
  return Math.max(1, Math.ceil(total / MAX_URLS_PER_SITEMAP));
}

function filenamesFor(type: string, count: number): string[] {
  const chunks = chunkCount(count);
  const out: string[] = [];
  for (const lang of LANGUAGES) {
    if (chunks === 1) {
      out.push(`sitemap-${type}-${lang}.xml`);
    } else {
      for (let i = 1; i <= chunks; i++) out.push(`sitemap-${type}-${lang}-${i}.xml`);
    }
  }
  return out;
}

/** All child sitemap filenames, computed without rendering any XML. */
export function listSitemapFilenames(): string[] {
  const out: string[] = ["sitemap-pages.xml"];
  for (const [type, def] of Object.entries(CONTENT_TYPES)) {
    out.push(...filenamesFor(type, def.paths().length));
  }
  return out;
}

/** Pages sitemap (translated core pages + English-only blog index). */
export function generatePagesSitemap(): string {
  const multilingualPages = [
    { path: "", changefreq: "daily", enPriority: "1.0", otherPriority: "0.9" },
    { path: "/who-we-are", changefreq: "monthly", enPriority: "0.7", otherPriority: "0.6" },
    { path: "/terms", changefreq: "yearly", enPriority: "0.5", otherPriority: "0.4" },
    { path: "/privacy", changefreq: "yearly", enPriority: "0.5", otherPriority: "0.4" },
  ];
  const urls: string[] = [];
  for (const page of multilingualPages) {
    for (const lang of LANGUAGES) {
      const priority = lang === "en" ? page.enPriority : page.otherPriority;
      urls.push(urlEntry(lang, page.path, page.changefreq, priority, true));
    }
  }
  urls.push(urlEntry("en", "/blog", "weekly", "0.8"));
  return `${xmlHeader()}\n\n${urls.join("\n\n")}\n\n</urlset>`;
}

/**
 * Render one named child sitemap on demand, or null when the name is unknown.
 * @param name e.g. "pages", "watch-en", "channels-fr", "channels-fr-2"
 */
export function generateSitemapByName(name: string): string | null {
  if (name === "pages") return generatePagesSitemap();

  // Parse `${type}-${lang}` or `${type}-${lang}-${chunk}`
  const match = name.match(/^([a-z-]+)-([a-z]{2})(?:-(\d+))?$/);
  if (!match) return null;
  const [, type, lang, chunkStr] = match;
  if (!type || !lang || !LANGUAGES.includes(lang)) return null;
  const def = CONTENT_TYPES[type];
  if (!def) return null;

  const paths = def.paths();
  const chunks = chunkCount(paths.length);
  const chunk = chunkStr ? parseInt(chunkStr, 10) : 1;
  if (chunk < 1 || chunk > chunks) return null;
  if (chunks === 1 && chunkStr) return null;
  if (chunks > 1 && !chunkStr) return null;

  const slice = paths.slice((chunk - 1) * MAX_URLS_PER_SITEMAP, chunk * MAX_URLS_PER_SITEMAP);
  const urls = slice.map((p) => urlEntry(lang, p.path, p.changefreq, p.priority, def.hreflang));
  return `${xmlHeader()}\n\n${urls.join("\n\n")}\n\n</urlset>`;
}

/** Sitemap index referencing every child sitemap. */
export function generateSitemapIndex(): string {
  const entries = listSitemapFilenames()
    .map((f) => `  <sitemap>\n    <loc>${BASE_URL}/${f}</loc>\n  </sitemap>`)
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
