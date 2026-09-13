import { createFileRoute } from "@tanstack/react-router";
import TvGuide from "@/pages/TvGuide";

export const Route = createFileRoute("/$lang/tv-guide")({
  component: TvGuide,
});
