import { createFileRoute } from "@tanstack/react-router";
import BlogPost from "@/pages/BlogPost";

export const Route = createFileRoute("/$lang/blog/$slug")({
  component: BlogPost,
});
