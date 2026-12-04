import { createFileRoute, notFound } from "@tanstack/react-router";
import { LanguageWrapper } from "@/components/Layout/LanguageWrapper";
import { SEO_LANGUAGES } from "@/lib/seo-head";

export const Route = createFileRoute("/$lang")({
  // Unknown language prefixes (e.g. /xx/watch/kenya) are real 404s, not duplicates.
  beforeLoad: ({ params }) => {
    if (!(SEO_LANGUAGES as readonly string[]).includes(params.lang)) throw notFound();
  },
  component: LanguageWrapper,
});
