import { createFileRoute } from "@tanstack/react-router";
import { blogIndexHead } from "@/lib/seo-head";
import Blog from "@/pages/Blog";

export const Route = createFileRoute("/$lang/blog/")({
  head: ({ params }) => blogIndexHead(params.lang),
  component: Blog,
});
