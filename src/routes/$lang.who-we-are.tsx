import { createFileRoute } from "@tanstack/react-router";
import { staticPageHead } from "@/lib/seo-head";
import WhoWeAre from "@/pages/WhoWeAre";

export const Route = createFileRoute("/$lang/who-we-are")({
  head: ({ params }) => staticPageHead("about", params.lang),
  component: WhoWeAre,
});
