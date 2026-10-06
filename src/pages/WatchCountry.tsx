import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from '@/lib/router-compat';
import { useTranslation } from 'react-i18next';
import { Search, Tv, Play, Eye, Loader2, Heart, Share2, Filter, ArrowLeft, Globe } from 'lucide-react';
import { VideoPlayer } from '@/components/UI/VideoPlayer';
import { getCountryBySlug, toSlug } from '@/utils/countrySlug';
import { toChannelSlug } from '@/utils/channelSlug';
import { countries, Country, Channel, parseM3U } from '@/data/countries';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useFavorites } from '@/hooks/useFavorites';
import { toast } from '@/hooks/use-toast';
import { SEOHead } from '@/components/SEO/SEOHead';
import { ChannelCrawlerContent } from '@/components/SEO/ChannelCrawlerContent';
import { Toaster } from '@/components/ui/toaster';
import { GoogleAd } from '@/components/GoogleAd';
import { getCountrySEO } from '@/data/seo';
import { GENRES } from '@/data/genres';
import { buildLocalizedCopy, buildLocalizedHeading, resolveCopyLang } from '@/utils/localizedCopy';

const WatchCountry = () => {
  const { lang, country: countrySlug } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { isFavorite, toggleFavorite } = useFavorites();

  const [channels, setChannels] = useState<Channel[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [countrySearch, setCountrySearch] = useState('');
  

  const countryData = countrySlug ? getCountryBySlug(countrySlug) : undefined;

  // Filtered country list for search
  const filteredCountries = useMemo(() => {
    if (!countrySearch) return countries;
    return countries.filter(c =>
      c.name.toLowerCase().includes(countrySearch.toLowerCase())
    );
  }, [countrySearch]);

  useEffect(() => {
    if (!countryData) return;
    const fetchChannels = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(countryData.url);
        if (!res.ok) throw new Error('Failed to fetch');
        const parsed = parseM3U(await res.text());
        setChannels(parsed);
      } catch {
        setError(t('channels.error'));
        setChannels([]);
      } finally {
        setLoading(false);
      }
    };
    fetchChannels();
    setSearchQuery('');
    setSelectedCategory('All');
  }, [countryData, t]);

  const filteredChannels = useMemo(() => {
    return channels.filter(ch => {
      const matchesSearch = ch.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCat = selectedCategory === 'All' || ch.category?.toLowerCase().includes(selectedCategory.toLowerCase());
      return matchesSearch && matchesCat;
    });
  }, [channels, searchQuery, selectedCategory]);

  const categories = useMemo(() => {
    const cats = new Set(channels.map(c => c.category || 'General'));
    return ['All', ...Array.from(cats)];
  }, [channels]);

  const formatViews = (v: number) => v >= 1000 ? `${(v / 1000).toFixed(0)}K` : v.toString();

  const handleFavorite = (channel: Channel) => {
    if (!countryData) return;
    toggleFavorite(channel, countryData.name, countryData.flag);
    toast({
      title: isFavorite(channel.url) ? t('channels.removedFromFavorites') : t('channels.addedToFavorites'),
      description: channel.name,
    });
  };

  const handleShare = async (channel: Channel) => {
    const shareText = `Watch ${channel.name} from ${countryData?.name} free on Carto TV!`;
    const shareUrl = window.location.href;
    if (navigator.share) {
      try { await navigator.share({ title: channel.name, text: shareText, url: shareUrl }); } catch {}
    } else {
      await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      toast({ title: t('channels.linkCopied'), description: t('channels.linkCopiedDesc') });
    }
  };

  // If no country slug provided, show country search/listing
  if (!countrySlug) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <SEOHead
          defaultTitle="Watch Live TV Free Online - All Countries | Carto TV"
          defaultDescription="Browse 179 countries and watch free live TV channels online. Select a country to start streaming."
        />
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="flex items-center gap-3 mb-6">
            <Button variant="ghost" size="icon" aria-label={t('common.back', { defaultValue: 'Back' })} onClick={() => navigate(`/${lang}`)}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold">{t('countryPage.watchLiveTV')}</h1>
              <p className="text-sm text-muted-foreground">{t('countryPage.selectCountry')}</p>
            </div>
          </div>

          {/* Genre hub */}
          <section className="mb-8">
            <h2 className="text-sm font-semibold text-muted-foreground mb-3">Browse by Genre</h2>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {GENRES.map(g => (
                <Link
                  key={g.slug}
                  to={`/${lang}/watch/genre/${g.slug}`}
                  className="px-3 py-2 rounded-lg bg-primary/10 hover:bg-primary/20 text-center text-sm font-medium transition-colors"
                >
                  {t(`genrePage.genres.${g.slug}`, { defaultValue: g.name })}
                </Link>
              ))}
            </div>
          </section>

          <div className="relative mb-6">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder={t('countryPage.searchCountries')}
              value={countrySearch}
              onChange={e => setCountrySearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {filteredCountries.map(c => (
              <button
                key={c.name}
                onClick={() => navigate(`/${lang}/watch/${toSlug(c.name)}`)}
                className="flex items-center gap-2 p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors text-left"
              >
                <img src={c.flag} alt={`Flag of ${c.name}`} className="w-8 h-6 object-cover rounded shadow-sm" onError={e => { e.currentTarget.style.display = 'none'; }} />
                <span className="text-sm font-medium truncate">{c.name}</span>
              </button>
            ))}
          </div>
        </div>
        <Toaster />
      </div>
    );
  }

  // Country not found
  if (!countryData) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <div className="text-center">
          <Globe className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
          <h1 className="text-xl font-bold mb-2">{t('countryPage.countryNotFound')}</h1>
          <Button onClick={() => navigate(`/${lang}/watch`)}>{t('countryPage.browseAll')}</Button>
        </div>
      </div>
    );
  }

  // Build CollectionPage / ItemList JSON-LD for this country
  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "name": `${countryData.name} TV Channels`,
    "description": `Free live TV channels available to watch from ${countryData.name} on Carto TV.`,
    "url": `https://www.cartotv.com/${lang || 'en'}/watch/${countrySlug}`,
    "inLanguage": lang || 'en',
    "about": { "@type": "Country", "name": countryData.name },
    "breadcrumb": {
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": `https://www.cartotv.com/${lang || 'en'}` },
        { "@type": "ListItem", "position": 2, "name": "Watch", "item": `https://www.cartotv.com/${lang || 'en'}/watch` },
        { "@type": "ListItem", "position": 3, "name": countryData.name, "item": `https://www.cartotv.com/${lang || 'en'}/watch/${countrySlug}` },
      ],
    },
    "isPartOf": { "@type": "WebSite", "name": "Carto TV", "url": "https://www.cartotv.com" },
    "mainEntity": {
      "@type": "ItemList",
      "numberOfItems": channels.length,
      "itemListElement": channels.slice(0, 50).map((ch, i) => ({
        "@type": "ListItem",
        "position": i + 1,
        "url": `https://www.cartotv.com/${lang || 'en'}/watch/${countrySlug}/${toChannelSlug(ch.name)}`,
        "name": ch.name,
      })),
    },
  };

  const copyLang = resolveCopyLang(lang);
  const localizedCopy = buildLocalizedCopy({
    lang: copyLang,
    pageType: 'country',
    seedKey: `watch/${countrySlug}`,
    vars: { s: countryData.name, c: countryData.name, t: 'live TV', n: channels.length },
  });
  const localizedH1 = buildLocalizedHeading({
    lang: copyLang,
    pageType: 'country',
    vars: { s: countryData.name, c: countryData.name, t: 'live TV' },
  });

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SEOHead
        defaultTitle={localizedCopy.title}
        defaultDescription={localizedCopy.description}
      />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />
      <ChannelCrawlerContent
        type="country"
        countryName={countryData.name}
        countrySlug={countrySlug}
        lang={lang}
        channels={channels}
      />

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="icon" aria-label={t('common.back', { defaultValue: 'Back' })} onClick={() => navigate(`/${lang}/watch`)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <img src={countryData.flag} alt={`Flag of ${countryData.name}`} className="w-10 h-7 object-cover rounded shadow-md" />
          <div>
            <h1 className="text-2xl font-bold">{localizedH1}</h1>
            <p className="text-sm text-muted-foreground flex items-center gap-1">
              <Tv className="w-3 h-3" />
              {loading ? t('channels.loading') : t('countryPage.channelCount', { filtered: filteredChannels.length, total: channels.length })}
            </p>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder={t('channels.searchPlaceholder')}
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-3 mb-4">
          <Filter className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          {categories.slice(0, 8).map(cat => (
            <Button
              key={cat}
              variant={selectedCategory === cat ? 'default' : 'ghost'}
              size="sm"
              className="h-7 px-2 text-xs whitespace-nowrap flex-shrink-0"
              onClick={() => setSelectedCategory(cat)}
            >
              {cat === 'All' ? t('channels.all') : cat}
            </Button>
          ))}
        </div>

        {/* Channel List */}
        {loading && (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        )}

        {error && <p className="text-center py-12 text-muted-foreground">{error}</p>}

        {!loading && !error && filteredChannels.length === 0 && (
          <p className="text-center py-12 text-muted-foreground">{t('channels.noChannels')}</p>
        )}

        <div className="space-y-2">
          {filteredChannels.map((ch, i) => (
            <div key={`${ch.name}-${i}`} className="group flex items-center gap-3 p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors">
              <Link to={`/${lang}/watch/${countrySlug}/${toChannelSlug(ch.name)}`} className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-10 h-10 rounded-md bg-primary/20 flex items-center justify-center flex-shrink-0 overflow-hidden">
                  {ch.logo ? (
                    <img src={ch.logo} alt={`${ch.name} logo`} className="w-full h-full object-cover" loading="lazy"
                      onError={e => { e.currentTarget.style.display = 'none'; e.currentTarget.parentElement!.innerHTML = '<svg class="w-5 h-5 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="15" rx="2" ry="2"></rect><polyline points="17 2 12 7 7 2"></polyline></svg>'; }}
                    />
                  ) : (
                    <Tv className="w-5 h-5 text-primary" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{ch.name}</p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Eye className="w-3 h-3" />
                      <span className="text-red-400">{formatViews(ch.liveViews)}</span>
                    </span>
                    {ch.category && (
                      <span className="px-1.5 py-0.5 rounded bg-primary/20 text-primary text-[10px] truncate max-w-[80px]">
                        {ch.category}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
              <div className="flex items-center gap-0.5 flex-shrink-0">
                <Button variant="ghost" size="icon" aria-label={isFavorite(ch.url) ? `Remove ${ch.name} from favorites` : `Add ${ch.name} to favorites`} className="h-8 w-8 md:opacity-0 md:group-hover:opacity-100 transition-opacity" onClick={() => handleFavorite(ch)}>
                  <Heart className={`w-4 h-4 ${isFavorite(ch.url) ? 'fill-red-500 text-red-500' : ''}`} />
                </Button>
                <Button variant="ghost" size="icon" aria-label={`Share ${ch.name}`} className="h-8 w-8 md:opacity-0 md:group-hover:opacity-100 transition-opacity" onClick={() => handleShare(ch)}>
                  <Share2 className="w-4 h-4" />
                </Button>
                <Link to={`/${lang}/watch/${countrySlug}/${toChannelSlug(ch.name)}`} aria-label={`Watch ${ch.name}`}>
                  <Button variant="ghost" size="icon" aria-label={`Watch ${ch.name}`} className="h-8 w-8 text-primary">
                    <Play className="w-4 h-4" />
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>

        {/* SEO Content — English uses the hand-written country essay; every other
            language gets its own generated, page-unique long-form copy so the
            localized URL is not a translation-free duplicate of /en. */}
        <section className="mt-12 prose prose-sm prose-invert max-w-none">
          {copyLang === 'en' && getCountrySEO(countryData.name) ? (
            <div dangerouslySetInnerHTML={{ __html: getCountrySEO(countryData.name)! }} />
          ) : (
            localizedCopy.paragraphs.map((p) => (
              <div key={p.heading}>
                <h2>{p.heading}</h2>
                <p>{p.body}</p>
              </div>
            ))
          )}
        </section>

        <GoogleAd />
      </div>
      <Toaster />
    </div>
  );
};

export default WatchCountry;
