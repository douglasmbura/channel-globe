import { createFileRoute } from "@tanstack/react-router";
import { authHead } from "@/lib/seo-head";
import Auth from "@/pages/Auth";

export const Route = createFileRoute("/$lang/auth")({
  head: ({ params }) => authHead(params.lang),
  component: Auth,
});
