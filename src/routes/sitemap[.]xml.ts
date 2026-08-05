// Serves /sitemap.xml — same sitemap index as /sitemap-index.xml.
import { createServerFileRoute } from "@tanstack/react-start/server";
import { generateSitemapIndex, xmlResponse } from "@/lib/sitemaps";

export const ServerRoute = createServerFileRoute("/sitemap.xml").methods((api) => ({
  GET: api.handler(async () => xmlResponse(generateSitemapIndex())),
}));
