// Serves /sitemap.xml — same sitemap index as /sitemap-index.xml.
import { createFileRoute } from "@tanstack/react-router";
import { generateSitemapIndex, xmlResponse } from "@/lib/sitemaps";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => xmlResponse(generateSitemapIndex()),
    },
  },
});
