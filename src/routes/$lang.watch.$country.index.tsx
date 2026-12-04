import { createFileRoute, notFound } from "@tanstack/react-router";
import { countryHead } from "@/lib/seo-head";
import WatchCountry from "@/pages/WatchCountry";
import { getCountryBySlug } from "@/utils/countrySlug";
import { getChannelsForCountry } from "@/lib/playlists";
import { getSnapshotChannels } from "@/lib/catalog.functions";
import { isIndexableChannel, type Channel } from "@/lib/m3u";

export interface CountryLoaderData {
  channels: Channel[];
  /** True when neither the live playlist nor the snapshot had channels to show. */
  failed: boolean;
  /**
   * True when the list comes from the server-side snapshot because the live playlist
   * could not be loaded. Channels then have no stream URL: link to channel pages only.
   */
  fromSnapshot: boolean;
}

/** Channels are loaded on the server so the full, linked list is in the first HTML. */
export const Route = createFileRoute("/$lang/watch/$country/")({
  loader: async ({ params }): Promise<CountryLoaderData> => {
    const country = getCountryBySlug(params.country);
    if (!country) throw notFound();
    try {
      const channels = (await getChannelsForCountry(country)).map((c) => ({ ...c, legacySlugs: [] }));
      return { channels, failed: false, fromSnapshot: false };
    } catch {
      // Playlist outage: serve the same list from the snapshot so the page is never
      // an empty, indexable "Unable to load channels" page.
      const channels = await getSnapshotChannels({ data: { country: params.country } }).catch(() => []);
      return channels.length > 0
        ? { channels, failed: false, fromSnapshot: true }
        : { channels: [], failed: true, fromSnapshot: false };
    }
  },
  staleTime: 5 * 60_000,
  head: ({ params, loaderData }) =>
    countryHead(
      params.lang,
      params.country,
      // A failed page has no channels: 0 makes it noindex.
      loaderData ? loaderData.channels.filter(isIndexableChannel).length : undefined,
    ),
  component: WatchCountry,
});
