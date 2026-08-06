import { createFileRoute } from "@tanstack/react-router";
import WatchCountry from "@/pages/WatchCountry";

export const Route = createFileRoute("/$lang/watch/$country/")({
  component: WatchCountry,
});
