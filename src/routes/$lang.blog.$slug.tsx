import { createFileRoute } from "@tanstack/react-router";
import BlogPost from "@/pages/BlogPost";
import { getLocalizedPost, getTranslatedLanguages } from "@/data/blog/posts";
import { languages } from "@/i18n/config";

const baseUrl = "https://www.cartotv.com";

export const Route = createFileRoute("/$lang/blog/$slug")({
  head: ({ params }) => {
    const lang = languages.some((item) => item.code === params.lang)
      ? params.lang
      : "en";
    const post = getLocalizedPost(params.slug, lang);
    if (!post)
      return { meta: [{ name: "robots", content: "noindex, follow" }] };
    const path = `/blog/${post.slug}`;
    const translatedLanguages = getTranslatedLanguages(params.slug);
    const canonical = `${baseUrl}/${lang}${path}`;
    return {
      meta: [
        { title: `${post.title} | Carto TV` },
        { name: "description", content: post.description },
        { name: "robots", content: "index, follow, max-image-preview:large" },
        { property: "og:type", content: "article" },
        { property: "og:title", content: `${post.title} | Carto TV` },
        { property: "og:description", content: post.description },
        { property: "og:url", content: canonical },
        { property: "og:locale", content: lang },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: `${post.title} | Carto TV` },
        { name: "twitter:description", content: post.description },
        { name: "twitter:url", content: canonical },
      ],
      links: [
        { rel: "canonical", href: canonical },
        ...languages
          .filter((item) => translatedLanguages.includes(item.code))
          .map((item) => ({
            rel: "alternate",
            hrefLang: item.code,
            href: `${baseUrl}/${item.code}${path}`,
          })),
        {
          rel: "alternate",
          hrefLang: "x-default",
          href: `${baseUrl}/en${path}`,
        },
      ],
    };
  },
  component: BlogPost,
});
