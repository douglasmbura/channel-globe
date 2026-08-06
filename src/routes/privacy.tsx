import { createFileRoute } from "@tanstack/react-router";
import { LegacyRedirect } from "@/components/LangRedirect";

export const Route = createFileRoute("/privacy")({
  component: () => <LegacyRedirect to="/privacy" />,
});
