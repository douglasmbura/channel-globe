/**
 * Verify prerendered HTML for key routes exposes the expected
 * <link rel="canonical"> and <meta property="og:url">.
 *
 * Runs against a built `dist/` directory. Exits non-zero on any mismatch
 * so build pipelines fail loud if a route regresses.
 *
 * Usage:
 *   bun scripts/verify-key-routes.ts [distDir]
 */

import fs from 'fs';
import path from 'path';

const BASE_URL = 'https://cartotv.com';

interface KeyRoute {
  /** Path relative to dist/, without trailing index.html */
  route: string;
  /** Expected canonical + og:url. Channel/blog routes canonicalize to /en. */
  expectedUrl: string;
  description: string;
}

// The routes we care most about for SEO — one representative per template.
const KEY_ROUTES: KeyRoute[] = [
  { route: 'en',                                    expectedUrl: `${BASE_URL}/en`,                                    description: 'Homepage (en)' },
  { route: 'es',                                    expectedUrl: `${BASE_URL}/es`,                                    description: 'Homepage (es) — self-canonical' },
  { route: 'ar',                                    expectedUrl: `${BASE_URL}/ar`,                                    description: 'Homepage (ar) — self-canonical, RTL' },
  { route: 'en/watch',                              expectedUrl: `${BASE_URL}/en/watch`,                              description: 'Watch index (en)' },
  { route: 'fr/watch',                              expectedUrl: `${BASE_URL}/fr/watch`,                              description: 'Watch index (fr) — self-canonical' },
  { route: 'en/watch/france',                       expectedUrl: `${BASE_URL}/en/watch/france`,                       description: 'Country page (en/france)' },
  { route: 'es/watch/france',                       expectedUrl: `${BASE_URL}/es/watch/france`,                       description: 'Country page (es/france) — self-canonical' },
  { route: 'en/watch/united-states',                expectedUrl: `${BASE_URL}/en/watch/united-states`,                description: 'Country page (en/united-states)' },
  { route: 'en/watch/genre/news',                   expectedUrl: `${BASE_URL}/en/watch/genre/news`,                   description: 'Genre hub (en/news)' },
  { route: 'en/watch/united-states/genre/news',     expectedUrl: `${BASE_URL}/en/watch/united-states/genre/news`,     description: 'Country+genre matrix page' },
  { route: 'en/blog',                               expectedUrl: `${BASE_URL}/en/blog`,                               description: 'Blog index (en → /en canonical)' },
  { route: 'es/blog',                               expectedUrl: `${BASE_URL}/en/blog`,                               description: 'Blog index (es → /en canonical, shared content)' },
  { route: 'en/who-we-are',                         expectedUrl: `${BASE_URL}/en/who-we-are`,                         description: 'Who we are (en)' },
  { route: 'de/who-we-are',                         expectedUrl: `${BASE_URL}/de/who-we-are`,                         description: 'Who we are (de) — self-canonical' },
  { route: 'en/terms',                              expectedUrl: `${BASE_URL}/en/terms`,                              description: 'Terms (en)' },
  { route: 'en/privacy',                            expectedUrl: `${BASE_URL}/en/privacy`,                            description: 'Privacy (en)' },
];

interface RouteResult {
  route: string;
  expectedUrl: string;
  description: string;
  ok: boolean;
  errors: string[];
  canonical?: string;
  ogUrl?: string;
}

function extractOne(html: string, re: RegExp): string | undefined {
  const m = re.exec(html);
  return m ? m[1] : undefined;
}

function extractCanonical(html: string): string | undefined {
  return extractOne(html, /<link[^>]+rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)
    ?? extractOne(html, /<link[^>]+href=["']([^"']+)["'][^>]*rel=["']canonical["']/i);
}

function extractOgUrl(html: string): string | undefined {
  return extractOne(html, /<meta[^>]+property=["']og:url["'][^>]*content=["']([^"']+)["']/i)
    ?? extractOne(html, /<meta[^>]+content=["']([^"']+)["'][^>]*property=["']og:url["']/i);
}

function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

function countCanonicals(html: string): number {
  return (stripComments(html).match(/<link[^>]+rel=["']canonical["'][^>]*href=|<link[^>]+href=[^>]*rel=["']canonical["']/gi) || []).length;
}

export function verifyKeyRoutes(distDir: string): { results: RouteResult[]; hasFailure: boolean } {
  const results: RouteResult[] = [];

  for (const kr of KEY_ROUTES) {
    const file = path.join(distDir, kr.route, 'index.html');
    const errors: string[] = [];
    let canonical: string | undefined;
    let ogUrl: string | undefined;

    if (!fs.existsSync(file)) {
      errors.push(`Prerendered file not found: ${path.relative(distDir, file)}`);
    } else {
      const html = fs.readFileSync(file, 'utf-8');
      canonical = extractCanonical(html);
      ogUrl = extractOgUrl(html);

      const nCanon = countCanonicals(html);
      if (nCanon === 0) errors.push('Missing <link rel="canonical">');
      else if (nCanon > 1) errors.push(`Multiple canonical tags (${nCanon})`);
      else if (canonical !== kr.expectedUrl) {
        errors.push(`Canonical mismatch — expected "${kr.expectedUrl}", got "${canonical}"`);
      }

      if (!ogUrl) errors.push('Missing <meta property="og:url">');
      else if (ogUrl !== kr.expectedUrl) {
        errors.push(`og:url mismatch — expected "${kr.expectedUrl}", got "${ogUrl}"`);
      }

      if (canonical && ogUrl && canonical !== ogUrl) {
        errors.push(`canonical ≠ og:url — canonical="${canonical}", og:url="${ogUrl}"`);
      }
    }

    results.push({
      route: kr.route,
      expectedUrl: kr.expectedUrl,
      description: kr.description,
      ok: errors.length === 0,
      errors,
      canonical,
      ogUrl,
    });
  }

  return { results, hasFailure: results.some(r => !r.ok) };
}

// CLI mode
if (import.meta.url === `file://${process.argv[1]}`) {
  const dist = path.resolve(process.argv[2] || 'dist');
  if (!fs.existsSync(dist)) {
    console.error(`❌ dist directory not found: ${dist}`);
    process.exit(1);
  }
  const { results, hasFailure } = verifyKeyRoutes(dist);
  console.log(`🔎 Key-route SEO verification: ${results.length} routes`);
  for (const r of results) {
    if (r.ok) {
      console.log(`  ✅ /${r.route} — ${r.description}`);
    } else {
      console.error(`  ❌ /${r.route} — ${r.description}`);
      for (const e of r.errors) console.error(`       • ${e}`);
    }
  }
  const passed = results.filter(r => r.ok).length;
  console.log(`\n${passed}/${results.length} key routes passed.`);
  if (hasFailure) {
    console.error('❌ Key-route verification failed.');
    process.exit(1);
  }
  console.log('✅ All key routes have correct canonical + og:url.');
}
