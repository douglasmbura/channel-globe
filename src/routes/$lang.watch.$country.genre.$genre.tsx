import { createFileRoute } from "@tanstack/react-router";
import { countryGenreHead } from "@/lib/seo-head";
import WatchCountryGenre from "@/pages/WatchCountryGenre";

export const Route = createFileRoute("/$lang/watch/$country/genre/$genre")({
  head: ({ params }) => countryGenreHead(params.lang, params.country, params.genre),
  component: WatchCountryGenre,
});
