// Serves every child sitemap on demand, e.g. /sitemap-pages.xml,
// /sitemap-watch-en.xml, /sitemap-channels-fr.xml. Generated in memory —
// nothing is written to disk (the channel sitemaps alone are ~12 MB each).
import { createServerFileRoute } from "@tanstack/react-start/server";
import { generateSitemapByName, xmlResponse } from "@/lib/sitemaps";

export const ServerRoute = createServerFileRoute("/sitemap-{$name}.xml").methods((api) => ({
  GET: api.handler(async ({ params }) => {
    const xml = generateSitemapByName((params as { name: string }).name);
    if (!xml) return new Response("Not found", { status: 404 });
    return xmlResponse(xml);
  }),
}));
