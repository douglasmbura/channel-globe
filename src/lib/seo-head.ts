/**
 * Single SEO head system.
 *
 * Every content route builds its head through `seoHead()` (or one of the
 * per-page helpers below) inside TanStack Router's `head()` option. That
 * guarantees each server-rendered page has exactly one title, one meta
 * description and one canonical, plus hreflang alternates, robots, Open
 * Graph and Twitter tags — with no Helmet and no post-hydration patching.
 *
 * Page-specific title/description text is computed here so the route files
 * stay thin and every page keeps its existing wording.
 */
import i18n from "@/i18n/config";
import { languages, type LanguageCode } from "@/i18n/config";
import { getCountryBySlug } from "@/utils/countrySlug";
import { getGenreBySlug } from "@/data/genres";
import { getGenreSEO } from "@/data/seo/genres";
import { blogPosts, getLocalizedPost } from "@/data/blog/posts";
import { getAuthor } from "@/data/blog/authors";
import { buildFactsMetaDescription, channelPageTitle, type ChannelFacts } from "@/lib/channel-facts";
import { buildLocalizedCopy, resolveCopyLang, worldTerm } from "@/utils/localizedCopy";

export const SEO_BASE_URL = "https://cartotv.com";
export const SEO_LANGUAGES = languages.map((l) => l.code) as LanguageCode[];

/** Map our short language codes to the locales Open Graph expects. */
const OG_LOCALE: Record<string, string> = {
  en: "en_US", es: "es_ES", fr: "fr_FR", pt: "pt_BR", ar: "ar_AR",
  de: "de_DE", hi: "hi_IN", zh: "zh_CN", sw: "sw_KE", id: "id_ID", ru: "ru_RU",
};

const INDEX_ROBOTS = "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";
const NOINDEX_ROBOTS = "noindex, follow";

export interface SeoHeadInput {
  /** Route language, e.g. "en". */
  lang: string;
  /** Page path WITHOUT the language prefix: "/" or "/watch/kenya". */
  path: string;
  title: string;
  description: string;
  /** Open Graph type; defaults to "website". */
  ogType?: string;
  /**
   * Consolidate every language version onto one canonical URL (single
   * hreflang entry + x-default). Used by English-only content such as the
   * blog index and channel pages.
   */
  canonicalLang?: string;
  /** Keep utility pages out of search results. */
  noindex?: boolean;
  /** JSON-LD schemas to render in <head>. */
  jsonLd?: object[];
}

export function routeLanguage(lang?: string): string {
  return lang && SEO_LANGUAGES.includes(lang as LanguageCode) ? lang : "en";
}

function canonicalPathFor(path: string): string {
  return path === "/" ? "" : path;
}

/** Build the complete route head: title, meta, canonical, hreflang, OG, Twitter, JSON-LD. */
export function seoHead(input: SeoHeadInput) {
  const lang = routeLanguage(input.lang);
  const currentLangData = languages.find((l) => l.code === lang);
  const path = canonicalPathFor(input.path);
  const canonicalLang =
    input.canonicalLang && SEO_LANGUAGES.includes(input.canonicalLang as LanguageCode)
      ? input.canonicalLang
      : lang;
  const canonicalUrl = `${SEO_BASE_URL}/${canonicalLang}${path}`;

  const alternateLinks = input.canonicalLang
    ? [
        { rel: "alternate", hrefLang: canonicalLang, href: canonicalUrl },
        { rel: "alternate", hrefLang: "x-default", href: canonicalUrl },
      ]
    : [
        ...SEO_LANGUAGES.map((alternate) => ({
          rel: "alternate" as const,
          hrefLang: alternate,
          href: `${SEO_BASE_URL}/${alternate}${path}`,
        })),
        { rel: "alternate" as const, hrefLang: "x-default", href: `${SEO_BASE_URL}/en${path}` },
      ];

  const meta = [
    { title: input.title },
    { name: "description", content: input.description },
    { name: "robots", content: input.noindex ? NOINDEX_ROBOTS : INDEX_ROBOTS },
    { property: "og:title", content: input.title },
    { property: "og:description", content: input.description },
    { property: "og:url", content: canonicalUrl },
    { property: "og:image", content: `${SEO_BASE_URL}/og-image.png` },
    { property: "og:type", content: input.ogType ?? "website" },
    { property: "og:site_name", content: "Carto TV" },
    { property: "og:locale", content: OG_LOCALE[lang] ?? "en_US" },
    ...SEO_LANGUAGES.filter((l) => l !== lang).map((l) => ({
      property: "og:locale:alternate" as const,
      content: OG_LOCALE[l] ?? l,
    })),
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: input.title },
    { name: "twitter:description", content: input.description },
    { name: "twitter:image", content: `${SEO_BASE_URL}/og-image.png` },
  ];

  return {
    meta,
    links: [{ rel: "canonical", href: canonicalUrl }, ...alternateLinks],
    scripts: (input.jsonLd ?? []).map((schema) => ({
      type: "application/ld+json",
      children: JSON.stringify(schema),
    })),
  };
}

