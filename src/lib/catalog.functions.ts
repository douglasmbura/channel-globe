import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getGenreBySlug } from "@/data/genres";
import { catalogGenreChannels, type CatalogChannel } from "@/lib/channel-index";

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
