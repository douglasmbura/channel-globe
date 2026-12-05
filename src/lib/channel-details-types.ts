/**
 * Shapes of src/data/channel-details.json (scripts/build-channel-index.ts) and
 * src/data/channel-wiki.json (scripts/fetch-channel-wiki.ts). Kept free of imports so
 * the build scripts and the app share one definition.
 */

/** Facts about one channel from iptv-org's channel database, keyed by channel id ("BBCNews.uk"). */
export interface ChannelDetails {
  /** iptv-org country code, e.g. "UK". */
  country: string;
  owners?: string[];
  /** Launch year. */
  launched?: number;
  website?: string;
  /** Language names from the main feed, e.g. ["English"]. */
  languages?: string[];
  /** Languages of playlist feeds that differ from the main feed, keyed by feed id ("Russian"). */
  feedLanguages?: Record<string, string[]>;
  /** City, only when the main feed is aimed at a single city. */
  city?: string;
  /** iptv-org category names, e.g. ["News"]. */
  categories?: string[];
  /** Wikidata QID, when scripts/fetch-channel-wiki.ts found one. */
  qid?: string;
}

export interface ChannelDetailsFile {
  generatedAt: string;
  source: string;
  channels: Record<string, ChannelDetails>;
  /** NSFW or closed channels: present in a playlist but given no facts. */
  skipped: Record<string, { is_nsfw: boolean; closed: string | null }>;
}

/** Description of one channel from Wikidata and English Wikipedia. Never generated text. */
export interface ChannelWiki {
  qid: string;
  /** How the QID was matched: the channel's official website, or its exact name in its country. */
  matchedBy: "website" | "name";
  label?: string;
  /** Wikidata short description (English). */
  description?: string;
  /** First paragraph of the English Wikipedia article. */
  extract?: string;
  /** Page the extract was taken from. */
  wikipedia?: string;
  /** Wikidata item page (source of label and description). */
  source: string;
  retrievedAt: string;
}

export interface ChannelWikiFile {
  generatedAt: string;
  channels: Record<string, ChannelWiki>;
}
