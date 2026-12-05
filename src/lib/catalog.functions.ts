import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getGenreBySlug } from "@/data/genres";
import { catalogGenreChannels, snapshotPlaylistFor, type CatalogChannel } from "@/lib/channel-index";
import type { Channel } from "@/lib/m3u";
import { channelFactsFor, sameLanguageChannels } from "@/lib/channel-details";
import { hasChannelFacts, type ChannelFacts, type StreamStatus } from "@/lib/channel-facts";
import { getCountryBySlug } from "@/utils/countrySlug";

const genreSlug = z.enum(["news", "sports", "kids", "entertainment", "music", "movies"]);

/** Genre channels across countries, from the server-side catalog snapshot. */
export const getGenreChannels = createServerFn({ method: "GET" })
  .inputValidator((data) =>
    z
      .object({
        genre: genreSlug,
        limit: z.number().int().min(1).max(500).default(240),
        excludeCountry: z.string().max(80).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }): Promise<CatalogChannel[]> => {
    const genre = getGenreBySlug(data.genre);
    return genre ? catalogGenreChannels(genre, data.limit, data.excludeCountry) : [];
  });

/**
 * A country's channels from the server-side snapshot, for when the live iptv-org
 * playlist cannot be fetched. No stream URLs (`url` is ""). Empty for unknown countries.
 */
export const getSnapshotChannels = createServerFn({ method: "GET" })
  .inputValidator((data) => z.object({ country: z.string().min(1).max(80) }).parse(data))
  .handler(async ({ data }): Promise<Channel[]> => {
    const country = getCountryBySlug(data.country);
    return country ? snapshotPlaylistFor(country) : [];
  });

export interface ChannelFactsResult {
  facts: ChannelFacts | null;
  /** Facts beyond name, country and category: the page may be indexed. */
  hasFacts: boolean;
  /** Up to 6 indexable channels in the same language. */
  sameLanguage: CatalogChannel[];
  /** Last stream check, once the stream status checker exists; null until then. */
  status: StreamStatus | null;
}

/** iptv-org + Wikidata facts for one channel, and related channels in its language. */
export const getChannelFacts = createServerFn({ method: "GET" })
  .inputValidator((data) =>
    z
      .object({
        tvgId: z.string().max(120).optional(),
        slug: z.string().min(1).max(160),
        countryName: z.string().min(1).max(80),
        category: z.string().max(120).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }): Promise<ChannelFactsResult> => {
    const facts = channelFactsFor(data.tvgId);
    return {
      facts,
      hasFacts: hasChannelFacts(facts),
      sameLanguage: sameLanguageChannels(facts, { slug: data.slug, countryName: data.countryName, category: data.category }, 6),
      // No stream status source yet: the page renders the "last checked" line only when this is set.
      status: null,
    };
  });
