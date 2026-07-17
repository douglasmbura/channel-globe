import { defineMcp } from "@lovable.dev/mcp-js";
import listCountries from "./tools/list-countries";
import listGenres from "./tools/list-genres";
import listChannels from "./tools/list-channels";
import searchChannels from "./tools/search-channels";

export default defineMcp({
  name: "cartotv-mcp",
  title: "CartoTV",
  version: "0.1.0",
  instructions:
    "Public MCP server for CartoTV — a global directory of free live TV channels organized by country and genre. Use `list_countries` to discover country slugs, `list_genres` for genre slugs, `list_channels` to fetch the live channel lineup for a country (optionally filtered by genre), and `search_channels` to find channels by name across all countries. Every result includes a canonical watch URL on cartotv.com.",
  tools: [listCountries, listGenres, listChannels, searchChannels],
});
