import { auth, defineMcp } from "@lovable.dev/mcp-js";
import listCountries from "./tools/list-countries";
import listGenres from "./tools/list-genres";
import listChannels from "./tools/list-channels";
import searchChannels from "./tools/search-channels";

// Build the OAuth issuer from the project ref (inlined at build time by Vite).
// Never derive from SUPABASE_URL — mcp-js verifies the issuer against the
// discovery document, which publishes the direct supabase.co host.
const projectRef = import.meta.env.VITE_SUPABASE_PROJECT_ID ?? "project-ref-unset";

export default defineMcp({
  name: "cartotv-mcp",
  title: "CartoTV",
  version: "0.1.0",
  instructions:
    "Authenticated MCP server for CartoTV — a global directory of free live TV channels organized by country and genre. Sign in with your CartoTV account, then use `list_countries` to discover country slugs, `list_genres` for genre slugs, `list_channels` to fetch the live channel lineup for a country (optionally filtered by genre), and `search_channels` to find channels by name across all countries. Every result includes a canonical watch URL on cartotv.com.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [listCountries, listGenres, listChannels, searchChannels],
});
