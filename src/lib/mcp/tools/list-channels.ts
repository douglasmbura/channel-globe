import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { countries, Channel } from "../../../data/countries";
import { toSlug } from "../../../utils/countrySlug";
import { toChannelSlug } from "../../../utils/channelSlug";
import { GENRES, matchesGenre } from "../../../data/genres";

// Minimal M3U parser — mirrors the app's own logic, kept inline so the tool is self-contained.
function parseM3U(text: string): Channel[] {
  const lines = text.split(/\r?\n/);
  const out: Channel[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.startsWith("#EXTINF")) continue;
    // Skip garbled/embedded lines that mistakenly contain multiple EXTINF fragments.
    if (line.includes("User-Agent") || (line.match(/group-title=/g) ?? []).length > 1) continue;
    const nameMatch = line.match(/,(.+)$/);
    const logoMatch = line.match(/tvg-logo="([^"]*)"/);
    const groupMatch = line.match(/group-title="([^"]*)"/);
    let url = "";
    for (let j = i + 1; j < lines.length; j++) {
      const next = lines[j].trim();
      if (!next || next.startsWith("#")) continue;
      url = next;
      break;
    }
    if (!nameMatch || !url) continue;
    if (!/^https?:\/\//i.test(url)) continue;
    out.push({
      name: nameMatch[1].trim(),
      url,
      logo: logoMatch?.[1],
      category: groupMatch?.[1],
      liveViews: 0,
    });
  }
  return out;
}

export default defineTool({
  name: "list_channels",
  title: "List channels for a country",
  description:
    "Fetch the live IPTV channel list for a country from CartoTV's upstream (iptv-org). Returns each channel's name, slug, stream URL, logo, and category. Optional `genre` filter (news, sports, kids, entertainment, music, movies).",
  inputSchema: {
    country_slug: z
      .string()
      .describe("Country slug from `list_countries` (e.g. \"united-states\", \"japan\")."),
    genre: z
      .enum(["news", "sports", "kids", "entertainment", "music", "movies"])
      .optional()
      .describe("Optional genre filter."),
    limit: z.number().int().min(1).max(500).optional().default(100),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
  handler: async ({ country_slug, genre, limit }) => {
    const country = countries.find((c) => toSlug(c.name) === country_slug.toLowerCase());
    if (!country) {
      return {
        content: [{ type: "text", text: `Unknown country slug: ${country_slug}` }],
        isError: true,
      };
    }
    let channels: Channel[];
    try {
      const res = await fetch(country.url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      channels = parseM3U(await res.text());
    } catch (e) {
      return {
        content: [{ type: "text", text: `Failed to fetch playlist: ${(e as Error).message}` }],
        isError: true,
      };
    }
    if (genre) {
      const g = GENRES.find((x) => x.slug === genre)!;
      channels = channels.filter((c) => matchesGenre(c.category, g));
    }
    const trimmed = channels.slice(0, limit ?? 100).map((c) => ({
      name: c.name,
      slug: toChannelSlug(c.name),
      url: c.url,
      logo: c.logo,
      category: c.category,
      watchUrl: `https://www.cartotv.com/en/watch/${country_slug}/${toChannelSlug(c.name)}`,
    }));
    return {
      content: [
        {
          type: "text",
          text: `${trimmed.length} of ${channels.length} channels in ${country.name}${genre ? ` (genre=${genre})` : ""}`,
        },
      ],
      structuredContent: {
        country: country.name,
        country_slug,
        total: channels.length,
        returned: trimmed.length,
        channels: trimmed,
      },
    };
  },
});
