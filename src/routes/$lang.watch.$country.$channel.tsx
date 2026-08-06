import { createFileRoute } from "@tanstack/react-router";
import WatchChannel from "@/pages/WatchChannel";

export const Route = createFileRoute("/$lang/watch/$country/$channel")({
  component: WatchChannel,
});
