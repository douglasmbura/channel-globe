import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getGenreBySlug } from "@/data/genres";
import { catalogGenreChannels, snapshotPlaylistFor, type CatalogChannel } from "@/lib/channel-index";
import type { Channel } from "@/lib/m3u";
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
