/**
 * Checks the internal links in blog posts (src/data/blog/posts.ts and guides.ts):
 *
 *  - every /en/watch/<country>/<channel> link is a catalogue channel whose page is
 *    indexable: 24/7 and not geo-blocked in src/data/channel-index.json (flags 0) and,
 *    when src/data/channel-details.json exists, with channel facts as hasChannelFacts()
 *    in src/lib/channel-facts.ts defines them (owners, launch year, website, city or a
 *    Wikipedia description; language alone does not count);
 *  - every /en/watch/<country> link is a country in src/data/indexable-countries.json
 *    that still has at least one such channel;
 *  - every /en/blog/<slug> and /en/authors/<slug> link exists;
 *  - every guide published with the December 2026 batch (guides.ts) has at least 10
 *    distinct channel or country links.
 *
 * Usage: npx tsx scripts/verify-blog-links.ts        (exits 1 on any failure)
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { blogPosts } from "../src/data/blog/posts";
import { guidePosts } from "../src/data/blog/guides";
import { blogAuthors } from "../src/data/blog/authors";

const root = resolve(import.meta.dirname ?? __dirname, "..");
const readJson = <T>(rel: string): T | null => {
  const p = resolve(root, rel);
  return existsSync(p) ? (JSON.parse(readFileSync(p, "utf8")) as T) : null;
};

type Row = [string, string, string, string, number, string?];
const index = readJson<{ countries: Record<string, Row[]> }>(
  "src/data/channel-index.json",
)!;
const indexableCountries = new Set(
  readJson<string[]>("src/data/indexable-countries.json") ?? [],
);

type Details = Record<string, unknown> & {
  owners?: string[];
  launched?: string;
  website?: string;
  city?: string;
};
const details = readJson<{
  channels: Record<string, Details>;
  skipped?: Record<string, unknown>;
}>("src/data/channel-details.json");
const wiki = readJson<{
  channels: Record<string, { description?: string; extract?: string }>;
}>("src/data/channel-wiki.json");
const factsRule = !!details;

const toSlug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

function hasFacts(tvgId: string | undefined): boolean {
  if (!factsRule) return true;
  const id = (tvgId ?? "").split("@")[0].trim();
  if (!id || details!.skipped?.[id]) return false;
  const d = details!.channels[id];
  const w = wiki?.channels[id];
  return !!(
    d?.owners?.length ||
    d?.launched ||
    d?.website ||
    d?.city ||
    w?.description ||
    w?.extract
  );
}

const countryBySlug = new Map<string, string>();
const indexableChannel = new Map<string, boolean>(); // "country/channel" -> indexable
const countryHasIndexable = new Map<string, boolean>();
for (const [country, rows] of Object.entries(index.countries)) {
  const cs = toSlug(country);
  countryBySlug.set(cs, country);
  for (const r of rows) {
    const ok = r[4] === 0 && hasFacts(r[5]);
    const key = `${cs}/${r[1]}`;
    indexableChannel.set(key, (indexableChannel.get(key) ?? false) || ok);
    if (ok) countryHasIndexable.set(cs, true);
  }
}

const postSlugs = new Set(blogPosts.map((p) => p.slug));
const authorSlugs = new Set(blogAuthors.map((a) => a.slug));
const guideSlugs = new Set(guidePosts.map((p) => p.slug));

const failures: string[] = [];
const checked = new Set<string>();
for (const post of blogPosts) {
  const watchLinks = new Set<string>();
  for (const m of post.content.matchAll(/href="(\/[^"#?]*)/g)) {
    const href = m[1];
    const parts = href.split("/").filter(Boolean);
    if (parts[0] !== "en")
      failures.push(`${post.slug}: non-English internal link ${href}`);
    if (parts[1] === "watch" && parts.length === 4) {
      watchLinks.add(href);
      checked.add(href);
      if (!indexableChannel.has(`${parts[2]}/${parts[3]}`))
        failures.push(`${post.slug}: ${href} is not in the catalogue`);
      else if (!indexableChannel.get(`${parts[2]}/${parts[3]}`))
        failures.push(`${post.slug}: ${href} is not indexable`);
    } else if (parts[1] === "watch" && parts.length === 3) {
      watchLinks.add(href);
      checked.add(href);
      const name = countryBySlug.get(parts[2]);
      if (
        !name ||
        !indexableCountries.has(name) ||
        !countryHasIndexable.get(parts[2])
      )
        failures.push(`${post.slug}: country page ${href} is not indexable`);
    } else if (parts[1] === "blog" && parts[2] && !postSlugs.has(parts[2])) {
      failures.push(`${post.slug}: blog link ${href} does not exist`);
    } else if (parts[1] === "authors" && !authorSlugs.has(parts[2] ?? "")) {
      failures.push(`${post.slug}: author link ${href} does not exist`);
    }
  }
  if (guideSlugs.has(post.slug) && watchLinks.size < 10)
    failures.push(
      `${post.slug}: only ${watchLinks.size} channel/country links (need 10)`,
    );
  if (post.authorSlug && !authorSlugs.has(post.authorSlug))
    failures.push(`${post.slug}: unknown authorSlug ${post.authorSlug}`);
}

console.log(
  `Checked ${checked.size} distinct channel/country links in ${blogPosts.length} posts ` +
    `(${factsRule ? "flags 0 + channel facts rule" : "flags 0 rule; channel-details.json not present"}).`,
);
if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log("All blog links OK.");
