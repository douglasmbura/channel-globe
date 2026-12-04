import { createFileRoute, notFound } from "@tanstack/react-router";
import { countryHead } from "@/lib/seo-head";
import WatchCountry from "@/pages/WatchCountry";
import { getCountryBySlug } from "@/utils/countrySlug";
import { getChannelsForCountry } from "@/lib/playlists";
import { isIndexableChannel, type Channel } from "@/lib/m3u";

export interface CountryLoaderData {
  channels: Channel[];
  /** True when the playlist could not be loaded (show an error, not "no channels"). */
  failed: boolean;
}

/** Channels are loaded on the server so the full, linked list is in the first HTML. */
export const Route = createFileRoute("/$lang/watch/$country/")({
  loader: async ({ params }): Promise<CountryLoaderData> => {
    const country = getCountryBySlug(params.country);
    if (!country) throw notFound();
    try {
      const channels = (await getChannelsForCountry(country)).map((c) => ({ ...c, legacySlugs: [] }));
      return { channels, failed: false };
    } catch {
      return { channels: [], failed: true };
    }
  },
  staleTime: 5 * 60_000,
  head: ({ params, loaderData }) =>
    countryHead(
      params.lang,
      params.country,
      loaderData && !loaderData.failed ? loaderData.channels.filter(isIndexableChannel).length : undefined,
    ),
  component: WatchCountry,
});
