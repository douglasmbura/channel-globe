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
      meta: [{ name: "robots", content: "index, follow, max-image-preview:large" }],
          };
  },
  component: BlogPost,
});
