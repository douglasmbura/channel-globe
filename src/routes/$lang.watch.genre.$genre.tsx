import { createFileRoute } from "@tanstack/react-router";
import WatchGenre from "@/pages/WatchGenre";

export const Route = createFileRoute("/$lang/watch/genre/$genre")({
  component: WatchGenre,
});
