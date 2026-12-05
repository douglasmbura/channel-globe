import { createFileRoute } from "@tanstack/react-router";
import { blogAuthorHead } from "@/lib/seo-head";
import BlogAuthor from "@/pages/BlogAuthor";

export const Route = createFileRoute("/$lang/authors/$author")({
  head: ({ params }) => blogAuthorHead(params.lang, params.author),
  component: BlogAuthor,
});
