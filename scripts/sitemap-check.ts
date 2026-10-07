/**
 * Sitemap index validator.
 *
 * Generates the sitemap index and every child sitemap in memory (the same code
 * the server routes use) and asserts:
 *   1. The index lists every child sitemap exactly once, all absolute URLs.
 *   2. Every child sitemap referenced by the index renders (no 404s).
 *   3. Each child stays within the 50,000-URL / sitemap protocol limit.
 *   4. Every <loc> is an absolute, unique URL under the base domain.
 *   5. Hreflang-enabled entries carry all 11 languages + x-default, each
 *      pointing at the same path in the right language, and self-reference.
 *   6. Any <lastmod> is a valid ISO date (never a build timestamp).
 *   7. Every language variant of every path is discoverable somewhere.
 *
 * Run: bun scripts/sitemap-check.ts   (exits 1 on any error)
 */

import {
  LANGUAGES,
  generateSitemapByName,
  generateSitemapIndex,
  listSitemapFilenames,
} from "../src/lib/sitemaps";

const BASE_URL = "https://www.cartotv.com";
const MAX_URLS = 50000;

const errors: string[] = [];
const warnings: string[] = [];

function all(re: RegExp, s: string): string[] {
  const out: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(s)) !== null) out.push(m[1]);
  return out;
}

// 1. Index
const indexXml = generateSitemapIndex();
if (!indexXml.includes("<sitemapindex")) errors.push("index: missing <sitemapindex> root");
// The live channel sitemap is fetched at request time; skip it here.
const indexLocs = all(/<sitemap>\s*<loc>([^<]+)<\/loc>/g, indexXml).filter(
  (l) => !l.endsWith("/sitemaps/channels-live.xml"),
);
const expected = listSitemapFilenames().map((f) => `${BASE_URL}/sitemaps/${f}.xml`);

for (const loc of indexLocs) {
  if (!loc.startsWith(`${BASE_URL}/`)) errors.push(`index: non-absolute or off-domain loc "${loc}"`);
}
const seenIndex = new Set<string>();
for (const loc of indexLocs) {
  if (seenIndex.has(loc)) errors.push(`index: duplicate entry "${loc}"`);
  seenIndex.add(loc);
}
for (const e of expected) if (!seenIndex.has(e)) errors.push(`index: missing child sitemap "${e}"`);

// 2-6. Children
const allLocs = new Set<string>();
let totalUrls = 0;

for (const loc of indexLocs) {
  const file = loc.slice(BASE_URL.length + 1);
  const name = file.replace(/^sitemaps\//, "").replace(/\.xml$/, "");
  const xml = generateSitemapByName(name);
  if (!xml) {
    errors.push(`${file}: does not render (generateSitemapByName returned null)`);
    continue;
  }
  if (!xml.startsWith('<?xml') || !xml.includes("</urlset>")) {
    errors.push(`${file}: malformed XML document`);
    continue;
  }

  const blocks = xml.split("<url>").slice(1);
  totalUrls += blocks.length;
  if (blocks.length === 0) errors.push(`${file}: contains no <url> entries`);
  if (blocks.length > MAX_URLS) errors.push(`${file}: ${blocks.length} URLs exceeds the ${MAX_URLS} limit`);

  for (const block of blocks) {
    const locM = block.match(/<loc>([^<]+)<\/loc>/);
    if (!locM) {
      errors.push(`${file}: <url> entry without <loc>`);
      continue;
    }
    const url = locM[1];
    if (!url.startsWith(`${BASE_URL}/`)) errors.push(`${file}: non-absolute loc "${url}"`);
    if (allLocs.has(url)) errors.push(`${file}: duplicate URL across sitemaps "${url}"`);
    allLocs.add(url);

    const lastmod = block.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1];
    if (lastmod && !/^\d{4}-\d{2}-\d{2}(T[\d:.+Z-]+)?$/.test(lastmod)) {
      errors.push(`${file}: invalid <lastmod> "${lastmod}" for ${url}`);
    }

    const alts = [...block.matchAll(/hreflang="([^"]+)"\s+href="([^"]+)"/g)].map((m) => ({
      lang: m[1],
      href: m[2],
    }));
    if (alts.length === 0) {
      warnings.push(`${file}: no hreflang alternates for ${url}`);
      continue;
    }
    const path = url.slice(`${BASE_URL}/`.length).split("/").slice(1).join("/");
    const suffix = path ? `/${path}` : "";
    const codes = new Set(alts.map((a) => a.lang));
    for (const lang of LANGUAGES) {
      if (!codes.has(lang)) errors.push(`${file}: ${url} missing hreflang="${lang}"`);
    }
    if (!codes.has("x-default")) errors.push(`${file}: ${url} missing hreflang="x-default"`);
    for (const { lang, href } of alts) {
      const target = lang === "x-default" ? "en" : lang;
      const want = `${BASE_URL}/${target}${suffix}`;
      if (href !== want) errors.push(`${file}: ${url} hreflang="${lang}" should be "${want}", got "${href}"`);
    }
    if (!alts.some((a) => a.href === url)) {
      errors.push(`${file}: ${url} is not self-referenced in its hreflang set`);
    }
  }
}

// 7. Every language variant discoverable
const pathsByLang = new Map<string, Set<string>>();
for (const url of allLocs) {
  const rest = url.slice(`${BASE_URL}/`.length);
  const [lang, ...seg] = rest.split("/");
  if (!LANGUAGES.includes(lang)) continue;
  if (!pathsByLang.has(lang)) pathsByLang.set(lang, new Set());
  pathsByLang.get(lang)!.add("/" + seg.join("/"));
}
const en = pathsByLang.get("en") ?? new Set<string>();
for (const lang of LANGUAGES) {
  if (lang === "en") continue;
  const set = pathsByLang.get(lang);
  if (!set) {
    errors.push(`coverage: no URLs at all for language "${lang}"`);
    continue;
  }
  const missing = [...en].filter((p) => !set.has(p));
  // /blog is English-only by design.
  const real = missing.filter((p) => p !== "/blog" && !p.startsWith("/blog/"));
  if (real.length) {
    errors.push(`coverage: "${lang}" missing ${real.length} path(s), e.g. ${real.slice(0, 3).join(", ")}`);
  }
}

console.log(`🔎 Sitemap check: ${indexLocs.length} sitemaps, ${totalUrls} URLs, ${LANGUAGES.length} languages`);
for (const w of warnings.slice(0, 20)) console.warn(`⚠️  ${w}`);
if (warnings.length > 20) console.warn(`⚠️  …and ${warnings.length - 20} more warnings`);
for (const e of errors.slice(0, 50)) console.error(`❌ ${e}`);
if (errors.length) {
  console.error(`\n❌ Sitemap check failed with ${errors.length} error(s).`);
  process.exit(1);
}
console.log(`✅ Sitemap check passed (${warnings.length} warning(s)).`);
