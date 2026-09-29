import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { toSlug } from "../../../utils/countrySlug";
import { toChannelSlug } from "../../../utils/channelSlug";
import manifest from "../../../../scripts/channel-manifest.json";

type Manifest = { countries: Record<string, string[]> };
const m = manifest as Manifest;

export default defineTool({
  name: "search_channels",
  title: "Search channels by name",
  description:
    "Search CartoTV's cached channel manifest across all countries by channel-name substring. Returns matches with the country, channel name, and canonical watch URL on cartotv.com.",
  inputSchema: {
    query: z.string().trim().min(2).describe("Substring to match against channel names (min 2 chars)."),
    limit: z.number().int().min(1).max(200).optional().default(50),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: ({ query, limit }) => {
    const q = query.toLowerCase();
    const results: Array<{
      country: string;
      country_slug: string;
      channel: string;
      channel_slug: string;
      watchUrl: string;
    }> = [];
    const cap = limit ?? 50;
    outer: for (const [country, list] of Object.entries(m.countries)) {
      const cSlug = toSlug(country);
      for (const name of list) {
        if (name.toLowerCase().includes(q)) {
          results.push({
            country,
            country_slug: cSlug,
            channel: name,
            channel_slug: toChannelSlug(name),
            watchUrl: `https://www.cartotv.com/en/watch/${cSlug}/${toChannelSlug(name)}`,
          });
          if (results.length >= cap) break outer;
        }
      }
    }
    return {
      content: [{ type: "text", text: `${results.length} match(es) for "${query}"` }],
      structuredContent: { query, count: results.length, results },
    };
  },
});
