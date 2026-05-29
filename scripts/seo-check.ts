/**
 * Post-build SEO verifier.
 *
 * Scans every prerendered HTML file under dist/ and validates:
 *   1. A single <link rel="canonical"> exists.
 *   2. English-only routes (country / channel / genre / blog) are generated for
 *      English only, self-canonical to /en/, and carry NO hreflang (single-language).
 *   3. Fully translated routes (home, who-we-are, terms, privacy) self-canonicalize
 *      per language and carry self-referential hreflang for all 11 languages +
 *      x-default (pointing to /en/), including their own canonical URL.
 *
 * Exits with code 1 if any errors are found so build pipelines can fail loud.
 */

import fs from 'fs';
import path from 'path';

const BASE_URL = 'https://cartotv.com';
const LANGUAGES = ['en', 'es', 'fr', 'pt', 'ar', 'de', 'hi', 'zh', 'sw', 'id', 'ru'];

// Routes (path-without-lang prefix) whose content is English-only and must
// canonicalize to /en/. Anything matching one of these prefixes (after the
// /:lang segment) is treated as an English-canonical route.
const EN_CANONICAL_PREFIXES = ['/watch', '/blog'];

// Fully translated routes that self-canonicalize per language.
const SELF_CANONICAL_PATHS = new Set(['', '/who-we-are', '/terms', '/privacy']);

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
  const isEnCanonical =
    !SELF_CANONICAL_PATHS.has(pathWithoutLang) &&
    EN_CANONICAL_PREFIXES.some(p => pathWithoutLang === p || pathWithoutLang.startsWith(p + '/'));
  const canonicalLang = isEnCanonical ? 'en' : lang;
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

    // 2. Hreflang — policy depends on whether the route is English-only or translated.
    const hreflangs = extractHreflangs(html);
    const isEnCanonical =
      !SELF_CANONICAL_PATHS.has(info.pathWithoutLang) &&
      EN_CANONICAL_PREFIXES.some(p => info.pathWithoutLang === p || info.pathWithoutLang.startsWith(p + '/'));

    if (isEnCanonical) {
      // English-only content: single-language /en page, must NOT carry hreflang.
      if (info.lang !== 'en') {
        errors.push({ file: rel, message: `English-only route should not be prerendered for "${info.lang}"` });
      }
      if (hreflangs.length > 0) {
        errors.push({
          file: rel,
          message: `English-only route must not declare hreflang (found ${hreflangs.length})`,
        });
      }
    } else {
      // Fully translated route: require self-referential hreflang for all langs + x-default.
      const codes = new Set(hreflangs.map(h => h.hreflang));
      for (const lang of LANGUAGES) {
        if (!codes.has(lang)) {
          errors.push({ file: rel, message: `Missing hreflang for "${lang}"` });
        }
      }
      if (!codes.has('x-default')) {
        errors.push({ file: rel, message: 'Missing hreflang="x-default"' });
      }

      for (const { hreflang, href } of hreflangs) {
        const targetLang = hreflang === 'x-default' ? 'en' : hreflang;
        const expectedHref = `${BASE_URL}/${targetLang}${info.pathWithoutLang}`;
        if (href !== expectedHref) {
          errors.push({
            file: rel,
            message: `hreflang="${hreflang}" mismatch — expected "${expectedHref}", got "${href}"`,
          });
        }
      }

      // Canonical must appear in the hreflang set.
      if (canonicals.length === 1) {
        const hrefs = new Set(hreflangs.map(h => h.href));
        if (!hrefs.has(canonicals[0])) {
          warnings.push({
            file: rel,
            message: `Canonical "${canonicals[0]}" not present in hreflang alternates`,
          });
        }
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
