import { defineConfig, Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import fs from "fs";
import { componentTagger } from "lovable-tagger";
import { generateSitemapIndex, generatePagesSitemap, generateWatchSitemaps, generateChannelsSitemaps, generateBlogSitemaps, generateGenresSitemaps, generateCountryGenresSitemaps } from "./scripts/generate-sitemaps";
import { prerender } from "./scripts/prerender";
import { runSeoCheck } from "./scripts/seo-check";
import { verifyKeyRoutes } from "./scripts/verify-key-routes";
import { mcpPlugin } from "@lovable.dev/mcp-js/stacks/supabase/vite";

function sitemapPlugin(): Plugin {
  return {
    name: 'generate-sitemaps',
    closeBundle() {
      const outDir = path.resolve(__dirname, 'dist');
      if (!fs.existsSync(outDir)) return;

      const children: string[] = [];
      const write = (filename: string, content: string) => {
        fs.writeFileSync(path.join(outDir, filename), content);
        children.push(filename);
      };

      // Pages stays a single per-language sitemap
      write('sitemap-pages.xml', generatePagesSitemap());

      // Each content type emits canonical (/en) + per-language alternate sitemaps
      for (const sm of [
        ...generateWatchSitemaps(),
        ...generateGenresSitemaps(),
        ...generateCountryGenresSitemaps(),
        ...generateBlogSitemaps(),
        ...generateChannelsSitemaps(),
      ]) {
        write(sm.filename, sm.content);
      }

      // Sitemap index references every child file actually written
      const indexXml = generateSitemapIndex(children);
      fs.writeFileSync(path.join(outDir, 'sitemap-index.xml'), indexXml);
      // Also expose at /sitemap.xml — crawlers (and our own robots.txt) look there first.
      fs.writeFileSync(path.join(outDir, 'sitemap.xml'), indexXml);

      // Clean up stale per-type monolithic files from earlier builds (keep sitemap.xml alias above).
      for (const stale of ['sitemap-watch.xml', 'sitemap-blog.xml', 'sitemap-genres.xml']) {
        const p = path.join(outDir, stale);
        if (fs.existsSync(p)) fs.unlinkSync(p);
      }
      // Remove old sitemap-channels-N.xml files (replaced by sitemap-channels-en[-N].xml etc.)
      for (const f of fs.readdirSync(outDir)) {
        if (/^sitemap-channels-\d+\.xml$/.test(f)) fs.unlinkSync(path.join(outDir, f));
      }

      console.log(`✅ Sitemaps generated: ${children.length} child files + sitemap-index.xml`);

      // Verify robots.txt is present in build output and references sitemap-index.xml
      const robotsPath = path.join(outDir, 'robots.txt');
      if (!fs.existsSync(robotsPath)) {
        throw new Error('robots.txt missing from build output (expected public/robots.txt → dist/robots.txt).');
      }
      const robotsContent = fs.readFileSync(robotsPath, 'utf-8');
      if (!/^\s*Sitemap:\s*https?:\/\/\S+\/sitemap-index\.xml\s*$/mi.test(robotsContent)) {
        throw new Error('robots.txt is missing a `Sitemap: <url>/sitemap-index.xml` directive.');
      }
      console.log('✅ robots.txt present and references sitemap-index.xml');



      // Pre-render static HTML files with baked-in meta tags
      const prerenderCount = prerender(outDir);
      console.log(`✅ Pre-rendered ${prerenderCount} static HTML pages`);

      // Verify canonical + hreflang on every prerendered page
      const seo = runSeoCheck(outDir);
      console.log(`🔎 SEO check: scanned ${seo.checked} pages, ${seo.errors.length} error(s), ${seo.warnings.length} warning(s)`);
      for (const w of seo.warnings.slice(0, 20)) console.warn(`⚠️  ${w.file} — ${w.message}`);
      for (const e of seo.errors.slice(0, 50)) console.error(`❌ ${e.file} — ${e.message}`);
      if (seo.errors.length > 0) {
        throw new Error(`SEO check failed with ${seo.errors.length} error(s) — see logs above.`);
      }

      // Key-route assertion: canonical + og:url on representative routes
      const keyRoutes = verifyKeyRoutes(outDir);
      const passed = keyRoutes.results.filter(r => r.ok).length;
      console.log(`🔎 Key-route check: ${passed}/${keyRoutes.results.length} routes OK`);
      for (const r of keyRoutes.results) {
        if (!r.ok) {
          console.error(`❌ /${r.route} — ${r.description}`);
          for (const e of r.errors) console.error(`     • ${e}`);
        }
      }
      if (keyRoutes.hasFailure) {
        throw new Error('Key-route SEO verification failed — canonical/og:url mismatch on one or more critical routes.');
      }
    }
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [react(), mode === "development" && componentTagger(), mcpPlugin(), sitemapPlugin()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
