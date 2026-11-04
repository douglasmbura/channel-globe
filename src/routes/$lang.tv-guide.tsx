import { createFileRoute } from "@tanstack/react-router";
import { tvGuideHead } from "@/lib/seo-head";
import TvGuide from "@/pages/TvGuide";

export const Route = createFileRoute("/$lang/tv-guide")({
  head: ({ params }) => tvGuideHead(params.lang),
  component: TvGuide,
});
