import { createFileRoute } from "@tanstack/react-router";
import WhoWeAre from "@/pages/WhoWeAre";

export const Route = createFileRoute("/$lang/who-we-are")({
  component: WhoWeAre,
});
