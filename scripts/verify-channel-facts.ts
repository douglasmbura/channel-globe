/**
 * Prints how many channel pages are indexable with and without the facts rule, and
 * the About text, facts and same-language links for a few sample channels.
 *
 * Usage: bun run scripts/verify-channel-facts.ts ["Country/slug" ...]
 */
import index from "../src/data/channel-index.json";
import { countries } from "../src/data/countries";
import {
  channelFactsFor,
  sameLanguageChannels,
} from "../src/lib/channel-details";
import {
  buildAboutText,
  buildFactsMetaDescription,
  channelPageTitle,
  hasChannelFacts,
} from "../src/lib/channel-facts";

type Row = [string, string, string, string, number, string?];
const data = index as unknown as { countries: Record<string, Row[]> };

let total = 0;
let watchable = 0;
let indexable = 0;
let languageOnly = 0;
let noTvgId = 0;
for (const rows of Object.values(data.countries))
  for (const r of rows) {
    total++;
    if (r[4] !== 0) continue;
    watchable++;
    if (!r[5]) noTvgId++;
    const f = channelFactsFor(r[5]);
    if (hasChannelFacts(f)) indexable++;
    else if (f?.languages?.length) languageOnly++;
  }
console.log(`Channels in snapshot: ${total}`);
console.log(`Indexable before (24/7, not geo-blocked): ${watchable}`);
console.log(`Indexable after (also has facts):          ${indexable}`);
console.log(
  `  noindexed by the facts rule: ${watchable - indexable} (${languageOnly} of them have only a language; ${noTvgId} have no tvg-id)`,
);

const samples = process.argv.slice(2);
for (const key of samples) {
  const [countryName, slug] = key.split("/");
  const row = (data.countries[countryName] ?? []).find((r) => r[1] === slug);
  const country = countries.find((c) => c.name === countryName);
  if (!country) {
    console.log(`\n# ${key}: unknown country`);
    continue;
  }
  // "Country/-" = a channel without a tvg-id.
  const r: Row = row ?? [
    slug === "-" ? "Example Channel" : slug,
    slug,
    "General",
    "",
    0,
    "",
  ];
  const facts = channelFactsFor(r[5]);
  console.log(`\n# ${r[0]} (${countryName}) tvg-id=${r[5] || "(none)"}`);
  console.log(`title:       ${channelPageTitle(r[0])}`);
  console.log(
    `description: ${buildFactsMetaDescription({ name: r[0], countryName, category: r[2], facts })}`,
  );
  console.log(`indexable:   ${r[4] === 0 && hasChannelFacts(facts)}`);
  console.log(
    `about:       ${buildAboutText({ name: r[0], countryName, category: r[2], facts })}`,
  );
  if (facts?.wiki)
    console.log(
      `wiki:        ${facts.wiki.extract ?? facts.wiki.description} (${facts.wiki.wikipedia ?? facts.wiki.source})`,
    );
  console.log(
    `facts:       ${JSON.stringify({ owners: facts?.owners, languages: facts?.languages, launched: facts?.launched, website: facts?.website, city: facts?.city, categories: facts?.categories })}`,
  );
  console.log(
    `same lang:   ${
      sameLanguageChannels(facts, { slug: r[1], countryName, category: r[2] })
        .map((c) => `${c.name} (${c.countryName})`)
        .join(", ") || "(none)"
    }`,
  );
}
