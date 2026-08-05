// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import fs from "node:fs";
import path from "node:path";
import type { Plugin } from "vite";
import {
  generateSitemapIndex,
  generatePagesSitemap,
  generateWatchSitemaps,
  generateChannelsSitemaps,
  generateBlogSitemaps,
  generateGenresSitemaps,
  generateCountryGenresSitemaps,
} from "./scripts/generate-sitemaps";

// Sitemaps are written into public/ so they ship with the app's static assets
// in both dev and production builds. The old SPA prerender + prerender SEO-check
// pipeline is retired: SSR now serves real HTML with per-route meta directly.
function sitemapPlugin(): Plugin {
  return {
    name: "cartotv-sitemaps",
    buildStart() {
      const outDir = path.resolve("public");
      if (!fs.existsSync(outDir)) return;

      const children: string[] = [];
      const write = (filename: string, content: string) => {
        fs.writeFileSync(path.join(outDir, filename), content);
        children.push(filename);
      };

      write("sitemap-pages.xml", generatePagesSitemap());
      for (const sm of [
        ...generateWatchSitemaps(),
        ...generateGenresSitemaps(),
        ...generateCountryGenresSitemaps(),
        ...generateBlogSitemaps(),
        ...generateChannelsSitemaps(),
      ]) {
        write(sm.filename, sm.content);
      }

      const indexXml = generateSitemapIndex(children);
      fs.writeFileSync(path.join(outDir, "sitemap-index.xml"), indexXml);
      // Also expose at /sitemap.xml — crawlers (and robots.txt) look there first.
      fs.writeFileSync(path.join(outDir, "sitemap.xml"), indexXml);
    },
  };
}

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  vite: {
    plugins: [sitemapPlugin()],
  },
});
