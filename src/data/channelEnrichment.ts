/**
 * Channel enrichment loader. Sources data from Wikidata via
 * scripts/fetch-wikidata-enrichment.ts (run `bun run enrich:wikidata`).
 *
 * Keys are toChannelSlug(name). Lookup is O(1).
 * All fields are optional — pages must degrade gracefully when a channel
 * has no enrichment entry (the common case for regional/local channels).
 */
import enrichmentData from './channel-enrichment.json';

export interface ChannelEnrichment {
  qid?: string;          // Wikidata QID, e.g. "Q9531"
  description?: string;  // Short factual description
  founded?: number;      // Inception year
  owner?: string;        // Owner / operator
  country?: string;      // Country of origin (Wikidata)
  website?: string;      // Official website URL
  wikipedia?: string;    // English Wikipedia article URL
  language?: string;     // Native broadcast language
}

const data = enrichmentData as Record<string, ChannelEnrichment>;

export const getChannelEnrichment = (channelSlug: string): ChannelEnrichment | undefined =>
  data[channelSlug];

export const hasChannelEnrichment = (channelSlug: string): boolean =>
  channelSlug in data;
