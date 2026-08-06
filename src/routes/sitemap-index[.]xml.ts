// Serves /sitemap-index.xml — the canonical sitemap index referenced by robots.txt.
import { createFileRoute } from "@tanstack/react-router";
import { generateSitemapIndex, xmlResponse } from "@/lib/sitemaps";

export const Route = createFileRoute("/sitemap-index.xml")({
  server: {
    handlers: {
      GET: async () => xmlResponse(generateSitemapIndex()),
    },
  },
});
