/**
 * Post-build SEO verifier.
 *
 * Scans every prerendered HTML file under dist/ and validates:
 *   1. A single <link rel="canonical"> exists.
 *   2. For routes whose content is shared across languages
 *      (country / channel / genre / blog), the canonical points to /en/.
 *      For fully translated routes (home, who-we-are, terms, privacy)
 *      the canonical self-references the page's own language.
 *   3. hreflang tags exist for all 11 languages + x-default.
 *   4. The x-default hreflang points to the /en/ version.
 *   5. The canonical URL appears in the hreflang set.
 *
 * Exits with code 1 if any errors are found so build pipelines can fail loud.
 */

import fs from 'fs';
import path from 'path';

const BASE_URL = 'https://cartotv.com';
const LANGUAGES = ['en', 'es', 'fr', 'pt', 'ar', 'de', 'hi', 'zh', 'sw', 'id', 'ru'];

// Returns true when a route's content is English-only and must canonicalize to /en.
// - /blog and /blog/<post>: blog posts are English-only
// - /watch/<country>/<channel>: channel pages are English-only (englishOnly: true in prerender)
//
// Everything else under /watch (the watch index, country pages, genre hub, genre pages)
// AND the fully translated static pages (home, who-we-are, terms, privacy)
// self-canonicalize per language because they have localized titles/descriptions.
function isEnCanonicalRoute(pathWithoutLang: string): boolean {
  if (pathWithoutLang === '/blog' || pathWithoutLang.startsWith('/blog/')) return true;
  // /watch/<country>/<channel> → 4 parts when split on '/'
  if (pathWithoutLang.startsWith('/watch/')) {
    const parts = pathWithoutLang.split('/').filter(Boolean);
    // ['watch', country, channel] → 3 parts, but exclude /watch/genre/<slug>
    if (parts.length === 3 && parts[1] !== 'genre') return true;
  }
  return false;
}

interface Issue {
  file: string;
  message: string;
}

function walkHtml(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkHtml(full, out);
    else if (entry.isFile() && entry.name === 'index.html') out.push(full);
  }
  return out;
}

function relUrl(file: string, distDir: string): { lang: string; pathWithoutLang: string } | null {
  const rel = path.relative(distDir, file).replace(/\\/g, '/').replace(/\/index\.html$/, '');
  const parts = rel.split('/').filter(Boolean);
  if (parts.length === 0) return null; // root index.html (template)
  const lang = parts[0];
  if (!LANGUAGES.includes(lang)) return null;
  const pathWithoutLang = parts.length > 1 ? '/' + parts.slice(1).join('/') : '';
  return { lang, pathWithoutLang };
}

function expectedCanonical(lang: string, pathWithoutLang: string): string {
  const canonicalLang = isEnCanonicalRoute(pathWithoutLang) ? 'en' : lang;
  return `${BASE_URL}/${canonicalLang}${pathWithoutLang}`;
}

function extractCanonicals(html: string): string[] {
  const re = /<link[^>]+rel=["']canonical["'][^>]*href=["']([^"']+)["']/gi;
  const out: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) out.push(m[1]);
  return out;
}

function extractHreflangs(html: string): { hreflang: string; href: string }[] {
  const re = /<link[^>]+rel=["']alternate["'][^>]*hreflang=["']([^"']+)["'][^>]*href=["']([^"']+)["']/gi;
  // Also handle reversed attribute order
  const re2 = /<link[^>]+rel=["']alternate["'][^>]*href=["']([^"']+)["'][^>]*hreflang=["']([^"']+)["']/gi;
  const out: { hreflang: string; href: string }[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) out.push({ hreflang: m[1], href: m[2] });
  while ((m = re2.exec(html)) !== null) out.push({ hreflang: m[2], href: m[1] });
  return out;
}

export function runSeoCheck(distDir: string): { checked: number; errors: Issue[]; warnings: Issue[] } {
  const errors: Issue[] = [];
  const warnings: Issue[] = [];
  const files = walkHtml(distDir);
  let checked = 0;

  for (const file of files) {
    const info = relUrl(file, distDir);
    if (!info) continue;
    checked++;

    const html = fs.readFileSync(file, 'utf-8');
    const rel = path.relative(distDir, file);

    // 1. Canonical
    const canonicals = extractCanonicals(html);
    if (canonicals.length === 0) {
      errors.push({ file: rel, message: 'Missing <link rel="canonical">' });
    } else if (canonicals.length > 1) {
      errors.push({ file: rel, message: `Multiple canonical tags found: ${canonicals.join(', ')}` });
    } else {
      const expected = expectedCanonical(info.lang, info.pathWithoutLang);
      if (canonicals[0] !== expected) {
        errors.push({
          file: rel,
          message: `Canonical mismatch — expected "${expected}", got "${canonicals[0]}"`,
        });
      }
    }

    // 2. Hreflang
    const hreflangs = extractHreflangs(html);
    const codes = new Set(hreflangs.map(h => h.hreflang));
    for (const lang of LANGUAGES) {
      if (!codes.has(lang)) {
        errors.push({ file: rel, message: `Missing hreflang for "${lang}"` });
      }
    }
    if (!codes.has('x-default')) {
      errors.push({ file: rel, message: 'Missing hreflang="x-default"' });
    }

    // 3. Hreflang set must match canonical policy
    if (canonicals.length === 1) {
      const expected = expectedCanonical(info.lang, info.pathWithoutLang);
      const isEnCanonical = expected.startsWith(`${BASE_URL}/en`) &&
        !SELF_CANONICAL_PATHS.has(info.pathWithoutLang) &&
        EN_CANONICAL_PREFIXES.some(p => info.pathWithoutLang === p || info.pathWithoutLang.startsWith(p + '/'));

    if (canonicals.length === 1) {
      const expected = expectedCanonical(info.lang, info.pathWithoutLang);
      const isEnCanonical = isEnCanonicalRoute(info.pathWithoutLang);

      for (const { hreflang, href } of hreflangs) {
        const expectedHref = isEnCanonical
          ? expected // all hreflangs point to /en canonical
          : `${BASE_URL}/${hreflang === 'x-default' ? 'en' : hreflang}${info.pathWithoutLang}`;
        if (href !== expectedHref) {
          errors.push({
            file: rel,
            message: `hreflang="${hreflang}" mismatch — expected "${expectedHref}", got "${href}"`,
          });
        }
      }

      // 4. Canonical must appear in hreflang set
      const hrefs = new Set(hreflangs.map(h => h.href));
      if (!hrefs.has(canonicals[0])) {
        warnings.push({
          file: rel,
          message: `Canonical "${canonicals[0]}" not present in hreflang alternates`,
        });
      }
    }
  }

  return { checked, errors, warnings };
}

// CLI mode: `bun scripts/seo-check.ts [distDir]`
if (import.meta.url === `file://${process.argv[1]}`) {
  const dist = path.resolve(process.argv[2] || 'dist');
  if (!fs.existsSync(dist)) {
    console.error(`❌ dist directory not found: ${dist}`);
    process.exit(1);
  }
  const { checked, errors, warnings } = runSeoCheck(dist);
  console.log(`🔎 SEO check: scanned ${checked} prerendered pages`);
  for (const w of warnings) console.warn(`⚠️  ${w.file} — ${w.message}`);
  for (const e of errors) console.error(`❌ ${e.file} — ${e.message}`);
  if (errors.length) {
    console.error(`\n❌ SEO check failed with ${errors.length} error(s).`);
    process.exit(1);
  }
  console.log(`✅ SEO check passed (${warnings.length} warning(s)).`);
}
