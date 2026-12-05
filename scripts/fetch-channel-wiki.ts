/**
 * Wikidata + Wikipedia descriptions for catalog channels.
 *
 * iptv-org's database has no Wikidata ids, so QIDs are matched conservatively, in batches:
 *   1. Official website: a Wikidata TV channel/station whose official website (P856) is
 *      the iptv-org website (http/https, with/without "www." and trailing slash).
 *   2. Exact name in the same country: a TV channel/station whose label or alias equals
 *      the iptv-org name and whose country (P17) or country of origin (P495) matches.
 *   A channel with more than one candidate item is left without a QID.
 *
 * For each QID it then stores the English label and description (Wikidata) and the
 * first paragraph of the English Wikipedia article, with source URLs. Nothing here is
 * generated text: a channel with no Wikidata match simply has no entry.
 *
 * Reads src/data/channel-details.json (scripts/build-channel-index.ts), writes
 * src/data/channel-wiki.json and copies each QID back into channel-details.json.
 * Responses are cached in scripts/.cache/channel-wiki.json; delete it to refetch.
 *
 * Usage: bun run scripts/fetch-channel-wiki.ts   (or npx tsx scripts/fetch-channel-wiki.ts)
 */
import fs from "node:fs";
import path from "node:path";
import type {
  ChannelDetailsFile,
  ChannelWiki,
  ChannelWikiFile,
} from "../src/lib/channel-details-types";

const DATA_DIR = path.resolve(import.meta.dirname, "../src/data");
const DETAILS_PATH = path.join(DATA_DIR, "channel-details.json");
const OUT_PATH = path.join(DATA_DIR, "channel-wiki.json");
const CACHE_DIR = path.resolve(import.meta.dirname, ".cache");
const CACHE_PATH = path.join(CACHE_DIR, "channel-wiki.json");

const SPARQL = "https://query.wikidata.org/sparql";
const WIKIDATA_API = "https://www.wikidata.org/w/api.php";
const WIKIPEDIA_API = "https://en.wikipedia.org/w/api.php";
const USER_AGENT = "CartoTV-ChannelFacts/1.0 (https://cartotv.com)";

/** Television channel, television station. */
const TV_CLASSES = "wd:Q2001305 wd:Q1616075";
/** iptv-org country codes that differ from ISO 3166-1 alpha-2 (Wikidata P297). */
const ISO_FIX: Record<string, string> = { UK: "GB" };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface Cache {
  /** channel id → QID, or null when no unique match. */
  qids: Record<string, string | null>;
  /** QID → fetched entity data. */
  entities: Record<
    string,
    { label?: string; description?: string; enwiki?: string } | null
  >;
  /** Wikipedia title → first paragraph ("" when none). */
  extracts: Record<string, string>;
}

const cache: Cache = fs.existsSync(CACHE_PATH)
  ? {
      qids: {},
      entities: {},
      extracts: {},
      ...JSON.parse(fs.readFileSync(CACHE_PATH, "utf8")),
    }
  : { qids: {}, entities: {}, extracts: {} };
const saveCache = () => {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  fs.writeFileSync(CACHE_PATH, JSON.stringify(cache));
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- API responses are read field by field with optional chaining
async function fetchJson(url: string, init?: RequestInit): Promise<any> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(url, {
      ...init,
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/json",
        ...(init?.headers ?? {}),
      },
    });
    if (res.status === 429 || res.status >= 500) {
      await sleep(
        Number(res.headers.get("retry-after") || 5 * (attempt + 1)) * 1000,
      );
      continue;
    }
    if (!res.ok) throw new Error(`${url.slice(0, 80)}…: HTTP ${res.status}`);
    return res.json();
  }
  throw new Error(`${url.slice(0, 80)}…: gave up after retries`);
}

async function sparql(
  query: string,
): Promise<Record<string, { value: string }>[]> {
  const json = await fetchJson(SPARQL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/sparql-results+json",
    },
    body: new URLSearchParams({ query, format: "json" }),
  });
  await sleep(1000); // WDQS etiquette: about one query per second.
  return json.results?.bindings ?? [];
}

const lit = (s: string) => JSON.stringify(s); // a valid SPARQL string literal for plain text
const qidOf = (uri: string) => uri.split("/").pop()!;

