import { createFileRoute } from "@tanstack/react-router";
import { rootHomeHead } from "@/lib/seo-head";
import { RootRedirect } from "@/components/LangRedirect";

export const Route = createFileRoute("/")({
  head: () => rootHomeHead(),
  component: RootRedirect,
});
