import { createFileRoute } from "@tanstack/react-router";
import WatchChannel from "@/pages/WatchChannel";

// Title, description, canonical and hreflang are rendered once by SEOHead in the page.
export const Route = createFileRoute("/$lang/watch/$country/$channel")({
  component: WatchChannel,
});
