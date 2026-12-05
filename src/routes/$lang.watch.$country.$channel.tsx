import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { channelHead } from "@/lib/seo-head";
import WatchChannel from "@/pages/WatchChannel";
import { getCountryBySlug } from "@/utils/countrySlug";
import { findChannel, type Channel } from "@/lib/m3u";
import { getChannelsForCountry } from "@/lib/playlists";
import { GENRES, matchesGenre } from "@/data/genres";
import { getChannelFacts, getGenreChannels, getSnapshotChannels, type ChannelFactsResult } from "@/lib/catalog.functions";
import { STATUS_OVERRIDE_HEADER } from "@/lib/site";
import type { CatalogChannel } from "@/lib/channel-index";

/**
 * The loader fetches the (edge-cached) country playlist during SSR so the channel's
 * details, title, description and JSON-LD are in the first HTML response. Only the
 * current channel plus a small set of related/sibling channels is returned.
 * Old slugs (with "-1080p", "-geo-blocked" etc.) 301 to the clean URL.
 *
 * When the playlist cannot be fetched, title, description and links come from the
 * server-side snapshot and the page is served as 503 + Retry-After (no stream URL),
 * so crawlers retry later instead of indexing or dropping the page.
 */
export interface ChannelLoaderData {
  channels: Channel[];
  crossCountry: CatalogChannel[];
  /** The live playlist could not be loaded: channels come from the snapshot, without stream URLs. */
  unavailable: boolean;
  /** iptv-org/Wikidata facts, same-language channels and stream status for the current channel. */
  details: ChannelFactsResult | null;
}

export const Route = createFileRoute("/$lang/watch/$country/$channel")({
  loader: async ({ params }): Promise<ChannelLoaderData> => {
    const country = getCountryBySlug(params.country);
    if (!country) throw notFound();
    let all: Channel[];
    let unavailable = false;
    try {
      all = await getChannelsForCountry(country);
    } catch {
      all = await getSnapshotChannels({ data: { country: params.country } }).catch(() => []);
      unavailable = true;
    }
    const found = findChannel(all, params.channel);
    if (!found) {
      // During an outage a missing slug may be an old or new name the snapshot does not
      // know: answer 503 (retry later), never a 404 that could drop a real page.
      if (unavailable) return { channels: [], crossCountry: [], unavailable, details: null };
      throw notFound();
    }
    const current = found.channel;
    if (found.legacy) {
      throw redirect({
        href: `/${params.lang}/watch/${params.country}/${current.slug}`,
        statusCode: 301,
      });
    }
    const others = all.filter((ch) => ch.slug !== current.slug);
    const related = others.filter((ch) => ch.category === current.category).slice(0, 12);
    const picked = new Set(related);
    for (const ch of others.slice(0, 5)) picked.add(ch);
    // Same-genre channels from other countries, from the server-side catalog.
    const genre = GENRES.find((g) => matchesGenre(current.category, g));
    const [crossCountry, details] = await Promise.all([
      genre
        ? getGenreChannels({ data: { genre: genre.slug, limit: 3, excludeCountry: country.name } }).catch(() => [])
        : Promise.resolve([]),
      getChannelFacts({ data: { tvgId: current.tvgId, slug: current.slug, countryName: country.name, category: current.category } }).catch(
        () => null,
      ),
    ]);
    return { channels: [current, ...picked], crossCountry, unavailable, details };
  },
  staleTime: 5 * 60_000,
  // Applied by src/server.ts: the router itself only answers 200, 404 or 500.
  headers: ({ loaderData }) =>
    loaderData?.unavailable
      ? { [STATUS_OVERRIDE_HEADER]: "503", "Retry-After": "3600", "Cache-Control": "no-store" }
      : undefined,
  head: ({ params, loaderData }) => channelHead(params.lang, params.country, params.channel, loaderData),
  component: WatchChannel,
});
