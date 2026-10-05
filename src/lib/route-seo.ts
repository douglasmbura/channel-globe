import { getCountryBySlug } from "@/utils/countrySlug";
import { blogPosts, getPostBySlug } from "@/data/blog/posts";
import { toChannelSlug } from "@/utils/channelSlug";
import { countries } from "@/data/countries";

export const SEO_LANGUAGES = ["en", "es", "fr", "de", "pt", "ar", "zh", "hi", "sw", "id", "ru"] as const;
const BASE_URL = "https://www.cartotv.com";

const labels: Record<string, { watch: string; live: string; from: string; blog: string }> = {
  en: { watch: "Watch", live: "Live TV", from: "from", blog: "Blog" },
  es: { watch: "Ver", live: "TV en directo", from: "de", blog: "Blog" },
  fr: { watch: "Regarder", live: "TV en direct", from: "de", blog: "Blog" },
  de: { watch: "Live", live: "Fernsehen", from: "aus", blog: "Blog" },
  pt: { watch: "Assistir", live: "TV ao vivo", from: "de", blog: "Blog" },
  ar: { watch: "شاهد", live: "البث التلفزيوني المباشر", from: "من", blog: "المدونة" },
  zh: { watch: "观看", live: "直播电视", from: "来自", blog: "博客" },
  hi: { watch: "देखें", live: "लाइव टीवी", from: "से", blog: "ब्लॉग" },
  sw: { watch: "Tazama", live: "TV ya moja kwa moja", from: "kutoka", blog: "Blogu" },
  id: { watch: "Tonton", live: "TV langsung", from: "dari", blog: "Blog" },
  ru: { watch: "Смотреть", live: "Прямой эфир", from: "из", blog: "Блог" },
};

export function routeLanguage(lang?: string): string {
  return lang && SEO_LANGUAGES.includes(lang as (typeof SEO_LANGUAGES)[number]) ? lang : "en";
}

export function localizedChannelMetadata(lang: string, countrySlug: string, channelSlug: string) {
  const country = getCountryBySlug(countrySlug);
  const channel = (country as { channels?: { name: string }[] } | undefined)?.channels?.find((item) => toChannelSlug(item.name) === channelSlug);
  const countryName = country?.name ?? countrySlug.replaceAll("-", " ");
  const channelName = channel?.name ?? channelSlug.replaceAll("-", " ");
  const copy = labels[routeLanguage(lang)] ?? labels.en;
  const path = `/watch/${countrySlug}/${channelSlug}`;
  return {
    title: `${copy.watch} ${channelName} ${copy.live} ${copy.from} ${countryName} | Carto TV`,
    description: `${copy.watch} ${channelName} ${copy.live} ${copy.from} ${countryName}. Free streaming on Carto TV, with no registration required.`,
    path,
  };
}

export function localizedBlogMetadata(lang: string, slug: string) {
  const post = getPostBySlug(slug);
  if (!post) return null;
  const copy = labels[routeLanguage(lang)] ?? labels.en;
  const title = lang === "en" ? post.title : `${copy.blog}: ${post.title}`;
  const description = lang === "en"
    ? post.description
    : `${copy.watch} ${post.title.toLowerCase()} — ${post.description}`;
  return { post, title: `${title} | Carto TV`, description, path: `/blog/${slug}` };
}

export function localizedBlogAlternates(slug: string) {
  return SEO_LANGUAGES.map((lang) => ({ lang, href: `${BASE_URL}/${lang}/blog/${slug}` }));
}

export function localizedAlternates(path: string) {
  return SEO_LANGUAGES.map((lang) => ({ lang, href: `${BASE_URL}/${lang}${path}` }));
}

export function channelExists(countrySlug: string, channelSlug: string) {
  const country = countries.find((item) => item.name.toLowerCase().replaceAll(" ", "-") === countrySlug);
  return Boolean((country as { channels?: { name: string }[] } | undefined)?.channels?.some((item) => toChannelSlug(item.name) === channelSlug));
}

export { BASE_URL, blogPosts };

export function seoHead(title: string, description: string, path: string, lang: string, type = "website") {
  const canonical = `${BASE_URL}/${routeLanguage(lang)}${path}`;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "index, follow, max-image-preview:large" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: type },
      { property: "og:url", content: canonical },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
    ],
    links: [
      { rel: "canonical", href: canonical },
      ...localizedAlternates(path).map(({ lang: alternateLang, href }) => ({ rel: "alternate", href, hrefLang: alternateLang })),
      { rel: "alternate", href: `${BASE_URL}/en${path}`, hrefLang: "x-default" },
    ],
  };
}

export function blogHead(lang: string, slug: string) {
  const metadata = localizedBlogMetadata(lang, slug);
  if (!metadata) return seoHead("Blog | Carto TV", "Live TV guides and streaming advice from Carto TV.", "/blog", lang);
  return seoHead(metadata.title, metadata.description, metadata.path, lang, "article");
}

export function channelHead(lang: string, countrySlug: string, channelSlug: string) {
  const metadata = localizedChannelMetadata(lang, countrySlug, channelSlug);
  return seoHead(metadata.title, metadata.description, metadata.path, lang);
}

export function blogIndexHead(lang: string) {
  const copy = labels[routeLanguage(lang)] ?? labels.en;
  return seoHead(`${copy.blog} | Carto TV`, "Guides to free live TV channels, streaming, and international television.", "/blog", lang);
}

export function languageBlogPosts(lang: string) {
  return blogPosts.map((post) => ({ ...post, ...localizedBlogMetadata(lang, post.slug) }));
}

export function blogPostPaths() {
  return blogPosts.map((post) => post.slug);
}

export { BASE_URL as SEO_BASE_URL };

export function countryPath(countrySlug: string) {
  return `/watch/${countrySlug}`;
}

export function channelPath(countrySlug: string, channelSlug: string) {
  return `/watch/${countrySlug}/${channelSlug}`;
}

export function countryNameFromSlug(slug: string) {
  return getCountryBySlug(slug)?.name ?? slug.replaceAll("-", " ");
}

export function channelNameFromSlug(countrySlug: string, slug: string) {
  return (getCountryBySlug(countrySlug) as { channels?: { name: string }[] } | undefined)?.channels?.find((channel) => toChannelSlug(channel.name) === slug)?.name ?? slug.replaceAll("-", " ");
}
