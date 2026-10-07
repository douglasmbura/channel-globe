// Serves /sitemaps/channels-live.xml — channel pages, rebuilt from live playlists.
import { createFileRoute } from "@tanstack/react-router";
import { buildLiveChannelSitemap } from "@/lib/channel-sitemap.server";

export const Route = createFileRoute("/sitemaps/channels-live.xml")({
  server: {
    handlers: {
      GET: async () =>
        new Response(await buildLiveChannelSitemap(), {
          headers: {
            "content-type": "application/xml; charset=utf-8",
            "cache-control": "public, max-age=21600",
          },
        }),
    },
  },
});
