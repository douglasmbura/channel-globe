import { createFileRoute, notFound } from "@tanstack/react-router";
import { genreHead } from "@/lib/seo-head";
import WatchGenre from "@/pages/WatchGenre";
import { getGenreBySlug } from "@/data/genres";
import { getGenreChannels } from "@/lib/catalog.functions";
import type { CatalogChannel } from "@/lib/channel-index";

/** Genre channels come from the server-side catalog, so no client-side fetch of ~180 playlists. */
export const Route = createFileRoute("/$lang/watch/genre/$genre")({
  loader: async ({ params }): Promise<{ channels: CatalogChannel[] }> => {
    const genre = getGenreBySlug(params.genre);
    if (!genre) throw notFound();
    return { channels: await getGenreChannels({ data: { genre: genre.slug, limit: 240 } }) };
  },
  staleTime: 30 * 60_000,
  head: ({ params }) => genreHead(params.lang, params.genre),
  component: WatchGenre,
});
