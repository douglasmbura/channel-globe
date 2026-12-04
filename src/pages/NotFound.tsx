import { Link } from "@/lib/router-compat";

/** Rendered with HTTP 404 for unknown URLs (unknown channel, country, genre or language). */
const NotFound = () => (
  <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
    <div className="text-center px-4">
      <title>Page not found | CartoTV</title>
      <meta name="robots" content="noindex" />
      <h1 className="mb-4 text-4xl font-bold">Page not found</h1>
      <p className="mb-6 text-muted-foreground">
        This page doesn&apos;t exist, or the channel is no longer available.
      </p>
      <nav className="flex flex-wrap justify-center gap-4 text-primary">
        <Link to="/en" className="underline">Home</Link>
        <Link to="/en/watch" className="underline">Browse countries</Link>
        <Link to="/en/watch/genre" className="underline">Browse genres</Link>
      </nav>
    </div>
  </div>
);

export default NotFound;
