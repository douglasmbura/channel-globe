import { createFileRoute } from "@tanstack/react-router";
import { RootRedirect } from "@/components/LangRedirect";

export const Route = createFileRoute("/")({
  component: RootRedirect,
});
