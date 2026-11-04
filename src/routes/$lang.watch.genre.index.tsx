import { createFileRoute } from "@tanstack/react-router";
import { genreHubHead } from "@/lib/seo-head";
import WatchGenre from "@/pages/WatchGenre";

export const Route = createFileRoute("/$lang/watch/genre/")({
  head: ({ params }) => genreHubHead(params.lang),
  component: WatchGenre,
});
