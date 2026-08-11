import { createFileRoute } from "@tanstack/react-router";
import { generateSitemapByName, xmlResponse } from "@/lib/sitemaps";

export const Route = createFileRoute("/sitemaps/$name.xml")({
  server: {
    handlers: {
      GET: async ({ params }: { params: { name: string } }) => {
        try {
          const xml = generateSitemapByName(params.name);
          if (!xml) return new Response(`Not found: ${params.name}`, { status: 404 });
          return xmlResponse(xml);
        } catch (e) {
          return new Response(`ERR ${params.name}: ${(e as Error).message}\n${(e as Error).stack}`, { status: 500 });
        }
      },
    },
  },
});
