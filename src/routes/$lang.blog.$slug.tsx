import { createFileRoute } from "@tanstack/react-router";
import BlogPost from "@/pages/BlogPost";

// Title, description, canonical and hreflang are rendered once by SEOHead in the page.
export const Route = createFileRoute("/$lang/blog/$slug")({
  component: BlogPost,
});
