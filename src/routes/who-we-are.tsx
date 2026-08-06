import { createFileRoute } from "@tanstack/react-router";
import { LegacyRedirect } from "@/components/LangRedirect";

export const Route = createFileRoute("/who-we-are")({
  component: () => <LegacyRedirect to="/who-we-are" />,
});
