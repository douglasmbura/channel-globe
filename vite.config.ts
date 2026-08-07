// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
//
// Sitemaps: the old build-time sitemap/prerender pipeline is retired. Sitemaps are
// now served dynamically by server routes (src/routes/sitemap*.xml.ts) and SSR
// serves real HTML per route.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
// MCP: the agent-integration endpoint is served by the app itself (TanStack server
// routes emitted from src/lib/mcp/index.ts), not by a Supabase edge function.
import { mcpPlugin } from "@lovable.dev/mcp-js/stacks/tanstack/vite";

export default defineConfig({
  plugins: [mcpPlugin()],
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    server: { entry: "server" },
  },
});
