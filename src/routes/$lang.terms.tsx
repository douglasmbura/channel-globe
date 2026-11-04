import { createFileRoute } from "@tanstack/react-router";
import { staticPageHead } from "@/lib/seo-head";
import TermsOfService from "@/pages/TermsOfService";

export const Route = createFileRoute("/$lang/terms")({
  head: ({ params }) => staticPageHead("terms", params.lang),
  component: TermsOfService,
});
