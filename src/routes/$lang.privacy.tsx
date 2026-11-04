import { createFileRoute } from "@tanstack/react-router";
import { staticPageHead } from "@/lib/seo-head";
import PrivacyPolicy from "@/pages/PrivacyPolicy";

export const Route = createFileRoute("/$lang/privacy")({
  head: ({ params }) => staticPageHead("privacy", params.lang),
  component: PrivacyPolicy,
});
