import { createFileRoute } from "@tanstack/react-router";
import { LegacyRedirect } from "@/components/LangRedirect";

export const Route = createFileRoute("/terms")({
  component: () => <LegacyRedirect to="/terms" />,
});
