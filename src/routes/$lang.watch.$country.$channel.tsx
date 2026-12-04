import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { channelHead } from "@/lib/seo-head";
import WatchChannel from "@/pages/WatchChannel";
import { getCountryBySlug } from "@/utils/countrySlug";
import { findChannel, type Channel } from "@/lib/m3u";
import { getChannelsForCountry } from "@/lib/playlists";
import { GENRES, matchesGenre } from "@/data/genres";
import { getGenreChannels } from "@/lib/catalog.functions";
import type { CatalogChannel } from "@/lib/channel-index";

/**
 * The loader fetches the (edge-cached) country playlist during SSR so the channel's
 * details, title, description and JSON-LD are in the first HTML response. Only the
 * current channel plus a small set of related/sibling channels is returned.
 * Old slugs (with "-1080p", "-geo-blocked" etc.) 301 to the clean URL.
 */
export const Route = createFileRoute("/$lang/watch/$country/$channel")({
  loader: async ({ params }): Promise<{ channels: Channel[]; crossCountry: CatalogChannel[] }> => {
    const country = getCountryBySlug(params.country);
    if (!country) throw notFound();
    // A playlist outage throws, which renders the error page with a 5xx so
    // crawlers retry later instead of indexing an empty page.
    const all = await getChannelsForCountry(country);
    const found = findChannel(all, params.channel);
    if (!found) throw notFound();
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
    const crossCountry = genre
      ? await getGenreChannels({ data: { genre: genre.slug, limit: 3, excludeCountry: country.name } }).catch(() => [])
      : [];
    return { channels: [current, ...picked], crossCountry };
  },
  staleTime: 5 * 60_000,
  head: ({ params, loaderData }) => channelHead(params.lang, params.country, params.channel, loaderData),
  component: WatchChannel,
});
