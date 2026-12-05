import { useState, useMemo } from 'react';
import { useParams, useNavigate, Link, Navigate } from '@/lib/router-compat';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Tv, Search, Play, Loader2, ChevronRight, Newspaper, Trophy, Baby, Sparkles, Music, Film } from 'lucide-react';
import { getCountryBySlug } from '@/utils/countrySlug';
import { Channel } from '@/data/countries';
import { useLoaderData } from '@tanstack/react-router';
import { GENRES, getGenreBySlug, matchesGenre } from '@/data/genres';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Toaster } from '@/components/ui/toaster';
import { GoogleAd } from '@/components/GoogleAd';
import { buildLocalizedCopy, buildLocalizedHeading, resolveCopyLang } from '@/utils/localizedCopy';

const NO_CHANNELS: never[] = [];

const GENRE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  news: Newspaper, sports: Trophy, kids: Baby,
  entertainment: Sparkles, music: Music, movies: Film,
};

const WatchCountryGenre = () => {
  const { lang, country: countrySlug, genre: genreSlug } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const countryData = countrySlug ? getCountryBySlug(countrySlug) : undefined;
  const genre = genreSlug ? getGenreBySlug(genreSlug) : undefined;

  // Channels (already filtered to this genre) come from the route loader.
  const loaderData = useLoaderData({ strict: false }) as { channels?: Channel[] } | undefined;
  const channels = loaderData?.channels ?? NO_CHANNELS;
  const loading = false;
  const [searchQuery, setSearchQuery] = useState('');

  const genreChannels = useMemo(() => {
    if (!genre) return [];
    return channels.filter(ch => matchesGenre(ch.category, genre));
  }, [channels, genre]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return q ? genreChannels.filter(ch => ch.name.toLowerCase().includes(q)) : genreChannels;
  }, [genreChannels, searchQuery]);

  if (!countryData) return <Navigate to={`/${lang}/watch`} replace />;
  if (genreSlug && !genre) return <Navigate to={`/${lang}/watch/${countrySlug}`} replace />;
  if (!genre) return <Navigate to={`/${lang}/watch/${countrySlug}`} replace />;

  const localizedGenreName = t(`genrePage.genres.${genre.slug}`, { defaultValue: genre.name });
  const copyLang = resolveCopyLang(lang);
  const matrixCopy = buildLocalizedCopy({
    lang: copyLang,
    pageType: 'countryGenre',
    seedKey: `watch/${countrySlug}/genre/${genre.slug}`,
    vars: {
      s: localizedGenreName,
      c: countryData.name,
      t: localizedGenreName.toLowerCase(),
      n: genreChannels.length,
    },
  });
  const matrixH1 = buildLocalizedHeading({
    lang: copyLang,
    pageType: 'countryGenre',
    vars: { s: localizedGenreName, c: countryData.name, t: localizedGenreName.toLowerCase() },
  });
  const title = matrixCopy.title;
  const description = matrixCopy.description;
  const canonicalUrl = `https://cartotv.com/${lang || 'en'}/watch/${countrySlug}/genre/${genre.slug}`;
  const Icon = GENRE_ICONS[genre.slug] || Tv;

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": `https://cartotv.com/${lang}` },
        { "@type": "ListItem", "position": 2, "name": "Watch", "item": `https://cartotv.com/${lang}/watch` },
        { "@type": "ListItem", "position": 3, "name": countryData.name, "item": `https://cartotv.com/${lang}/watch/${countrySlug}` },
        { "@type": "ListItem", "position": 4, "name": genre.name, "item": canonicalUrl },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "name": `${genre.name} TV Channels from ${countryData.name}`,
      "description": description,
      "url": canonicalUrl,
      "inLanguage": lang || 'en',
      "genre": genre.name,
      "about": { "@type": "Country", "name": countryData.name },
      "isPartOf": { "@type": "WebSite", "name": "Carto TV", "url": "https://cartotv.com" },
      "mainEntity": {
        "@type": "ItemList",
        "numberOfItems": genreChannels.length,
        "itemListElement": genreChannels.slice(0, 50).map((ch, i) => ({
          "@type": "ListItem",
          "position": i + 1,
          "url": `https://cartotv.com/${lang}/watch/${countrySlug}/${ch.slug}`,
          "name": ch.name,
        })),
      },
    },
  ];


  return (
    <div className="min-h-screen bg-background text-foreground">
      {jsonLd.map((schema, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}



      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1 text-sm text-slate-400 mb-5 flex-wrap" aria-label="Breadcrumb">
          <Link to={`/${lang}`} className="hover:text-cyan-200 hover:underline underline-offset-4">Home</Link>
          <ChevronRight className="w-3 h-3" />
          <Link to={`/${lang}/watch`} className="hover:text-cyan-200 hover:underline underline-offset-4">Watch</Link>
          <ChevronRight className="w-3 h-3" />
          <Link to={`/${lang}/watch/${countrySlug}`} className="hover:text-cyan-200 hover:underline underline-offset-4 flex items-center gap-1">
            <img src={countryData.flag} alt="" className="w-4 h-3 object-cover rounded-sm" />
            {countryData.name}
          </Link>
          <ChevronRight className="w-3 h-3" />
          <span className="text-slate-200" aria-current="page">{localizedGenreName}</span>
        </nav>

        {/* Header */}
        <div className="flex items-start gap-3 mb-8 pb-6 border-b border-border">
          <Button variant="ghost" size="icon" className="mt-1 flex-shrink-0" aria-label="Back" onClick={() => navigate(`/${lang}/watch/${countrySlug}`)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="w-10 h-10 mt-1 rounded-md bg-primary/20 flex items-center justify-center flex-shrink-0">
            <Icon className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold leading-tight tracking-tight text-foreground">{matrixH1}</h1>
            <p className="mt-2 text-base text-slate-300 flex items-center gap-2">
              <img src={countryData.flag} alt="" className="w-4 h-3 object-cover rounded-sm" />
              {loading
                ? <span className="inline-flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" /> Loading…</span>
                : `${genreChannels.length} channels`}
            </p>
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder={t('genrePage.searchPlaceholder', { genre: localizedGenreName, defaultValue: `Search ${localizedGenreName} channels...` })}
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* List */}
        {loading && (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        )}

        {!loading && genreChannels.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <Tv className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No {genre.name.toLowerCase()} channels currently available from {countryData.name}.</p>
            <Button variant="outline" className="mt-4" onClick={() => navigate(`/${lang}/watch/${countrySlug}`)}>
              Browse all {countryData.name} channels
            </Button>
          </div>
        )}

        <div className="space-y-2">
          {filtered.map((ch, i) => (
            <Link
              key={`${ch.name}-${i}`}
              to={`/${lang}/watch/${countrySlug}/${ch.slug}`}
              className="group flex items-center gap-3 p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
            >
              <div className="w-10 h-10 rounded-md bg-primary/20 flex items-center justify-center flex-shrink-0 overflow-hidden">
                {ch.logo ? (
                  <img src={ch.logo} alt={ch.name} className="w-full h-full object-cover" loading="lazy"
                    onError={e => { e.currentTarget.style.display = 'none'; }} />
                ) : (
                  <Tv className="w-5 h-5 text-primary" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-base font-medium text-slate-100 truncate group-hover:text-cyan-200 transition-colors">{ch.name}</p>
                <p className="mt-0.5 text-xs text-slate-400 flex items-center gap-2">
                  {ch.category && <span className="px-2 py-0.5 rounded bg-cyan-400/10 text-cyan-200">{ch.category}</span>}
                </p>
              </div>
              <Play className="w-4 h-4 text-primary flex-shrink-0" />
            </Link>
          ))}
        </div>

        {/* Short factual summary instead of generated filler text. */}
        <section className="mt-12 blog-article">
          <p>
            {genreChannels.length === 1
              ? `1 free ${genre.name.toLowerCase()} channel from ${countryData.name} is listed on CartoTV.`
              : `${genreChannels.length} free ${genre.name.toLowerCase()} channels from ${countryData.name} are listed on CartoTV.`}{' '}
            Each one plays in your browser with no account. Streams come from the public{' '}
            <a href="https://github.com/iptv-org/iptv" target="_blank" rel="noopener noreferrer">iptv-org</a>{' '}
            playlists and some may be offline at times.
          </p>
        </section>

        {/* Other genres in this country */}
        <section className="mt-10">
          <h2 className="font-display text-xl md:text-2xl font-semibold mb-4 text-foreground">
            Browse other genres in {countryData.name}
          </h2>
          <div className="flex flex-wrap gap-2">
            {GENRES.filter(g => g.slug !== genre.slug).map(g => (
              <Link
                key={g.slug}
                to={`/${lang}/watch/${countrySlug}/genre/${g.slug}`}
                className="px-3 py-1.5 rounded-full bg-secondary/50 hover:bg-secondary text-sm transition-colors"
              >
                {t(`genrePage.genres.${g.slug}`, { defaultValue: g.name })} in {countryData.name}
              </Link>
            ))}
          </div>
        </section>

        <GoogleAd />
      </div>
      <Toaster />
    </div>
  );
};

export default WatchCountryGenre;
