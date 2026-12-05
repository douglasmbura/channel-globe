/**
 * Channel facts as the channel page receives them, plus the text built from them.
 * Safe for the browser bundle (no data imports). Every sentence here is assembled
 * from iptv-org or Wikidata/Wikipedia facts: nothing is generated or invented.
 */
import type { ChannelDetails, ChannelWiki } from "@/lib/channel-details-types";

export interface ChannelFacts extends ChannelDetails {
  /** iptv-org channel id, e.g. "BBCNews.uk". */
  id: string;
  wiki?: ChannelWiki;
  /** Where the iptv-org facts come from. */
  detailsSource: string;
}

/** Stream health from the stream status checker, when one has run for this channel. */
export interface StreamStatus {
  /** ISO time of the last check. */
  checkedAt: string;
  online: boolean;
}

/**
 * A page is worth indexing only when it says something beyond the channel's name,
 * country and playlist category. Language alone does not count: for most channels it
 * follows from the country, and the page would still read like the shared template.
 */
export function hasChannelFacts(f: ChannelFacts | null | undefined): boolean {
  if (!f) return false;
  return !!(
    f.owners?.length ||
    f.launched ||
    f.website ||
    f.city ||
    f.wiki?.description ||
    f.wiki?.extract
  );
}

/** "General"/"Undefined" are playlist placeholders, not a genre: use a neutral noun phrase instead. */
export function categoryPhrase(category?: string): string {
  const c = (category ?? "").trim();
  if (!c || /^(general|undefined|other)$/i.test(c)) return "TV channel";
  return `${c.toLowerCase()} channel`;
}

export const isPlaceholderCategory = (category?: string) =>
  !category || /^(general|undefined|other)$/i.test(category.trim());

/** "United Kingdom" → "the United Kingdom", for use after "from"/"in". */
export function countryWithArticle(name: string): string {
  return /^(United |Netherlands|Philippines|Bahamas|Gambia|Maldives|Comoros|Seychelles|Solomon Islands|Marshall Islands|Cayman Islands|Faroe Islands|Czech Republic|Dominican Republic|Central African Republic|Democratic Republic|Republic of)/.test(
    name,
  )
    ? `the ${name}`
    : name;
}

const list = (items: string[]) =>
  items.length <= 1
    ? (items[0] ?? "")
    : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

/** Host name shown for a website link: "https://www.bbc.co.uk/tv" → "bbc.co.uk". */
export function websiteLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** The "About" paragraph: one factual sentence per known fact. */
export function buildAboutText(args: {
  name: string;
  countryName: string;
  category?: string;
  facts: ChannelFacts | null;
}): string {
  const { name, countryName, category, facts } = args;
  const where = facts?.city
    ? `${facts.city}, ${countryName}`
    : countryWithArticle(countryName);
  const sentences = [`${name} is a ${categoryPhrase(category)} from ${where}.`];
  if (facts) {
    if (facts.owners?.length)
      sentences.push(`It is owned by ${list(facts.owners)}.`);
    const launched = facts.launched ? `It launched in ${facts.launched}` : "";
    const langs = facts.languages?.length
      ? `broadcasts in ${list(facts.languages)}`
      : "";
    if (launched && langs) sentences.push(`${launched} and ${langs}.`);
    else if (launched) sentences.push(`${launched}.`);
    else if (langs) sentences.push(`It ${langs}.`);
    const extraCats = (facts.categories ?? []).filter(
      (c) =>
        c.toLowerCase() !== (category ?? "").toLowerCase() &&
        !isPlaceholderCategory(c),
    );
    if (extraCats.length)
      sentences.push(
        `iptv-org lists it under ${list(extraCats.map((c) => c.toLowerCase()))}.`,
      );
  }
  return sentences.join(" ");
}

/** Meta description, ≤160 characters, built from the same facts. */
export function buildFactsMetaDescription(args: {
  name: string;
  countryName: string;
  category?: string;
  facts: ChannelFacts | null;
}): string {
  const { name, countryName, category, facts } = args;
  const lead = `Watch ${name} live, free online.`;
  const bits: string[] = [];
  const kind = categoryPhrase(category);
  bits.push(
    `${kind[0].toUpperCase()}${kind.slice(1)} from ${countryWithArticle(countryName)}`,
  );
  if (facts?.owners?.length) bits.push(`owned by ${facts.owners[0]}`);
  if (facts?.launched) bits.push(`since ${facts.launched}`);
  if (facts?.languages?.length) bits.push(`in ${facts.languages[0]}`);
  const tail = "No sign-up on CartoTV.";
  // Drop optional facts from the end until it fits.
  while (bits.length > 1 && `${lead} ${bits.join(", ")}. ${tail}`.length > 160)
    bits.pop();
  const s = `${lead} ${bits.join(", ")}. ${tail}`;
  return s.length <= 160 ? s : `${lead} ${bits[0]}.`.slice(0, 160);
}

export const channelPageTitle = (name: string) =>
  `${name} Live Stream – Watch Free Online | CartoTV`;
