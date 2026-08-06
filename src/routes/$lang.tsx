import { createFileRoute } from "@tanstack/react-router";
import { LanguageWrapper } from "@/components/Layout/LanguageWrapper";

export const Route = createFileRoute("/$lang")({
  component: LanguageWrapper,
});
