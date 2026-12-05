import { useParams, Link, Navigate } from "@/lib/router-compat";
import { ArrowLeft, Mail, Users } from "lucide-react";
import { SideMenu } from "@/components/UI/SideMenu";
import { getAllPosts } from "@/data/blog/posts";
import { getAuthor } from "@/data/blog/authors";

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

const BlogAuthor = () => {
  const { lang, author: authorSlug } = useParams();
  const language = typeof lang === "string" ? lang : "en";
  const author = getAuthor(authorSlug);

  if (!author) {
    return <Navigate to={`/${language}/blog`} replace />;
  }

  const posts = getAllPosts().filter((p) => p.authorSlug === author.slug);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SideMenu />
      <main className="max-w-3xl mx-auto px-4 py-20">
        <Link
          to={`/${language}/blog`}
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Blog
        </Link>

        <header className="mb-10 flex items-start gap-4">
          <div className="shrink-0 w-14 h-14 rounded-full bg-secondary flex items-center justify-center">
            <Users className="w-7 h-7 text-primary" />
          </div>
          <div>
            <p className="text-sm uppercase tracking-wide text-muted-foreground mb-1">
              Author
            </p>
            <h1 className="text-3xl md:text-4xl font-bold text-foreground leading-tight">
              {author.name}
            </h1>
            <p className="mt-3 text-muted-foreground">{author.shortBio}</p>
          </div>
        </header>

        <section className="mb-10">
          <h2 className="text-2xl font-semibold text-foreground mb-4">
            About us
          </h2>
          {author.bio.map((para) => (
            <p
              key={para}
              className="text-muted-foreground leading-relaxed mb-4"
            >
              {para}
            </p>
          ))}
          <p className="text-muted-foreground leading-relaxed mb-4">
            Read more on our{" "}
            <Link
              to={`/${language}/who-we-are`}
              className="text-primary hover:underline"
            >
              Who We Are
            </Link>{" "}
            page.
          </p>
          <a
            href={`mailto:${author.email}`}
            className="inline-flex items-center gap-2 text-primary hover:underline"
          >
            <Mail className="w-4 h-4" />
            {author.email}
          </a>
        </section>

        <section className="mb-10">
          <h2 className="text-2xl font-semibold text-foreground mb-4">
            How we research and check our guides
          </h2>
          <ul className="list-disc pl-6 space-y-3">
            {author.method.map((item) => (
              <li key={item} className="text-muted-foreground leading-relaxed">
                {item}
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold text-foreground mb-4">
            Articles by {author.name} ({posts.length})
          </h2>
          <ul className="space-y-3">
            {posts.map((p) => (
              <li key={p.slug}>
                <Link
                  to={`/${language}/blog/${p.slug}`}
                  className="text-primary hover:underline font-medium"
                >
                  {p.title}
                </Link>
                <span className="block text-sm text-muted-foreground">
                  {p.dateModified && p.dateModified !== p.date
                    ? `Updated ${formatDate(p.dateModified)}`
                    : formatDate(p.date)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
};

export default BlogAuthor;
