import { createFileRoute, notFound } from "@tanstack/react-router";
import { countryGenreHead } from "@/lib/seo-head";
import WatchCountryGenre from "@/pages/WatchCountryGenre";
import { getCountryBySlug } from "@/utils/countrySlug";
import { getGenreBySlug, matchesGenre } from "@/data/genres";
import { getChannelsForCountry } from "@/lib/playlists";
import { isIndexableChannel, type Channel } from "@/lib/m3u";

export const Route = createFileRoute("/$lang/watch/$country/genre/$genre")({
  loader: async ({ params }): Promise<{ channels: Channel[]; failed: boolean }> => {
    const country = getCountryBySlug(params.country);
    const genre = getGenreBySlug(params.genre);
    if (!country || !genre) throw notFound();
    try {
      const channels = (await getChannelsForCountry(country))
        .filter((c) => matchesGenre(c.category, genre))
        .map((c) => ({ ...c, legacySlugs: [] }));
      return { channels, failed: false };
    } catch {
      return { channels: [], failed: true };
    }
  },
  staleTime: 5 * 60_000,
  head: ({ params, loaderData }) =>
    countryGenreHead(
      params.lang,
      params.country,
      params.genre,
      loaderData && !loaderData.failed ? loaderData.channels.filter(isIndexableChannel).length : undefined,
    ),
  component: WatchCountryGenre,
});
