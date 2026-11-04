import { createFileRoute } from "@tanstack/react-router";
import { blogPostHead } from "@/lib/seo-head";
import BlogPost from "@/pages/BlogPost";

export const Route = createFileRoute("/$lang/blog/$slug")({
  head: ({ params }) => blogPostHead(params.lang, params.slug),
  component: BlogPost,
});
