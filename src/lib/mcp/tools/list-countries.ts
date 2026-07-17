import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { countries } from "../../../data/countries";
import { toSlug } from "../../../utils/countrySlug";

export default defineTool({
  name: "list_countries",
  title: "List countries",
  description:
    "List all countries available on CartoTV with their URL slug, flag image, and geographic coordinates. Use the returned `slug` with `list_channels` or `get_channel` to look up channels.",
  inputSchema: {
    search: z
      .string()
      .optional()
      .describe("Optional case-insensitive substring filter on country name."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: ({ search }) => {
    const q = search?.trim().toLowerCase();
    const items = countries
      .filter((c) => (q ? c.name.toLowerCase().includes(q) : true))
      .map((c) => ({
        name: c.name,
        slug: toSlug(c.name),
        flag: c.flag,
        lat: c.lat,
        lng: c.lng,
      }));
    return {
      content: [{ type: "text", text: `${items.length} countries` }],
      structuredContent: { count: items.length, countries: items },
    };
  },
});
