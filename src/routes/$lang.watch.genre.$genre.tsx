import { createFileRoute } from "@tanstack/react-router";
import { genreHead } from "@/lib/seo-head";
import WatchGenre from "@/pages/WatchGenre";

export const Route = createFileRoute("/$lang/watch/genre/$genre")({
  head: ({ params }) => genreHead(params.lang, params.genre),
  component: WatchGenre,
});
