import { defineConfig, Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import fs from "fs";
import { componentTagger } from "lovable-tagger";
import { generateSitemapIndex, generatePagesSitemap, generateWatchSitemap, generateChannelSitemaps, generateBlogSitemap, generateGenresSitemap } from "./scripts/generate-sitemaps";
import { prerender } from "./scripts/prerender";
import { runSeoCheck } from "./scripts/seo-check";

function sitemapPlugin(): Plugin {
  return {
    name: 'generate-sitemaps',
    closeBundle() {
      const outDir = path.resolve(__dirname, 'dist');
      if (!fs.existsSync(outDir)) return;
      fs.writeFileSync(path.join(outDir, 'sitemap-index.xml'), generateSitemapIndex());
      fs.writeFileSync(path.join(outDir, 'sitemap-pages.xml'), generatePagesSitemap());
      fs.writeFileSync(path.join(outDir, 'sitemap-watch.xml'), generateWatchSitemap());
      fs.writeFileSync(path.join(outDir, 'sitemap-blog.xml'), generateBlogSitemap());
      fs.writeFileSync(path.join(outDir, 'sitemap-genres.xml'), generateGenresSitemap());
      
      // Generate channel sitemaps from manifest (if available)
      const channelSitemaps = generateChannelSitemaps();
      for (const sm of channelSitemaps) {
        fs.writeFileSync(path.join(outDir, sm.filename), sm.content);
      }
      
      // Remove old monolithic sitemap
      const oldSitemap = path.join(outDir, 'sitemap.xml');
      if (fs.existsSync(oldSitemap)) fs.unlinkSync(oldSitemap);
      console.log(`✅ Sitemaps generated: sitemap-index.xml, sitemap-pages.xml, sitemap-watch.xml, ${channelSitemaps.length} channel sitemaps`);

      // Pre-render static HTML files with baked-in meta tags
      const prerenderCount = prerender(outDir);
      console.log(`✅ Pre-rendered ${prerenderCount} static HTML pages`);
    }
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [react(), mode === "development" && componentTagger(), sitemapPlugin()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
