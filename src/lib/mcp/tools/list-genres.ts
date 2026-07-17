import { defineTool } from "@lovable.dev/mcp-js";
import { GENRES } from "../../../data/genres";

export default defineTool({
  name: "list_genres",
  title: "List genres",
  description:
    "List the channel genres CartoTV supports (news, sports, kids, entertainment, music, movies). Use a returned `slug` with `list_channels` to filter.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: () => {
    const items = GENRES.map((g) => ({ slug: g.slug, name: g.name }));
    return {
      content: [{ type: "text", text: `${items.length} genres` }],
      structuredContent: { genres: items },
    };
  },
});
