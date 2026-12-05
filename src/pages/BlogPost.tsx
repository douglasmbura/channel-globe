import { useEffect } from "react";
import { useParams, Link, Navigate } from "@/lib/router-compat";
import { useTranslation } from "react-i18next";
import { getLocalizedPost } from "@/data/blog/posts";
import { Calendar, Clock, ArrowLeft, User } from "lucide-react";
import { SideMenu } from "@/components/UI/SideMenu";
import { GoogleAd } from "@/components/GoogleAd";
import { getAuthor, authorPath } from "@/data/blog/authors";

/** Plain text of an HTML fragment, for heading ids and the contents list. */
const textOf = (html: string) =>
  html
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&rsquo;/g, "’")
    .replace(/&quot;/g, '"')
    .trim();

/** Gives every <h2> an id and returns the list of sections for "On this page". */
function withSectionIds(html: string) {
  const sections: { id: string; title: string }[] = [];
  const used = new Set<string>();
  const out = html.replace(/<h2>([\s\S]*?)<\/h2>/g, (_m, inner: string) => {
    const title = textOf(inner);
    const base =
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "")
        .slice(0, 60) || "section";
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    sections.push({ id, title });
    return `<h2 id="${id}">${inner}</h2>`;
  });
  return { html: out, sections };
}

const BlogPost = () => {
  const { lang, slug } = useParams();
  const language = typeof lang === "string" ? lang : "en";
  const { t, i18n } = useTranslation();
  const localizedT = i18n.getFixedT(language);
  useEffect(() => {
    if (i18n.language !== language) void i18n.changeLanguage(language);
  }, [i18n, language]);
  const labels = {
    back: { en: "Back to Blog", es: "Volver al blog", hi: "ब्लॉग पर वापस जाएं" }[language] ?? "Back to Blog",
    ready: { en: "Ready to start watching?", es: "¿Listo para empezar a ver?", hi: "देखना शुरू करने के लिए तैयार हैं?" }[language] ?? "Ready to start watching?",
    explore: { en: "Explore 10,000+ free TV channels from 179 countries on our interactive 3D globe.", es: "Explora más de 10.000 canales de televisión gratuitos de 179 países en nuestro globo 3D interactivo.", hi: "हमारे इंटरैक्टिव 3D ग्लोब पर 179 देशों के 10,000 से अधिक मुफ्त टीवी चैनल देखें।" }[language] ?? "Explore 10,000+ free TV channels from 179 countries on our interactive 3D globe.",
    launch: { en: "Launch Carto TV", es: "Abrir Carto TV", hi: "Carto TV खोलें" }[language] ?? "Launch Carto TV",
  };
  const post = slug
    ? getLocalizedPost(slug, language)
    : undefined;

  if (!post) {
    return <Navigate to={`/${lang}/blog`} replace />;
  }

  const author = getAuthor(post.authorSlug);
  const { html: contentHtml, sections } = withSectionIds(post.content);
  const tocLabel =
    {
      es: "En esta página",
      fr: "Sur cette page",
      de: "Auf dieser Seite",
      hi: "इस पेज पर",
    }[language] ?? "On this page";
  const authorUrl = author
    ? `https://cartotv.com${authorPath("en", author.slug)}`
    : undefined;
  const fmt = (iso: string) =>
    new Date(iso).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    dateModified: post.dateModified ?? post.date,
    author: {
      "@type": author?.type ?? "Organization",
      name: author?.name ?? post.author,
      ...(authorUrl ? { url: authorUrl } : {}),
    },
    publisher: {
      "@type": "Organization",
      name: "Carto TV",
      url: "https://cartotv.com",
    },
    mainEntityOfPage: `https://cartotv.com/en/blog/${post.slug}`,
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SideMenu />

      <article className="max-w-3xl mx-auto px-4 py-20">
        {/* Navigation */}
        <Link
          to={`/${lang}/blog`}
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          {labels.back}
        </Link>

        {/* Article Header */}
        <header className="mb-10 pb-8 border-b border-border">
          <h1 className="font-display text-3xl md:text-5xl font-bold text-foreground mb-5 leading-[1.15] tracking-tight">
            {post.title}
          </h1>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-300">
            <span className="flex items-center gap-1.5">
              <User className="w-4 h-4 text-slate-400" aria-hidden="true" />
              {author ? (
                <Link
                  to={authorPath(language, author.slug)}
                  rel="author"
                  className="font-medium text-cyan-300 hover:text-cyan-200 hover:underline underline-offset-4"
                >
                  {author.name}
                </Link>
              ) : (
                post.author
              )}
            </span>
            <span className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-slate-400" aria-hidden="true" />
              <time dateTime={post.date}>{fmt(post.date)}</time>
            </span>
            {post.dateModified && post.dateModified !== post.date && (
              <span className="flex items-center gap-1.5">
                Updated{" "}
                <time dateTime={post.dateModified}>
                  {fmt(post.dateModified)}
                </time>
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-slate-400" aria-hidden="true" />
              {post.readingTime} min read
            </span>
          </div>
        </header>

        {/* Contents, for posts long enough to need it */}
        {sections.length >= 4 && (
          <nav className="blog-toc" aria-label={tocLabel}>
            <p className="font-display text-sm font-semibold uppercase tracking-wide text-slate-200">
              {tocLabel}
            </p>
            <ol>
              {sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`}>{s.title}</a>
                </li>
              ))}
            </ol>
          </nav>
        )}

        {/* Article Content */}
        <div
          className="blog-article"
          dangerouslySetInnerHTML={{ __html: contentHtml }}
        />

        {/* Tags */}
        <div className="mt-12 pt-8 border-t border-border">
          <div className="flex flex-wrap gap-2">
            {post.tags.map((tag) => (
              <span
                key={tag}
                className="px-3 py-1 rounded-full bg-secondary text-sm text-muted-foreground"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Author box */}
        {author && (
          <aside
            className="mt-12 p-6 rounded-xl bg-card border border-border"
            aria-label="About the author"
          >
            <p className="text-sm uppercase tracking-wide text-muted-foreground mb-1">
              Written by
            </p>
            <Link
              to={authorPath(language, author.slug)}
              rel="author"
              className="text-lg font-semibold text-foreground hover:text-primary hover:underline"
            >
              {author.name}
            </Link>
            <p className="mt-2 text-muted-foreground">{author.shortBio}</p>
            <Link
              to={authorPath(language, author.slug)}
              className="mt-3 inline-block text-primary hover:underline"
            >
              About the author and how we check our guides
            </Link>
          </aside>
        )}

        {/* CTA */}
        <div className="mt-12 p-6 rounded-xl bg-card border border-border text-center">
          <h3 className="text-xl font-semibold text-foreground mb-2">
            {labels.ready}
          </h3>
          <p className="text-muted-foreground mb-4">
            {labels.explore}
          </p>
          <Link
            to={`/${lang}`}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90 transition-opacity"
          >
            {labels.launch}
          </Link>
        </div>

        <GoogleAd />
      </article>

      {/* JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </div>
  );
};

export default BlogPost;
