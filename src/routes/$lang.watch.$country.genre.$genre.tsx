import { createFileRoute } from "@tanstack/react-router";
import WatchCountryGenre from "@/pages/WatchCountryGenre";

export const Route = createFileRoute("/$lang/watch/$country/genre/$genre")({
  component: WatchCountryGenre,
});
