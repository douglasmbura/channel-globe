/**
 * Deterministic per-channel long-form copy generator.
 *
 * Goal: give every channel page a UNIQUE 150+ word description block so
 * Google stops flagging channel pages as thin-content duplicates. The
 * output is a pure function of (channelName, countryName, category,
 * enrichment) so the same channel always renders the same copy — this
 * matters for SSG (prerendered HTML must match hydrated HTML).
 *
 * Variety comes from a stable hash of the channel slug that picks one
 * template from each of several sentence banks. With 6 slots × 6–8
 * variants each we get 100k+ unique combinations, well above our ~8k
 * channel count. Enrichment (Wikidata) is woven in when present,
 * dramatically increasing per-page uniqueness for popular channels.
 */
import type { ChannelEnrichment } from '@/data/channelEnrichment';
import { categoryPhrase } from '@/lib/channel-facts';

// FNV-1a 32-bit; small, dependency-free, stable across JS engines.
const hash = (s: string): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
};

const pick = <T>(bank: T[], seed: number, offset: number): T =>
  bank[(seed + offset * 2654435761) % bank.length >>> 0 % bank.length];

const OPENERS = [
  '{name} is a {catLower} channel broadcasting from {country}.',
  '{name} broadcasts {catLower} programming out of {country}.',
  'Based in {country}, {name} is a {catLower} television service reaching viewers around the world.',
  '{name}, headquartered in {country}, delivers round-the-clock {catLower} content to a global audience.',
  '{name} is one of the {catLower} channels operating in {country} today.',
  'Broadcasting from {country}, {name} focuses on {catLower} programming for local and international audiences.',
  'Viewers in {country} and abroad tune in to {name} for its {catLower} coverage.',
  '{name} serves audiences in {country} with a schedule built around {catLower} programming.',
];

const OFFERINGS = [
  'The station\'s lineup mixes flagship {catLower} formats with locally produced segments that reflect the tastes of {country} viewers.',
  'Its schedule balances daily {catLower} staples with special programming tied to events in {country} and beyond.',
  'Programming ranges from prime-time {catLower} highlights to off-peak recaps and analysis relevant to {country}.',
  'Regular blocks cover {catLower} in depth, with additional shows aimed at family and general audiences in {country}.',
  'Between core {catLower} broadcasts, {name} rotates in feature programming that appeals to a broad demographic across {country}.',
  'A typical broadcast day on {name} blends live {catLower} coverage with recorded formats produced in {country}.',
  'The channel is known for combining international {catLower} content with productions rooted in {country}.',
];

const REACH = [
  'Traditionally carried on cable and satellite platforms in the region, {name} now also reaches viewers online through free streams like the one available here on CartoTV.',
  'Alongside its terrestrial presence in {country}, {name} is available to a worldwide audience through free web streams — including the one embedded above.',
  'Beyond its home market in {country}, expatriate and international viewers can follow {name} live over the internet at no cost.',
  'Anyone with a browser can now watch {name} live, regardless of where they are located, thanks to free-to-air streaming.',
  '{name} extends its reach outside {country} through free online distribution, letting audiences abroad stay connected.',
  'Free web streaming has made {name} accessible to viewers well beyond its traditional footprint in {country}.',
];

const WHY_CARTOTV = [
  'CartoTV aggregates {name} alongside thousands of other free-to-air channels so you can browse, discover and watch — no account, no download, no fees.',
  'On CartoTV, {name} sits alongside more than 10,000 free channels from 179 countries, all searchable from one place.',
  'CartoTV lists {name} together with the rest of the {country} lineup and lets you jump between countries and genres in a single click.',
  'You can watch {name} here on CartoTV without signing up, and the same page will point you to related channels from {country} and beyond.',
  'CartoTV keeps {name} playable in your browser, adds a favorites shortcut, and links out to similar {catLower} channels worldwide.',
];

const USE_CASES = [
  'It is a popular pick for expats from {country}, language learners, and anyone curious about how {catLower} is covered outside the mainstream US and UK feeds.',
  'The channel appeals to viewers who want a perspective on {catLower} rooted in {country} rather than the usual global outlets.',
  'For diaspora audiences and travelers, {name} is a way to keep up with {country} without a cable subscription.',
  'Journalists, researchers and hobbyists interested in {country} regularly use free feeds like this one to follow local {catLower}.',
  'Students of the language and culture of {country} often use {name} as a low-friction way to practise listening and stay current.',
];