function websiteVariants(url: string): string[] {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return [];
  }
  const host = u.hostname.replace(/^www\./, "");
  const p = u.pathname.replace(/\/$/, "");
  const out = new Set<string>();
  for (const proto of ["http", "https"])
    for (const h of [host, `www.${host}`])
      for (const tail of [p, `${p}/`]) out.add(`${proto}://${h}${tail || "/"}`);
  out.add(`${u.protocol}//${u.hostname}`);
  return [...out].filter((s) => !/[<>"\s{}|\\^`]/.test(s));
}

/** Adds candidates per channel id; a channel matched to 2+ items is ambiguous. */
function collect(
  candidates: Map<string, Set<string>>,
  id: string,
  qid: string,
) {
  const set = candidates.get(id) ?? new Set<string>();
  set.add(qid);
  candidates.set(id, set);
}

async function matchByWebsite(
  todo: [string, string][],
): Promise<Map<string, Set<string>>> {
  const found = new Map<string, Set<string>>();
  for (let i = 0; i < todo.length; i += 40) {
    const batch = todo.slice(i, i + 40);
    const values = batch
      .flatMap(([id, site]) =>
        websiteVariants(site).map((v) => `(${lit(id)} <${v}>)`),
      )
      .join(" ");
    if (!values) continue;
    const rows = await sparql(`
SELECT DISTINCT ?id ?item WHERE {
  VALUES (?id ?site) { ${values} }
  ?item wdt:P856 ?site .
  VALUES ?cls { ${TV_CLASSES} }
  ?item wdt:P31/wdt:P279* ?cls .
}`);
    for (const r of rows) collect(found, r.id.value, qidOf(r.item.value));
    console.log(`  website ${Math.min(i + 40, todo.length)}/${todo.length}`);
  }
  return found;
}

async function matchByName(
  todo: [string, string, string][],
): Promise<Map<string, Set<string>>> {
  const found = new Map<string, Set<string>>();
  for (let i = 0; i < todo.length; i += 40) {
    const batch = todo.slice(i, i + 40);
    const values = batch
      .map(([id, name, cc]) => `(${lit(id)} ${lit(name)} ${lit(cc)})`)
      .join(" ");
    const rows = await sparql(`
SELECT DISTINCT ?id ?item WHERE {
  VALUES (?id ?name ?cc) { ${values} }
  ?country wdt:P297 ?cc .
  { ?item rdfs:label ?l } UNION { ?item skos:altLabel ?l }
  FILTER(STR(?l) = ?name)
  ?item wdt:P17|wdt:P495 ?country .
  VALUES ?cls { ${TV_CLASSES} }
  ?item wdt:P31/wdt:P279* ?cls .
}`);
    for (const r of rows) collect(found, r.id.value, qidOf(r.item.value));
    console.log(`  name ${Math.min(i + 40, todo.length)}/${todo.length}`);
  }
  return found;
}

async function fetchEntities(qids: string[]) {
  const todo = qids.filter((q) => !(q in cache.entities));
  for (let i = 0; i < todo.length; i += 50) {
    const ids = todo.slice(i, i + 50);
    const params = new URLSearchParams({
      action: "wbgetentities",
      ids: ids.join("|"),
      props: "labels|descriptions|sitelinks",
      languages: "en",
      sitefilter: "enwiki",
      format: "json",
    });
    const json = await fetchJson(`${WIKIDATA_API}?${params}`);
    for (const q of ids) {
      const e = json.entities?.[q];
      cache.entities[q] = e
        ? {
            label: e.labels?.en?.value,
            description: e.descriptions?.en?.value,
            enwiki: e.sitelinks?.enwiki?.title,
          }
        : null;
    }
    saveCache();
    await sleep(500);
  }
}

/** First paragraph of the article intro, cut at a sentence boundary near 700 characters. */
function firstParagraph(text: string): string {
  const para = (
    text.split(/\n+/).find((p) => p.trim().length > 40) ?? ""
  ).trim();
  if (para.length <= 700) return para;
  const cut = para.slice(0, 700);
  const end = cut.lastIndexOf(". ");
  return end > 200 ? cut.slice(0, end + 1) : cut;
}

async function fetchExtracts(titles: string[]) {
  const todo = titles.filter((t) => !(t in cache.extracts));
  for (let i = 0; i < todo.length; i += 20) {
    const batch = todo.slice(i, i + 20);
    const params = new URLSearchParams({
      action: "query",
      prop: "extracts",
      exintro: "1",
      explaintext: "1",
      exlimit: "20",
      redirects: "1",
      titles: batch.join("|"),
      format: "json",
      formatversion: "2",
    });
    const json = await fetchJson(`${WIKIPEDIA_API}?${params}`);
    // Map redirected/normalized titles back to the requested ones.
    const back = new Map<string, string>();
    for (const n of [
      ...(json.query?.normalized ?? []),
      ...(json.query?.redirects ?? []),
    ])
      back.set(n.to, back.get(n.from) ?? n.from);
    for (const t of batch) cache.extracts[t] = "";
    for (const p of json.query?.pages ?? []) {
      const requested = back.get(p.title) ?? p.title;
      cache.extracts[requested] = p.extract ? firstParagraph(p.extract) : "";
    }
    saveCache();
    await sleep(500);
  }
}

async function main() {
  const details = JSON.parse(
    fs.readFileSync(DETAILS_PATH, "utf8"),
  ) as ChannelDetailsFile;
  // Names are not stored in channel-details.json: read them from the iptv-org database.
  const apiBase = (
    process.env.IPTV_API_BASE ?? "https://iptv-org.github.io/api"
  ).replace(/\/$/, "");
  const apiChannels = (await fetchJson(`${apiBase}/channels.json`)) as {
    id: string;
    name: string;
  }[];
  const nameOf = new Map(apiChannels.map((c) => [c.id, c.name]));

  const ids = Object.keys(details.channels).filter((id) => !(id in cache.qids));
  console.log(
    `${ids.length} channels to match (${Object.keys(cache.qids).length} cached)`,
  );

  const bySite = await matchByWebsite(
    ids
      .filter((id) => details.channels[id].website)
      .map((id) => [id, details.channels[id].website!]),
  );
  const byName = await matchByName(
    ids
      .filter((id) => !bySite.has(id) && nameOf.get(id))
      .map((id) => [
        id,
        nameOf.get(id)!,
        ISO_FIX[details.channels[id].country] ?? details.channels[id].country,
      ]),
  );
  const matchedBy: Record<string, "website" | "name"> = {};
  for (const id of ids) {
    const set = bySite.get(id) ?? byName.get(id);
    cache.qids[id] = set && set.size === 1 ? [...set][0] : null;
    if (cache.qids[id]) matchedBy[id] = bySite.has(id) ? "website" : "name";
  }
  saveCache();

  // Keep the match method of channels resolved in earlier runs.
  const previous: ChannelWikiFile["channels"] = fs.existsSync(OUT_PATH)
    ? (JSON.parse(fs.readFileSync(OUT_PATH, "utf8")) as ChannelWikiFile)
        .channels
    : {};

  const matched = Object.entries(cache.qids).filter(
    (e): e is [string, string] => !!e[1] && e[0] in details.channels,
  );
  await fetchEntities([...new Set(matched.map(([, q]) => q))]);
  await fetchExtracts([
    ...new Set(
      matched
        .map(([, q]) => cache.entities[q]?.enwiki)
        .filter((t): t is string => !!t),
    ),
  ]);

  const now = new Date().toISOString();
  const out: Record<string, ChannelWiki> = {};
  for (const [id, qid] of matched) {
    const e = cache.entities[qid];
    if (!e) continue;
    const entry: ChannelWiki = {
      qid,
      matchedBy: matchedBy[id] ?? previous[id]?.matchedBy ?? "name",
      source: `https://www.wikidata.org/wiki/${qid}`,
      retrievedAt: previous[id]?.qid === qid ? previous[id].retrievedAt : now,
    };
    if (e.label) entry.label = e.label;
    if (e.description) entry.description = e.description;
    const extract = e.enwiki ? cache.extracts[e.enwiki] : "";
    if (extract && e.enwiki) {
      entry.extract = extract;
      entry.wikipedia = `https://en.wikipedia.org/wiki/${encodeURIComponent(e.enwiki.replace(/ /g, "_"))}`;
    }
    out[id] = entry;
    details.channels[id].qid = qid;
  }

  const sorted = Object.fromEntries(
    Object.entries(out).sort(([a], [b]) => a.localeCompare(b)),
  );
  fs.writeFileSync(
    OUT_PATH,
    JSON.stringify(
      { generatedAt: now, channels: sorted } satisfies ChannelWikiFile,
      null,
      1,
    ) + "\n",
  );
  fs.writeFileSync(DETAILS_PATH, JSON.stringify(details) + "\n");
  console.log(
    `Wrote ${Object.keys(out).length} descriptions (${Object.values(out).filter((w) => w.extract).length} with a Wikipedia paragraph) to ${OUT_PATH}`,
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
