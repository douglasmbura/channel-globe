import { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate, Link, Navigate } from '@/lib/router-compat';
import { useTranslation } from 'react-i18next';
import { Search, Tv, Play, Eye, Loader2, ArrowLeft, Newspaper, Trophy, Baby, Sparkles, Music, Film } from 'lucide-react';
import { countries, parseM3U, Channel } from '@/data/countries';
import { GENRES, getGenreBySlug, matchesGenre, Genre } from '@/data/genres';
import { getGenreSEO } from '@/data/seo/genres';
import { toSlug } from '@/utils/countrySlug';
import { toChannelSlug } from '@/utils/channelSlug';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SEOHead } from '@/components/SEO/SEOHead';
import { Toaster } from '@/components/ui/toaster';
import { GoogleAd } from '@/components/GoogleAd';
import { buildLocalizedCopy, buildLocalizedHeading, resolveCopyLang, worldTerm } from '@/utils/localizedCopy';

interface GenreChannel extends Channel {
  countryName: string;
  countrySlug: string;
  countryFlag: string;
}

const MAX_DISPLAY = 500;

const GENRE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  news: Newspaper,
  sports: Trophy,
  kids: Baby,
  entertainment: Sparkles,
  music: Music,
  movies: Film,
};

const WatchGenre = () => {
  const { lang, genre: genreSlug } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const genre = genreSlug ? getGenreBySlug(genreSlug) : undefined;

  // Loaded channels matching this genre (progressive)
  const [channels, setChannels] = useState<GenreChannel[]>([]);
  const [loadedCountries, setLoadedCountries] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const cancelRef = useRef(false);

  useEffect(() => {
    if (!genre) return;
    cancelRef.current = false;
    setChannels([]);
    setLoadedCountries(0);

    const collected: GenreChannel[] = [];
    let processed = 0;

    const fetchOne = async (country: typeof countries[number]) => {
      try {
        const cacheKey = `m3u:${country.url}`;
        let parsed: Channel[] | null = null;
        const cached = sessionStorage.getItem(cacheKey);
        if (cached) {
          try { parsed = JSON.parse(cached); } catch { parsed = null; }
        }
        if (!parsed) {
          const res = await fetch(country.url);
          if (!res.ok) throw new Error('fetch failed');
          parsed = parseM3U(await res.text());
          try { sessionStorage.setItem(cacheKey, JSON.stringify(parsed)); } catch { /* quota */ }
        }
        if (cancelRef.current) return;
        const matched = parsed.filter(ch => matchesGenre(ch.category, genre));
        if (matched.length) {
          const slug = toSlug(country.name);
          for (const ch of matched) {
            collected.push({
              ...ch,
              countryName: country.name,
              countrySlug: slug,
              countryFlag: country.flag,
            });
          }
        }
      } catch {
        /* ignore individual country failures */
      } finally {
        processed++;
        if (!cancelRef.current && (processed % 10 === 0 || processed === countries.length)) {
          setChannels([...collected]);
          setLoadedCountries(processed);
        }
      }
    };

    Promise.allSettled(countries.map(fetchOne));

    return () => { cancelRef.current = true; };
  }, [genre]);

  const filteredChannels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? channels.filter(c => c.name.toLowerCase().includes(q) || c.countryName.toLowerCase().includes(q))
      : channels;
    return list.slice(0, MAX_DISPLAY);
  }, [channels, searchQuery]);

  const formatViews = (v: number) => v >= 1000 ? `${(v / 1000).toFixed(0)}K` : v.toString();

  // Invalid genre slug → redirect to watch index
  if (genreSlug && !genre) {
    return <Navigate to={`/${lang}/watch`} replace />;
  }

  // Genre hub page (no specific genre selected)
  if (!genre) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <SEOHead
          defaultTitle="Browse Free TV Channels by Genre | CartoTV"
          defaultDescription="Browse free live TV channels by genre — news, sports, kids, entertainment, music and movies. Watch instantly, no signup required."
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            "name": t('genrePage.indexHeading'),
            "url": `https://www.cartotv.com/${lang || 'en'}/watch/genre`,
            "inLanguage": lang || 'en',
            "isPartOf": { "@type": "WebSite", "name": "Carto TV", "url": "https://www.cartotv.com" },
            "mainEntity": {
              "@type": "ItemList",
              "numberOfItems": GENRES.length,
              "itemListElement": GENRES.map((g, i) => ({
                "@type": "ListItem",
                "position": i + 1,
                "name": t(`genrePage.genres.${g.slug}`, { defaultValue: g.name }),
                "url": `https://www.cartotv.com/${lang || 'en'}/watch/genre/${g.slug}`,
              })),
            },
          }) }}
        />
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="flex items-center gap-3 mb-6">
            <Button variant="ghost" size="icon" onClick={() => navigate(`/${lang}/watch`)}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold">{t('genrePage.indexHeading')}</h1>
              <p className="text-sm text-muted-foreground">{t('genrePage.indexSubheading')}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {GENRES.map(g => {
              const Icon = GENRE_ICONS[g.slug] || Tv;
              return (
                <Link
                  key={g.slug}
                  to={`/${lang}/watch/genre/${g.slug}`}
                  className="flex flex-col items-center justify-center gap-2 p-6 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
                >
                  <Icon className="w-8 h-8 text-primary" />
                  <span className="font-medium">{t(`genrePage.genres.${g.slug}`, { defaultValue: g.name })}</span>
                </Link>
              );
            })}
          </div>
        </div>
        <Toaster />
      </div>
    );
  }

  const seo = getGenreSEO(genre.slug)!;
  const Icon = GENRE_ICONS[genre.slug] || Tv;
  const localizedGenreName = t(`genrePage.genres.${genre.slug}`, { defaultValue: genre.name });
  const copyLang = resolveCopyLang(lang);
  const genreCopy = buildLocalizedCopy({
    lang: copyLang,
    pageType: 'genre',
    seedKey: `watch/genre/${genre.slug}`,
    vars: { s: localizedGenreName, c: worldTerm(copyLang), t: localizedGenreName.toLowerCase(), n: channels.length },
  });
  const genreH1 = buildLocalizedHeading({
    lang: copyLang,
    pageType: 'genre',
    vars: { s: localizedGenreName, c: worldTerm(copyLang), t: localizedGenreName.toLowerCase() },
  });
  const seoTitle = copyLang === 'en'
    ? t(`genrePage.titles.${genre.slug}`, { defaultValue: seo.title })
    : genreCopy.title;
  const seoDescription = copyLang === 'en'
    ? t(`genrePage.descriptions.${genre.slug}`, { defaultValue: seo.description })
    : genreCopy.description;

  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "name": `${genre.name} TV Channels`,
    "description": seoDescription,
    "url": `https://www.cartotv.com/${lang || 'en'}/watch/genre/${genre.slug}`,
    "inLanguage": lang || 'en',
    "genre": genre.name,
    "isPartOf": { "@type": "WebSite", "name": "Carto TV", "url": "https://www.cartotv.com" },
    "breadcrumb": {
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": `https://www.cartotv.com/${lang || 'en'}` },
        { "@type": "ListItem", "position": 2, "name": "Genres", "item": `https://www.cartotv.com/${lang || 'en'}/watch/genre` },
        { "@type": "ListItem", "position": 3, "name": localizedGenreName, "item": `https://www.cartotv.com/${lang || 'en'}/watch/genre/${genre.slug}` },
      ],
    },
    "mainEntity": {
      "@type": "ItemList",
      "numberOfItems": channels.length,
      "itemListElement": channels.slice(0, 50).map((ch, i) => ({
        "@type": "ListItem",
        "position": i + 1,
        "url": `https://www.cartotv.com/${lang || 'en'}/watch/${ch.countrySlug}/${toChannelSlug(ch.name)}`,
        "name": ch.name,
      })),
    },
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SEOHead defaultTitle={seoTitle} defaultDescription={seoDescription} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />


      {/* Country index for crawlers and readers */}
      <div className="sr-only">
        <nav>
          <h2>{t('genrePage.browseByCountry', { defaultValue: 'Browse by country' })}</h2>
          <ul>
            {countries.slice(0, 30).map(c => (
              <li key={c.name}>
                <a href={`/${lang}/watch/${toSlug(c.name)}`}>{c.name}</a>
              </li>
            ))}
          </ul>
        </nav>
      </div>


      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <nav className="text-xs text-muted-foreground mb-3 flex items-center gap-1.5" aria-label="Breadcrumb">
          <Link to={`/${lang}`} className="hover:text-foreground">Home</Link>
          <span>›</span>
          <Link to={`/${lang}/watch`} className="hover:text-foreground">{t('genrePage.breadcrumbWatch', { defaultValue: 'Watch' })}</Link>
          <span>›</span>
          <span className="text-foreground">{localizedGenreName}</span>
        </nav>

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate(`/${lang}/watch`)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="w-10 h-10 rounded-md bg-primary/20 flex items-center justify-center">
            <Icon className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">{copyLang === 'en' ? `Watch Free Live ${genre.name} Channels Online` : genreH1}</h1>
            <p className="text-sm text-muted-foreground flex items-center gap-1">
              <Tv className="w-3 h-3" />
              {t('genrePage.channelCount', { count: channels.length, defaultValue: `${channels.length} channels` })}
              {loadedCountries < countries.length && (
                <span className="ml-2 inline-flex items-center gap-1 text-xs">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  {t('genrePage.loading', { defaultValue: 'Loading…' })} ({loadedCountries}/{countries.length})
                </span>
              )}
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

        {/* Channel List */}
        {channels.length === 0 && loadedCountries < countries.length && (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        )}

        {channels.length === 0 && loadedCountries >= countries.length && (
          <p className="text-center py-12 text-muted-foreground">{t('channels.noChannels')}</p>
        )}

        <div className="space-y-2">
          {filteredChannels.map((ch, i) => (
            <Link
              key={`${ch.countrySlug}-${ch.name}-${i}`}
              to={`/${lang}/watch/${ch.countrySlug}/${toChannelSlug(ch.name)}`}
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
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <img src={ch.countryFlag} alt="" className="w-4 h-3 object-cover rounded-sm" />
                  <span>{ch.countryName}</span>
                  <span className="flex items-center gap-1">
                    <Eye className="w-3 h-3" />
                    <span className="text-red-400">{formatViews(ch.liveViews)}</span>
                  </span>
                </div>
              </div>
              <Play className="w-4 h-4 text-primary flex-shrink-0" />
            </Link>
          ))}
        </div>

        {channels.length > MAX_DISPLAY && !searchQuery && (
          <p className="text-center text-xs text-muted-foreground mt-4">
            Showing first {MAX_DISPLAY} of {channels.length} channels. Use search to find more.
          </p>
        )}

        {/* SEO Content (visible) — English essay, localized generated copy elsewhere */}
        <section className="mt-12 prose prose-sm prose-invert max-w-none">
          {copyLang === 'en' ? (
            <div dangerouslySetInnerHTML={{ __html: seo.longContent }} />
          ) : (
            genreCopy.paragraphs.map((p) => (
              <div key={p.heading}>
                <h2>{p.heading}</h2>
                <p>{p.body}</p>
              </div>
            ))
          )}
        </section>


        {/* Other genres */}
        <section className="mt-10">
          <h2 className="text-sm font-semibold mb-3 text-muted-foreground">Browse other genres</h2>
          <div className="flex flex-wrap gap-2">
            {GENRES.filter(g => g.slug !== genre.slug).map(g => (
              <Link
                key={g.slug}
                to={`/${lang}/watch/genre/${g.slug}`}
                className="px-3 py-1.5 rounded-full bg-secondary/50 hover:bg-secondary text-sm transition-colors"
              >
                {t(`genrePage.genres.${g.slug}`, { defaultValue: g.name })}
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

export default WatchGenre;
