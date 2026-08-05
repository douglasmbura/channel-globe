// Serves /sitemap-index.xml — the canonical sitemap index referenced by robots.txt.
import { createServerFileRoute } from "@tanstack/react-start/server";
import { generateSitemapIndex, xmlResponse } from "@/lib/sitemaps";

export const ServerRoute = createServerFileRoute("/sitemap-index.xml").methods((api) => ({
  GET: api.handler(async () => xmlResponse(generateSitemapIndex())),
}));
