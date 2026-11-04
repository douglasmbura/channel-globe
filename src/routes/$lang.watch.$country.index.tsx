import { createFileRoute } from "@tanstack/react-router";
import { countryHead } from "@/lib/seo-head";
import WatchCountry from "@/pages/WatchCountry";

export const Route = createFileRoute("/$lang/watch/$country/")({
  head: ({ params }) => countryHead(params.lang, params.country),
  component: WatchCountry,
});