/* ------------------------------------------------------------------ */
/* Sitewide JSON-LD (only for pages that declared a page type)         */
/* ------------------------------------------------------------------ */

export type SeoPageType = "home" | "about" | "terms" | "privacy";

function organizationSchema(): object {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Carto TV",
    url: SEO_BASE_URL,
    logo: `${SEO_BASE_URL}/favicon.png`,
    sameAs: ["https://x.com/CartoTv1", "https://www.facebook.com/cartotv1"],
    contactPoint: {
      "@type": "ContactPoint",
      email: "hello@cartotv.com",
      contactType: "customer service",
    },
  };
}

function breadcrumbSchema(lang: string, pageCanonicalUrl: string, pageName: string): object {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SEO_BASE_URL}/${routeLanguage(lang)}` },
      { "@type": "ListItem", position: 2, name: pageName, item: pageCanonicalUrl },
    ],
  };
}

/**
 * Structured data for the pages that declared a page type in the old
 * SEOHead component. Deliberately omits fabricated data (e.g. ratings).
 */
export function sitewideJsonLd(
  pageType: SeoPageType,
  ctx: { lang: string; title: string; description: string; canonicalUrl: string },
): object[] {
  const { lang, title, description, canonicalUrl } = ctx;
  const currentLang = routeLanguage(lang);

  const pageSchema = (() => {
    switch (pageType) {
      case "home":
        return {
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "Carto TV",
          description,
          url: canonicalUrl,
          applicationCategory: "Entertainment",
          operatingSystem: "Any",
          browserRequirements: "Requires JavaScript",
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          inLanguage: SEO_LANGUAGES,
        };
      case "about":
        return {
          "@context": "https://schema.org",
          "@type": "AboutPage",
          name: title,
          description,
          url: canonicalUrl,
          datePublished: "2024-01-01",
          dateModified: "2025-01-01",
          publisher: {
            "@type": "Organization",
            name: "Carto TV",
            url: SEO_BASE_URL,
            logo: { "@type": "ImageObject", url: `${SEO_BASE_URL}/favicon.png` },
          },
          mainEntity: {
            "@type": "Organization",
            name: "Carto TV",
            description:
              "A platform dedicated to providing free access to live television channels from around the world through an innovative 3D globe interface.",
            foundingDate: "2024",
            knowsAbout: ["Live TV Streaming", "International Television", "Free Broadcasting", "Global Media Access"],
            slogan: "Live streaming worldwide",
          },
          speakable: { "@type": "SpeakableSpecification", cssSelector: ["h1", "h2", ".mission-text"] },
          inLanguage: currentLang,
        };
      case "terms":
        return {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: title,
          description,
          url: canonicalUrl,
          datePublished: "2024-01-01",
          dateModified: "2025-01-01",
          inLanguage: currentLang,
          isPartOf: { "@type": "WebSite", name: "Carto TV", url: SEO_BASE_URL },
          publisher: { "@type": "Organization", name: "Carto TV" },
          specialty: "Terms and Conditions for Free TV Streaming Service",
          about: {
            "@type": "Thing",
            name: "Terms of Service",
            description: "Legal agreement governing use of Carto TV free streaming platform",
          },
        };
      case "privacy":
        return {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: title,
          description,
          url: canonicalUrl,
          datePublished: "2024-01-01",
          dateModified: "2025-01-01",
          inLanguage: currentLang,
          isPartOf: { "@type": "WebSite", name: "Carto TV", url: SEO_BASE_URL },
          publisher: { "@type": "Organization", name: "Carto TV" },
          specialty: "Privacy and Data Protection Policy",
          about: {
            "@type": "Thing",
            name: "Privacy Policy",
            description:
              "How Carto TV protects user privacy with minimal data collection and no registration requirements",
          },
          mentions: [
            { "@type": "Thing", name: "Cookie Policy" },
            { "@type": "Thing", name: "Data Protection" },
            { "@type": "Thing", name: "GDPR" },
            { "@type": "Thing", name: "User Rights" },
          ],
        };
    }
  })();

  const schemas: object[] = [organizationSchema(), breadcrumbSchema(lang, canonicalUrl, pageNameFor(pageType)), pageSchema];
  if (pageType === "home") schemas.push(homeFaqSchema());
  return schemas;
}

function pageNameFor(pageType: SeoPageType): string {
  switch (pageType) {
    case "home":
      return "Home";
    case "about":
      return "Who We Are";
    case "terms":
      return "Terms of Service";
    case "privacy":
      return "Privacy Policy";
  }
}

function homeFaqSchema(): object {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "Is Carto TV free to use?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Yes, Carto TV is completely free. No registration or subscription is required to watch any of our 10,000+ channels from 179 countries.",
        },
      },
      {
        "@type": "Question",
        name: "How does Carto TV work?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Carto TV uses an interactive 3D satellite globe interface. Simply click on any country marker to browse and stream live TV channels from that location.",
        },
      },
      {
        "@type": "Question",
        name: "What content is available on Carto TV?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "We offer live streaming of News, Sports, Entertainment, Movies across genres including Action, Horror, Sci-Fi, Crime, Comedy and more from around the world.",
        },
      },
    ],
  };
}

/* ------------------------------------------------------------------ */
/* Per-page text helpers — each keeps its page's existing wording      */
/* ------------------------------------------------------------------ */

function fixedT(lang: string) {
  return i18n.getFixedT(routeLanguage(lang));
}

/** Home page in every language: seo.title / seo.description keys. */
export function homeHead(lang: string) {
  const t = fixedT(lang);
  const title = t("seo.title", { defaultValue: "Carto TV: Free Live TV Channels Worldwide" }) as string;
  const description = t("seo.description", {
    defaultValue: "Watch 10,000+ free TV channels from 179 countries. Browse on an interactive 3D satellite globe.",
  }) as string;
  const path = "/";
  const canonicalUrl = `${SEO_BASE_URL}/${routeLanguage(lang)}`;
  return seoHead({
    lang,
    path,
    title,
    description,
    jsonLd: sitewideJsonLd("home", { lang, title, description, canonicalUrl }),
  });
}

/** "/" is a language-detection stub; it answers with the English home head. */
export function rootHomeHead() {
  return seoHead({
    lang: "en",
    path: "/",
    title: "Carto TV: Free Live TV Channels Worldwide",
    description: "Watch 10,000+ free TV channels from 179 countries. Browse on an interactive 3D satellite globe.",
  });
}

/**
 * Listing pages (watch index, countries, genres, country x genre) are indexed in
 * English only for now: the other languages are machine-assembled copy, and Google
 * should first index one strong version of each page. Visitors can still use them.
 */
function englishOnly(lang: string) {
  return { canonicalLang: "en", noindex: routeLanguage(lang) !== "en" };
}

/** Country x genre pages need this many watchable channels to be indexed. */
export const MIN_INDEXABLE_CHANNELS = 3;

function countryNameFromSlug(slug: string): string {
  return getCountryBySlug(slug)?.name ?? slug.replaceAll("-", " ");
}

function channelNameFromSlug(slug: string): string {
  return slug.replaceAll("-", " ");
}

/** /:lang/watch — the all-countries browse page (fixed wording, as rendered today). */
export function watchIndexHead(lang: string) {
  return seoHead({
    lang,
    path: "/watch",
    title: "Watch Live TV Free Online - All Countries | Carto TV",
    description: "Browse 179 countries and watch free live TV channels online. Select a country to start streaming.",
    ...englishOnly(lang),
  });
}

/** /:lang/watch/:country — long-form copy engine, same wording the page renders. */
export function countryHead(lang: string, countrySlug: string, indexableChannels?: number) {
  const copyLang = resolveCopyLang(lang);
  const countryName = countryNameFromSlug(countrySlug);
  const copy = buildLocalizedCopy({
    lang: copyLang,
    pageType: "country",
    seedKey: `watch/${countrySlug}`,
    vars: { s: countryName, c: countryName, t: "live TV" },
  });
  const base = englishOnly(lang);
  return seoHead({
    lang,
    path: `/watch/${countrySlug}`,
    title: copy.title,
    description: copy.description,
    canonicalLang: base.canonicalLang,
    // A country with no watchable channels is an empty page.
    noindex: base.noindex || indexableChannels === 0,
  });
}

/** /:lang/watch/genre — the genre hub (fixed wording, as rendered today). */
export function genreHubHead(lang: string) {
  return seoHead({
    lang,
    path: "/watch/genre",
    title: "Browse Free TV Channels by Genre | CartoTV",
    description:
      "Browse free live TV channels by genre — news, sports, kids, entertainment, music and movies. Watch instantly, no signup required.",
    ...englishOnly(lang),
  });
}

/** /:lang/watch/genre/:genre — English uses i18n keys, other languages the copy engine. */
export function genreHead(lang: string, genreSlug: string) {
  const genre = getGenreBySlug(genreSlug);
  if (!genre) return genreHubHead(lang);

  const copyLang = resolveCopyLang(lang);
  const seo = getGenreSEO(genre.slug);
  const t = fixedT(lang);
  const localizedGenreName = t(`genrePage.genres.${genre.slug}`, { defaultValue: genre.name }) as string;

  if (copyLang === "en") {
    return seoHead({
      lang,
      path: `/watch/genre/${genre.slug}`,
      title: t(`genrePage.titles.${genre.slug}`, { defaultValue: seo?.title ?? genre.name }) as string,
      description: t(`genrePage.descriptions.${genre.slug}`, {
        defaultValue: seo?.description ?? "",
      }) as string,
      ...englishOnly(lang),
    });
  }

  const copy = buildLocalizedCopy({
    lang: copyLang,
    pageType: "genre",
    seedKey: `watch/genre/${genre.slug}`,
    vars: { s: localizedGenreName, c: worldTerm(copyLang), t: localizedGenreName.toLowerCase() },
  });
  return seoHead({
    lang,
    path: `/watch/genre/${genre.slug}`,
    title: copy.title,
    description: copy.description,
    ...englishOnly(lang),
  });
}

/** /:lang/watch/:country/genre/:genre — country × genre matrix page. */
export function countryGenreHead(
  lang: string,
  countrySlug: string,
  genreSlug: string,
  indexableChannels?: number,
) {
  const genre = getGenreBySlug(genreSlug);
  if (!genre) return countryHead(lang, countrySlug);

  const t = fixedT(lang);
  const localizedGenreName = t(`genrePage.genres.${genre.slug}`, { defaultValue: genre.name }) as string;
  const copyLang = resolveCopyLang(lang);
  const copy = buildLocalizedCopy({
    lang: copyLang,
    pageType: "countryGenre",
    seedKey: `watch/${countrySlug}/genre/${genre.slug}`,
    vars: { s: localizedGenreName, c: countryNameFromSlug(countrySlug), t: localizedGenreName.toLowerCase() },
  });
  return seoHead({
    lang,
    path: `/watch/${countrySlug}/genre/${genre.slug}`,
    title: copy.title,
    description: copy.description,
    canonicalLang: "en",
    noindex:
      englishOnly(lang).noindex ||
      (indexableChannels !== undefined && indexableChannels < MIN_INDEXABLE_CHANNELS),
  });
}

/**
 * /:lang/watch/:country/:channel — channel pages consolidate onto their
 * English URL (canonicalLang="en") and localized duplicates are noindexed.
 * A channel with no facts beyond name, country and category (see hasChannelFacts)
 * is noindexed until iptv-org or Wikidata gives it some.
 */
export function channelHead(
  lang: string,
  countrySlug: string,
  channelSlug: string,
  loaderData?: {
    channels?: { name: string; category?: string; geoBlocked?: boolean; notAlways?: boolean }[];
    details?: { facts: ChannelFacts | null; hasFacts: boolean } | null;
  } | null,
) {
  const ssrChannel = loaderData?.channels?.[0];
  const channelName = ssrChannel?.name ?? channelNameFromSlug(channelSlug);
  const category = ssrChannel?.category;
  const countryName = countryNameFromSlug(countrySlug);
  const copyLang = resolveCopyLang(lang);
  const facts = loaderData?.details?.facts ?? null;

  let title: string;
  let description: string;
  if (copyLang === "en") {
    title = channelPageTitle(channelName);
    description = buildFactsMetaDescription({ name: channelName, countryName, category, facts });
  } else {
    const copy = buildLocalizedCopy({
      lang: copyLang,
      pageType: "channel",
      seedKey: `watch/${countrySlug}/${channelSlug}`,
      vars: { s: channelName, c: countryName, t: (category ?? "live TV").toLowerCase() },
    });
    title = copy.title;
    description = copy.description;
  }

  return seoHead({
    lang,
    path: `/watch/${countrySlug}/${channelSlug}`,
    title,
    description,
    canonicalLang: "en",
    // Geo-blocked and part-time streams fail for most visitors, and a page with no
    // channel-specific facts is a thin duplicate: keep both out of the index.
    noindex:
      copyLang !== "en" ||
      !!ssrChannel?.geoBlocked ||
      !!ssrChannel?.notAlways ||
      !loaderData?.details?.hasFacts,
  });
}

/** /:lang/blog — English-only content: every language canonicalizes to /en/blog. */
export function blogIndexHead(lang: string) {
  return seoHead({
    lang,
    path: "/blog",
    title: "How to Watch Free TV Online: Guides by Country | Carto TV",
    description:
      "Learn how to stream live TV for free without cable. Country-by-country guides to the best free TV channels, news, sports and movies you can watch online.",
    canonicalLang: "en",
    noindex: routeLanguage(lang) !== "en",
  });
}

/** /:lang/blog/:slug — localized post, self-canonical in its own language. */
export function blogPostHead(lang: string, slug: string) {
  const post = getLocalizedPost(slug, routeLanguage(lang));
  if (!post) return blogIndexHead(lang);
  return seoHead({
    lang,
    path: `/blog/${slug}`,
    title: `${post.title} | Carto TV`,
    description: post.description,
    ogType: "article",
    canonicalLang: "en",
    noindex: routeLanguage(lang) !== "en",
  });
}

/** /:lang/authors/:author — visible author bio page; English is canonical. */
export function blogAuthorHead(lang: string, slug: string) {
  const author = getAuthor(slug);
  if (!author) return blogIndexHead(lang);
  const url = `${SEO_BASE_URL}/en/authors/${author.slug}`;
  const posts = blogPosts.filter((p) => (p.authorSlug ?? "") === author.slug);
  return seoHead({
    lang,
    path: `/authors/${author.slug}`,
    title: `${author.name} | Carto TV Blog`,
    description: author.shortBio,
    ogType: "profile",
    canonicalLang: "en",
    noindex: routeLanguage(lang) !== "en",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "ProfilePage",
        url,
        mainEntity: {
          "@type": author.type,
          name: author.name,
          url,
          description: author.shortBio,
          email: author.email,
          ...(author.type === "Organization"
            ? {
                parentOrganization: {
                  "@type": "Organization",
                  name: "Carto TV",
                  url: SEO_BASE_URL,
                },
              }
            : {}),
        },
        hasPart: posts.slice(0, 50).map((p) => ({
          "@type": "BlogPosting",
          headline: p.title,
          url: `${SEO_BASE_URL}/en/blog/${p.slug}`,
          datePublished: p.date,
          dateModified: p.dateModified ?? p.date,
        })),
      },
    ],
  });
}

/** /:lang/tv-guide — tvGuidePage.seoTitle / seoDescription keys. */
export function tvGuideHead(lang: string) {
  const t = fixedT(lang);
  return seoHead({
    lang,
    path: "/tv-guide",
    title: t("tvGuidePage.seoTitle") as string,
    description: t("tvGuidePage.seoDescription") as string,
  });
}

/** /:lang/who-we-are, /terms, /privacy — i18n keys plus their page schemas. */
export function staticPageHead(pageType: "about" | "terms" | "privacy", lang: string) {
  const t = fixedT(lang);
  const keyPrefix = pageType === "about" ? "about" : pageType;
  const title = t(`${keyPrefix}.seo.title`, { defaultValue: "Carto TV" }) as string;
  const description = t(`${keyPrefix}.seo.description`, { defaultValue: "" }) as string;
  const canonicalUrl = `${SEO_BASE_URL}/${routeLanguage(lang)}/${pageType === "about" ? "who-we-are" : pageType}`;
  return seoHead({
    lang,
    path: `/${pageType === "about" ? "who-we-are" : pageType}`,
    title,
    description,
    jsonLd: sitewideJsonLd(pageType, { lang, title, description, canonicalUrl }),
  });
}

/** /:lang/auth — sign-in page stays out of search results. */
export function authHead(lang: string) {
  return seoHead({
    lang,
    path: "/auth",
    title: "Sign in — Carto TV",
    description: "Sign in to Carto TV to save favourites, sync across devices, and access member features.",
    noindex: true,
  });
}
