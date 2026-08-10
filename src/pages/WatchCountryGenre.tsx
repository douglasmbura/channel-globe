import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link, Navigate } from '@/lib/router-compat';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Tv, Search, Play, Eye, Loader2, ChevronRight, Newspaper, Trophy, Baby, Sparkles, Music, Film } from 'lucide-react';
import { getCountryBySlug } from '@/utils/countrySlug';
import { toChannelSlug } from '@/utils/channelSlug';
import { Channel, parseM3U } from '@/data/countries';
import { GENRES, getGenreBySlug, matchesGenre } from '@/data/genres';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SEOHead } from '@/components/SEO/SEOHead';
import { Toaster } from '@/components/ui/toaster';
import { buildLocalizedCopy, buildLocalizedHeading, resolveCopyLang } from '@/utils/localizedCopy';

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

  const [channels, setChannels] = useState<Channel[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!countryData) return;
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const cacheKey = `m3u:${countryData.url}`;
        let parsed: Channel[] | null = null;
        const cached = sessionStorage.getItem(cacheKey);
        if (cached) { try { parsed = JSON.parse(cached); } catch { parsed = null; } }
        if (!parsed) {
          const res = await fetch(countryData.url);
          if (!res.ok) throw new Error('fetch failed');
          parsed = parseM3U(await res.text());
          try { sessionStorage.setItem(cacheKey, JSON.stringify(parsed)); } catch {}
        }
        if (!cancelled) setChannels(parsed || []);
      } catch {
        if (!cancelled) setChannels([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [countryData]);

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
      "isPartOf": { "@type": "WebSite", "name": "Carto TV", "url": "https://cartotv.com" },
      "mainEntity": {
        "@type": "ItemList",
        "numberOfItems": genreChannels.length,
        "itemListElement": genreChannels.slice(0, 50).map((ch, i) => ({
          "@type": "ListItem",
          "position": i + 1,
          "url": `https://cartotv.com/${lang}/watch/${countrySlug}/${toChannelSlug(ch.name)}`,
          "name": ch.name,
        })),
      },
    },
  ];

  const formatViews = (v: number) => v >= 1000 ? `${(v / 1000).toFixed(0)}K` : v.toString();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SEOHead defaultTitle={title} defaultDescription={description} />
      {jsonLd.map((schema, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}

      {/* Crawler-only semantic content */}
      <div style={{ position: 'absolute', left: '-9999px', overflow: 'hidden', width: 1, height: 1 }} aria-hidden="true">
        <article>
          <h1>Watch Free {genre.name} TV Channels from {countryData.name} Online</h1>
          <p>CartoTV streams every free-to-air {genre.name.toLowerCase()} television channel available from {countryData.name} in one place — no subscription, no signup, just click and watch. Whether you're an expatriate from {countryData.name} living abroad, a language learner studying {countryData.name}'s media, or simply curious about how {genre.name.toLowerCase()} is broadcast in {countryData.name}, every stream plays instantly in your browser on desktop, mobile and smart TVs.</p>
          <h2>About {genre.name} TV in {countryData.name}</h2>
          <p>The {genre.name.toLowerCase()} broadcasting landscape in {countryData.name} reflects the country's culture, language and viewing habits. Tune in live to follow {genre.name.toLowerCase()} programming exactly as locals see it, with no regional blackouts and no paywall. Use the search box to find a specific {genre.name.toLowerCase()} channel or browse the full list below.</p>
          <h2>Browse Other Genres in {countryData.name}</h2>
          <ul>
            {GENRES.filter(g => g.slug !== genre.slug).map(g => (
              <li key={g.slug}><a href={`/${lang}/watch/${countrySlug}/genre/${g.slug}`}>{g.name} channels from {countryData.name}</a></li>
            ))}
          </ul>
        </article>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1 text-xs text-muted-foreground mb-4 flex-wrap" aria-label="Breadcrumb">
          <Link to={`/${lang}`} className="hover:text-foreground">Home</Link>
          <ChevronRight className="w-3 h-3" />
          <Link to={`/${lang}/watch`} className="hover:text-foreground">Watch</Link>
          <ChevronRight className="w-3 h-3" />
          <Link to={`/${lang}/watch/${countrySlug}`} className="hover:text-foreground flex items-center gap-1">
            <img src={countryData.flag} alt="" className="w-4 h-3 object-cover rounded-sm" />
            {countryData.name}
          </Link>
          <ChevronRight className="w-3 h-3" />
          <span className="text-foreground">{localizedGenreName}</span>
        </nav>

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate(`/${lang}/watch/${countrySlug}`)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="w-10 h-10 rounded-md bg-primary/20 flex items-center justify-center">
            <Icon className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">{genre.name} Channels from {countryData.name}</h1>
            <p className="text-sm text-muted-foreground flex items-center gap-2">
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
              to={`/${lang}/watch/${countrySlug}/${toChannelSlug(ch.name)}`}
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
                <p className="text-sm font-medium truncate">{ch.name}</p>
                <p className="text-xs text-muted-foreground flex items-center gap-2">
                  {ch.category && <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary">{ch.category}</span>}
                  <span className="flex items-center gap-1">
                    <Eye className="w-3 h-3" />
                    <span className="text-red-400">{formatViews(ch.liveViews)}</span>
                  </span>
                </p>
              </div>
              <Play className="w-4 h-4 text-primary flex-shrink-0" />
            </Link>
          ))}
        </div>

        {/* Other genres in this country */}
        <section className="mt-10">
          <h2 className="text-sm font-semibold mb-3 text-muted-foreground">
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
      </div>
      <Toaster />
    </div>
  );
};

export default WatchCountryGenre;
