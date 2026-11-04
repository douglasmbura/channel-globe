import { createFileRoute } from "@tanstack/react-router";
import { watchIndexHead } from "@/lib/seo-head";
import WatchCountry from "@/pages/WatchCountry";

export const Route = createFileRoute("/$lang/watch/")({
  head: ({ params }) => watchIndexHead(params.lang),
  component: WatchCountry,
});
