import { createFileRoute } from "@tanstack/react-router";
import { channelHead } from "@/lib/seo-head";
import WatchChannel from "@/pages/WatchChannel";
import { getCountryBySlug } from "@/utils/countrySlug";
import { findChannelBySlug } from "@/utils/channelSlug";
import { parseM3U, type Channel } from "@/data/countries";

/**
 * The loader fetches the country playlist during SSR so the channel's details,
 * title, description and JSON-LD are present in the first HTML response
 * (crawlers receive lean HTML without client scripts). Only the current channel
 * plus a small set of related/sibling channels is returned to keep the payload small.
 */
export const Route = createFileRoute("/$lang/watch/$country/$channel")({
  loader: async ({ params }): Promise<{ channels: Channel[] } | null> => {
    const country = getCountryBySlug(params.country);
    if (!country) return null;
    try {
      const res = await fetch(country.url);
      if (!res.ok) return null;
      const all = parseM3U(await res.text());
      const idx = findChannelBySlug(all, params.channel);
      if (idx < 0) return { channels: [] };
      const current = all[idx];
      const others = all.filter((ch) => ch.name !== current.name);
      const related = others.filter((ch) => ch.category === current.category).slice(0, 12);
      const picked = new Set(related);
      for (const ch of others.slice(0, 5)) picked.add(ch);
      return { channels: [current, ...picked] };
    } catch {
      return null;
    }
  },
  staleTime: 5 * 60_000,
  head: ({ params, loaderData }) => channelHead(params.lang, params.country, params.channel, loaderData),
  component: WatchChannel,
});