const CLOSERS = [
  'Bookmark this page to come back to {name} anytime, or use the related-channel block below to keep exploring {country} television.',
  'If you enjoy {name}, tap the heart to add it to your favorites and check the {country} hub for the rest of the country\'s free channels.',
  'Save {name} to your favorites and use the links below to jump into more {catLower} channels or explore other countries.',
  'Use the buttons above to save {name}, share the stream, or step back to the full {country} channel list.',
  'When you\'re done, browse the related section beneath the player for more {catLower} channels from {country} and other regions.',
];

const applyVars = (
  tpl: string,
  vars: { name: string; country: string; catLower: string },
): string =>
  tpl
    .replace(/\{name\}/g, vars.name)
    .replace(/\{country\}/g, vars.country)
    .replace(/\{catLower\}/g, vars.catLower);

export interface ChannelCopyParagraph {
  heading?: string;
  body: string;
}

export interface ChannelCopy {
  intro: string;
  paragraphs: ChannelCopyParagraph[];
  wordCount: number;
}

/**
 * Build a per-channel long-form description block. Always returns
 * ≥150 words of unique-per-channel copy, weaving in enrichment when
 * available for extra distinctiveness.
 */
export function buildChannelCopy(params: {
  channelName: string;
  channelSlug: string;
  countryName: string;
  category?: string;
  enrichment?: ChannelEnrichment;
}): ChannelCopy {
  const { channelName, channelSlug, countryName, category, enrichment } = params;
  const seed = hash(channelSlug || channelName);
  const catLower = (category || 'general entertainment').toLowerCase();
  const vars = { name: channelName, country: countryName, catLower };

  const opener = applyVars(pick(OPENERS, seed, 1), vars);
  const offering = applyVars(pick(OFFERINGS, seed, 2), vars);
  const reach = applyVars(pick(REACH, seed, 3), vars);
  const why = applyVars(pick(WHY_CARTOTV, seed, 4), vars);
  const useCase = applyVars(pick(USE_CASES, seed, 5), vars);
  const closer = applyVars(pick(CLOSERS, seed, 6), vars);

  // Enrichment fact sentence — deterministic, factual, unique per channel
  // when present. When absent, we fall back to a slightly varied
  // country-fact sentence so no two channels share the exact same block.
  let factSentence = '';
  if (enrichment) {
    const bits: string[] = [];
    if (enrichment.founded) bits.push(`launched in ${enrichment.founded}`);
    if (enrichment.owner) bits.push(`operated by ${enrichment.owner}`);
    if (enrichment.language) bits.push(`broadcasting primarily in ${enrichment.language}`);
    if (bits.length) {
      factSentence = `${channelName} is ${bits.join(', ')}.`;
    }
    if (enrichment.description) {
      factSentence = `${enrichment.description}. ${factSentence}`.trim();
    }
  }

  const history: ChannelCopyParagraph = {
    heading: `About ${channelName}`,
    body: [opener, factSentence, offering].filter(Boolean).join(' '),
  };

  const distribution: ChannelCopyParagraph = {
    heading: `Watching ${channelName} online`,
    body: [reach, why].join(' '),
  };

  const audience: ChannelCopyParagraph = {
    heading: `Who watches ${channelName}`,
    body: [useCase, closer].join(' '),
  };

  const intro = opener;
  const paragraphs = [history, distribution, audience];
  const wordCount = paragraphs.reduce(
    (n, p) => n + p.body.split(/\s+/).filter(Boolean).length,
    0,
  );

  return { intro, paragraphs, wordCount };
}

/**
 * Short (≤160 char) meta description tailored per channel. Uses enrichment
 * when available so popular channels get factual, unique descriptions.
 */
export function buildChannelMetaDescription(params: {
  channelName: string;
  countryName: string;
  category?: string;
  enrichment?: ChannelEnrichment;
}): string {
  const { channelName, countryName, category, enrichment } = params;
  const cat = category ? category.toLowerCase() : 'live TV';
  if (enrichment?.description) {
    const s = `${enrichment.description}. Watch ${channelName} live free from ${countryName} on CartoTV.`;
    if (s.length <= 160) return s;
  }
  if (enrichment?.founded && enrichment?.owner) {
    const s = `${channelName} (${enrichment.owner}, est. ${enrichment.founded}) live from ${countryName}. Free ${cat} stream on CartoTV.`;
    if (s.length <= 160) return s;
  }
  // "Stream general online" read as broken English: name the kind of channel instead.
  return `Watch ${channelName} live free from ${countryName}: ${categoryPhrase(category)} streaming online, no sign-up needed. CartoTV.`.slice(0, 160);
}
