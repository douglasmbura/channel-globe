import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import manifest from "../../scripts/channel-manifest.json";
import { countries } from "../data/countries";
import { GENRES } from "../data/genres";
import { toChannelSlug } from "../utils/channelSlug";
import { toSlug } from "../utils/countrySlug";

type Manifest = { countries: Record<string, string[]> };
const CHANNEL_INDEX = manifest as Manifest;

export interface CountryHit {
  name: string;
  slug: string;
  flag: string;
}

export interface ChannelHit {
  /** Slug-safe original name (used for the watch URL). */
  name: string;
  /** Display name with stream-quality tags stripped. */
  displayName: string;
  country: string;
  countrySlug: string;
  countryFlag: string;
}

export interface SearchResults {
  countries: CountryHit[];
  channels: ChannelHit[];
}

/** Country records the app actually has watch pages for. */
const COUNTRY_BY_NAME = new Map(countries.map((c) => [c.name, c]));

/** Strip stream-quality/availability tags for display; slugs keep the raw name. */
const cleanChannelName = (raw: string): string =>
  raw
    .replace(/\s*\(\d{3,4}p\)/gi, "")
    .replace(/\s*\[(?:Not 24\/7|Geo-blocked)\]/gi, "")
    .trim();

/** Ranked match score: exact=0, prefix=1, word-start=2, substring=3, null=no match. */
const scoreMatch = (haystack: string, needle: string): number | null => {
  const idx = haystack.indexOf(needle);
  if (idx === -1) return null;
  if (idx === 0) return haystack.length === needle.length ? 0 : 1;
  const boundary = /[\s\-–—:|,([{"']/[({"'/.test("") || /[\s\-–—:|,([{'"]/.test(haystack[idx - 1]);
  return boundary ? 2 : 3;
};

export const searchCatalog = createServerFn({ method: "GET" })
  .inputValidator((data) =>
    z
      .object({
        query: z.string().trim().min(1).max(80),
        genre: z.enum(["news", "sports", "kids", "entertainment", "music", "movies"]).optional(),
        scope: z.enum(["all", "channels", "countries"]).optional(),
      })
      .parse(data)
  )
  .handler(async ({ data }): Promise<SearchResults> => {
    const q = data.query.toLowerCase();
    const scope = data.scope ?? "all";
    const genre = data.genre ? GENRES.find((g) => g.slug === data.genre) : undefined;

    const countryHits: Array<{ hit: CountryHit; score: number }> = [];
    const channelHits: Array<{ hit: ChannelHit; score: number }> = [];

    if (scope !== "channels") {
      for (const c of countries) {
        const score = scoreMatch(c.name.toLowerCase(), q);
        if (score !== null) {
          countryHits.push({ hit: { name: c.name, slug: toSlug(c.name), flag: c.flag }, score });
        }
      }
      countryHits.sort((a, b) => a.score - b.score || a.hit.name.length - b.hit.name.length);
    }

    if (scope !== "countries") {
      for (const [countryName, names] of Object.entries(CHANNEL_INDEX.countries)) {
        const country = COUNTRY_BY_NAME.get(countryName);
        if (!country) continue; // no watch pages for this country
        const countrySlug = toSlug(countryName);
        for (const rawName of names) {
          const displayName = cleanChannelName(rawName);
          if (genre && !genre.keywords.some((k) => displayName.toLowerCase().includes(k))) continue;
          const score = scoreMatch(displayName.toLowerCase(), q);
          if (score === null) continue;
          channelHits.push({
            hit: {
              name: rawName,
              displayName,
              country: countryName,
              countrySlug,
              countryFlag: country.flag,
            },
            score,
          });
        }
      }
      channelHits.sort(
        (a, b) =>
          a.score - b.score ||
          a.hit.displayName.length - b.hit.displayName.length ||
          a.hit.displayName.localeCompare(b.hit.displayName)
      );
    }

    const countryLimit = scope === "countries" ? 12 : 8;
    const channelLimit = scope === "channels" ? 15 : 8;

    return {
      countries: countryHits.slice(0, countryLimit).map((x) => x.hit),
      channels: channelHits.slice(0, channelLimit).map((x) => x.hit),
    };
  });
