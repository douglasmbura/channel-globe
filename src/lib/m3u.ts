/**
 * The one M3U parser for CartoTV.
 *
 * iptv-org playlists look like:
 *   #EXTINF:-1 tvg-id="CitizenTV.ke" tvg-logo="https://…" group-title="News",Citizen TV (1080p) [Not 24/7]
 *   https://…/index.m3u8
 *
 * Attribute values can contain commas (e.g. a user-agent "(KHTML, like Gecko)"),
 * so the display name is whatever follows the attributes, never "everything after
 * the first comma". Names are cleaned of stream-quality labels so a channel's URL
 * stays the same when iptv-org changes "(720p)" to "(1080p)".
 */

export interface Channel {
  /** Clean display name, e.g. "Citizen TV". */
  name: string;
  /** Stable URL slug derived from the clean name (or tvg-id for non-Latin names). */
  slug: string;
  /** Stream URL. */
  url: string;
  category?: string;
  logo?: string;
  /** iptv-org channel id, e.g. "CitizenTV.ke". */
  tvgId?: string;
  /** Vertical resolution label from the playlist, e.g. "1080p". */
  quality?: string;
  geoBlocked?: boolean;
  /** Stream is not on air around the clock. */
  notAlways?: boolean;
  /** Slugs this channel was published under before names were cleaned (for 301s). */
  legacySlugs: string[];
}

const MAX_CONTENT_SIZE = 5 * 1024 * 1024;

/** "BBC News HD" → "bbc-news-hd". Non-Latin characters are dropped. */
export const toChannelSlug = (name: string): string =>
  name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

/** The slug format used before 2026-12: raw playlist name, accents and all labels kept. */
export const legacyChannelSlug = (name: string): string =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const ATTR_RE = /([a-zA-Z][\w-]*)="([^"]*)"/g;

function isHttpUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

function isLogoUrl(url: string): boolean {
  if (!isHttpUrl(url)) return false;
  const path = new URL(url).pathname.toLowerCase();
  return /\.(png|jpe?g|gif|webp|svg)$/.test(path) || path.includes("logo") || path.includes("image");
}

const stripTags = (text: string) => text.replace(/<[^>]*>/g, "").substring(0, 200);

export interface ExtinfInfo {
  attrs: Record<string, string>;
  /** Name exactly as the playlist has it (labels included). */
  rawName: string;
  /** What the pre-2026-12 parser took as the name: everything after the first comma. */
  brokenName: string;
}

export function parseExtinf(line: string): ExtinfInfo {
  const attrs: Record<string, string> = {};
  for (const m of line.matchAll(ATTR_RE)) attrs[m[1].toLowerCase()] = m[2];
  // Remove quoted attribute values, then the name is after the first remaining comma.
  const withoutAttrs = line.replace(/"[^"]*"/g, '""');
  const comma = withoutAttrs.indexOf(",");
  const rawName = comma >= 0 ? stripTags(withoutAttrs.slice(comma + 1).trim()) : "";
  const broken = line.match(/,(.+)$/);
  return { attrs, rawName, brokenName: broken ? stripTags(broken[1].trim()) : "" };
}

/** "Citizen TV (1080p) [Not 24/7]" → { name: "Citizen TV", quality: "1080p", geoBlocked: false, notAlways: true } */
export function cleanChannelName(raw: string) {
  const quality = raw.match(/\((\d{3,4}[pi])\)/i)?.[1]?.toLowerCase();
  const geoBlocked = /\[geo-?blocked\]/i.test(raw);
  const notAlways = /\[not 24\/7\]/i.test(raw);
  const name = raw
    .replace(/\((\d{3,4}[pi])\)/gi, "")
    .replace(/\[[^\]]*\]/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  return { name: name || raw.trim(), quality, geoBlocked, notAlways };
}

const qualityRank = (q?: string) => (q ? parseInt(q, 10) || 0 : 0);

/**
 * Parse a playlist into unique channels (one per slug). When several streams share a
 * name (720p and 1080p copies), the always-on, non-geo-blocked, highest-quality one wins
 * and the others' old URLs become its legacy slugs.
 */
export function parseM3U(content: string): Channel[] {
  if (content.length > MAX_CONTENT_SIZE) content = content.substring(0, MAX_CONTENT_SIZE);
  const lines = content.split(/\r?\n/);
  const bySlug = new Map<string, Channel>();
  const order: string[] = [];
  let info: ExtinfInfo | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line.startsWith("#EXTINF:")) {
      info = parseExtinf(line);
      continue;
    }
    if (!line || line.startsWith("#") || !info) continue;
    const current = info;
    info = null;
    if (!isHttpUrl(line) || !current.rawName) continue;

    const clean = cleanChannelName(current.rawName);
    const tvgId = current.attrs["tvg-id"] || undefined;
    const slug = toChannelSlug(clean.name) || (tvgId ? toChannelSlug(tvgId.replace(/\./g, " ")) : "");
    if (!slug) continue;

    const logo = current.attrs["tvg-logo"] ?? "";
    const legacy = new Set<string>([legacyChannelSlug(current.rawName), legacyChannelSlug(current.brokenName)]);
    const channel: Channel = {
      name: clean.name,
      slug,
      url: line,
      category: stripTags((current.attrs["group-title"] || "General").split(";")[0] || "General"),
      logo: isLogoUrl(logo) ? logo : "",
      tvgId,
      quality: clean.quality,
      geoBlocked: clean.geoBlocked,
      notAlways: clean.notAlways,
      legacySlugs: [],
    };

    const existing = bySlug.get(slug);
    if (!existing) {
      channel.legacySlugs = [...legacy].filter((s) => s && s !== slug);
      bySlug.set(slug, channel);
      order.push(slug);
      continue;
    }
    const score = (c: Channel) =>
      (c.geoBlocked ? 0 : 20_000) + (c.notAlways ? 0 : 10_000) + qualityRank(c.quality);
    const merged = new Set([...existing.legacySlugs, ...legacy]);
    const winner = score(channel) > score(existing) ? channel : existing;
    winner.legacySlugs = [...merged].filter((s) => s && s !== slug);
    bySlug.set(slug, winner);
  }

  return order.map((s) => bySlug.get(s)!);
}

/** Find a channel by its current slug, or by a slug it used to have. */
export function findChannel(
  channels: Channel[],
  slug: string,
): { channel: Channel; legacy: boolean } | null {
  const s = slug.toLowerCase();
  const current = channels.find((c) => c.slug === s);
  if (current) return { channel: current, legacy: false };
  const old = channels.find((c) => c.legacySlugs.includes(s));
  return old ? { channel: old, legacy: true } : null;
}

/** Channels suitable for search engines: on air 24/7 and watchable outside their country. */
export const isIndexableChannel = (c: Channel) => !c.geoBlocked && !c.notAlways;
