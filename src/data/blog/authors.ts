/**
 * Blog authors. Each author has a visible bio page at /:lang/authors/:slug, linked
 * from every post they wrote. Bios only state facts the site already publishes
 * (see the Who We Are page): no invented names, titles or credentials.
 */
export interface BlogAuthor {
  slug: string;
  name: string;
  /** schema.org type used in BlogPosting JSON-LD and on the bio page. */
  type: "Organization" | "Person";
  /** One line shown under posts. */
  shortBio: string;
  /** Paragraphs for the bio page. */
  bio: string[];
  /** How guides are researched and checked, shown on the bio page. */
  method: string[];
  email: string;
}

export const DEFAULT_AUTHOR_SLUG = "cartotv-editorial";

export const blogAuthors: BlogAuthor[] = [
  {
    slug: DEFAULT_AUTHOR_SLUG,
    name: "CartoTV Editorial Team",
    type: "Organization",
    shortBio:
      "The team behind CartoTV, built by Geo-Appsmith. We write the channel guides and country lists on this blog and check every fact against an official or reliable source.",
    bio: [
      "CartoTV is built by Geo-Appsmith, a location-services consulting company with a team of GIS developers and engineers. The same team runs the CartoTV catalogue of free live TV channels and writes this blog.",
      "Our guides cover how to watch specific channels for free and which channels each country has in our catalogue. They are written for people who want to follow news, sport and entertainment from another country, or from home while abroad.",
    ],
    method: [
      "Every channel we link to is in the CartoTV catalogue, which is built from the public iptv-org playlists. A channel page is only linked from a guide if the stream is on air 24/7, is not geo-blocked, and the page has verifiable facts such as an owner, launch year or official website.",
      "Facts about channels, programmes and schedules come from the broadcaster's own website or documents, regulators, or reliable publications, and each one is linked where it is used. If we cannot find a source for something, such as a programme time, we leave it out rather than guess.",
      "We say which streams come from a broadcaster's own servers and which are relayed by third parties, and we point to the official free way to watch where one exists.",
      "Each guide shows the date it was last checked. Schedules and streams change often, so we re-check guides and update the date when we do.",
    ],
    email: "hello@cartotv.com",
  },
];

export function getAuthor(slug: string | undefined): BlogAuthor | undefined {
  return blogAuthors.find((a) => a.slug === (slug ?? DEFAULT_AUTHOR_SLUG));
}

export const authorPath = (lang: string, slug: string = DEFAULT_AUTHOR_SLUG) =>
  `/${lang}/authors/${slug}`;
