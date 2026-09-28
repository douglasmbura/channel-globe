import { useParams, Link, Navigate } from "@/lib/router-compat";
import { useTranslation } from "react-i18next";
import { getLocalizedPost } from "@/data/blog/posts";
import { SEOHead } from "@/components/SEO/SEOHead";
import { Calendar, Clock, ArrowLeft, User } from "lucide-react";
import { SideMenu } from "@/components/UI/SideMenu";
import { GoogleAd } from "@/components/GoogleAd";

const BlogPost = () => {
  const { lang, slug } = useParams();
  const { t } = useTranslation();
  const post = slug
    ? getLocalizedPost(slug, typeof lang === "string" ? lang : "en")
    : undefined;

  if (!post) {
    return <Navigate to={`/${lang}/blog`} replace />;
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    author: { "@type": "Organization", name: post.author },
    publisher: {
      "@type": "Organization",
      name: "Carto TV",
      url: "https://cartotv.com",
    },
    mainEntityOfPage: `https://cartotv.com/${lang}/blog/${post.slug}`,
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SEOHead
        defaultTitle={`${post.title} | Carto TV`}
        defaultDescription={post.description}
        ogType="article"
      />
      <SideMenu />

      <article className="max-w-3xl mx-auto px-4 py-20">
        {/* Navigation */}
        <Link
          to={`/${lang}/blog`}
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Blog
        </Link>

        {/* Article Header */}
        <header className="mb-10">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4 leading-tight">
            {post.title}
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <User className="w-4 h-4" />
              {post.author}
            </span>
            <span className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4" />
              {new Date(post.date).toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              {post.readingTime} min read
            </span>
          </div>
        </header>

        {/* Article Content */}
        <div
          className="prose prose-invert prose-lg max-w-none
            prose-headings:text-foreground prose-headings:font-semibold
            prose-h2:text-2xl prose-h2:mt-10 prose-h2:mb-4
            prose-p:text-muted-foreground prose-p:leading-relaxed
            prose-li:text-muted-foreground
            prose-strong:text-foreground
            prose-a:text-primary prose-a:no-underline hover:prose-a:underline
            prose-ul:my-4 prose-ol:my-4"
          dangerouslySetInnerHTML={{ __html: post.content }}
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

        {/* CTA */}
        <div className="mt-12 p-6 rounded-xl bg-card border border-border text-center">
          <h3 className="text-xl font-semibold text-foreground mb-2">
            Ready to start watching?
          </h3>
          <p className="text-muted-foreground mb-4">
            Explore 10,000+ free TV channels from 179 countries on our
            interactive 3D globe.
          </p>
          <Link
            to={`/${lang}`}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90 transition-opacity"
          >
            Launch Carto TV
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
