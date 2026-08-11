// Serves every child sitemap on demand, e.g. /sitemaps/pages.xml,
// /sitemaps/watch-en.xml, /sitemaps/channels-fr.xml. Generated in memory —
// nothing is written to disk (the channel sitemaps alone are ~12 MB each).
// They live under /sitemaps/ so the "/$lang" route cannot shadow them.
import { createFileRoute } from "@tanstack/react-router";
import { generateSitemapByName, xmlResponse } from "@/lib/sitemaps";

export const Route = createFileRoute("/sitemaps/$name")({
  server: {
    handlers: {
      GET: async ({ params }: { params: { name: string } }) => {
        const name = params.name.replace(/\.xml$/, "");
        const xml = generateSitemapByName(name);
        if (!xml) return new Response("Not found", { status: 404 });
        return xmlResponse(xml);
      },
    },
  },
});
