import { createFileRoute } from "@tanstack/react-router";
import { homeHead } from "@/lib/seo-head";
import Index from "@/pages/Index";

export const Route = createFileRoute("/$lang/")({
  head: ({ params }) => homeHead(params.lang),
  component: Index,
});
