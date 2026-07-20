import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Tv, Heart, Share2, Play, Eye, Loader2, ChevronRight } from 'lucide-react';
import { InlineVideoPlayer } from '@/components/UI/InlineVideoPlayer';
import { getCountryBySlug, toSlug } from '@/utils/countrySlug';
import { toChannelSlug, findChannelBySlug } from '@/utils/channelSlug';
import { Channel, parseM3U } from '@/data/countries';
import { Button } from '@/components/ui/button';
import { useFavorites } from '@/hooks/useFavorites';
import { toast } from '@/hooks/use-toast';
import { SEOHead } from '@/components/SEO/SEOHead';
import { ChannelJsonLd } from '@/components/SEO/ChannelJsonLd';
import { ChannelCrawlerContent } from '@/components/SEO/ChannelCrawlerContent';
import { Toaster } from '@/components/ui/toaster';
import { getChannelEnrichment } from '@/data/channelEnrichment';
import { buildChannelCopy, buildChannelMetaDescription } from '@/utils/channelCopy';
import { GENRES, matchesGenre } from '@/data/genres';
import { getCrossCountrySameGenre } from '@/data/crossCountryGenre';

const WatchChannel = () => {
  const { lang, country: countrySlug, channel: channelSlug } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { isFavorite, toggleFavorite } = useFavorites();

  const [channels, setChannels] = useState<Channel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  

  const countryData = countrySlug ? getCountryBySlug(countrySlug) : undefined;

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
  }, [countryData, t]);

  const currentChannel = useMemo(() => {
    if (!channelSlug || channels.length === 0) return null;
    const idx = findChannelBySlug(channels, channelSlug);
    return idx >= 0 ? channels[idx] : null;
  }, [channels, channelSlug]);

  const relatedChannels = useMemo(() => {
    if (!currentChannel) return channels.slice(0, 12);
    return channels
      .filter(ch => ch.name !== currentChannel.name)
      .filter(ch => ch.category === currentChannel.category)
      .slice(0, 12);
  }, [channels, currentChannel]);

  // 5 sibling channels from the same country (any genre) for the
  // internal-link block — separate from the category-filtered relatedChannels.
  const siblingChannels = useMemo(() => {
    if (!currentChannel) return [];
    return channels
      .filter(ch => ch.name !== currentChannel.name)
      .slice(0, 5);
  }, [channels, currentChannel]);

  const matchedGenre = useMemo(
    () => (currentChannel ? GENRES.find(g => matchesGenre(currentChannel.category, g)) : undefined),
    [currentChannel],
  );

  // 3 same-genre channels from OTHER countries (cross-country crawl boost).
  const crossCountryGenre = useMemo(() => {
    if (!matchedGenre || !countryData) return [];
    return getCrossCountrySameGenre(matchedGenre, countryData.name, 3);
  }, [matchedGenre, countryData]);

  const handleFavorite = (channel: Channel) => {
    if (!countryData) return;
    toggleFavorite(channel, countryData.name, countryData.flag);
    toast({
      title: isFavorite(channel.url) ? t('channels.removedFromFavorites') : t('channels.addedToFavorites'),
      description: channel.name,
    });
  };

  const handleShare = async (channel: Channel) => {
    const shareText = `Watch ${channel.name} from ${countryData?.name} free on CartoTV!`;
    const shareUrl = window.location.href;
    if (navigator.share) {
      try { await navigator.share({ title: channel.name, text: shareText, url: shareUrl }); } catch {}
    } else {
      await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      toast({ title: t('channels.linkCopied'), description: t('channels.linkCopiedDesc') });
    }
  };

  const formatViews = (v: number) => v >= 1000 ? `${(v / 1000).toFixed(0)}K` : v.toString();

  // Not found states
  if (!countryData) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <div className="text-center">
          <Tv className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
          <h1 className="text-xl font-bold mb-2">{t('countryPage.countryNotFound')}</h1>
          <Button onClick={() => navigate(`/${lang}/watch`)}>{t('countryPage.browseAll')}</Button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!currentChannel && !loading) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <div className="text-center">
          <Tv className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
          <h1 className="text-xl font-bold mb-2">Channel not found</h1>
          <p className="text-muted-foreground mb-4">This channel may no longer be available.</p>
          <Button onClick={() => navigate(`/${lang}/watch/${countrySlug}`)}>
            Browse {countryData.name} channels
          </Button>
        </div>
      </div>
    );
  }

  if (!currentChannel) return null;

  const enrichment = channelSlug ? getChannelEnrichment(channelSlug) : undefined;
  const channelTitle = `${currentChannel.name} Live – ${countryData.name} | CartoTV`;
  const channelDescription = buildChannelMetaDescription({
    channelName: currentChannel.name,
    countryName: countryData.name,
    category: currentChannel.category,
    enrichment,
  });
  const longCopy = buildChannelCopy({
    channelName: currentChannel.name,
    channelSlug: channelSlug || '',
    countryName: countryData.name,
    category: currentChannel.category,
    enrichment,
  });

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SEOHead
        defaultTitle={channelTitle}
        defaultDescription={channelDescription}
        canonicalLang="en"
      />
      <ChannelJsonLd
        channelName={currentChannel.name}
        countryName={countryData.name}
        countrySlug={countrySlug || ''}
        channelSlug={channelSlug || ''}
        category={currentChannel.category}
        logo={currentChannel.logo}
        lang={lang || 'en'}
      />
      <ChannelCrawlerContent
        type="channel"
        channelName={currentChannel.name}
        countryName={countryData.name}
        countrySlug={countrySlug}
        category={currentChannel.category}
        lang={lang}
        relatedChannels={relatedChannels}
      />

      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1 text-sm text-muted-foreground mb-4 flex-wrap">
          <Link to={`/${lang}`} className="hover:text-foreground transition-colors">Home</Link>
          <ChevronRight className="w-3 h-3" />
          <Link to={`/${lang}/watch`} className="hover:text-foreground transition-colors">Watch</Link>
          <ChevronRight className="w-3 h-3" />
          <Link to={`/${lang}/watch/${countrySlug}`} className="hover:text-foreground transition-colors flex items-center gap-1">
            <img src={countryData.flag} alt={`Flag of ${countryData.name}`} className="w-5 h-3.5 object-cover rounded" />
            {countryData.name}
          </Link>
          <ChevronRight className="w-3 h-3" />
          <span className="text-foreground font-medium truncate max-w-[200px]">{currentChannel.name}</span>
        </nav>

        {/* Player */}
        <div className="mb-6">
          <InlineVideoPlayer channel={currentChannel} />
        </div>

        {/* Channel Info */}
        <div className="flex items-start gap-4 mb-8">
          <div className="w-16 h-16 rounded-lg bg-primary/20 flex items-center justify-center flex-shrink-0 overflow-hidden">
            {currentChannel.logo ? (
              <img src={currentChannel.logo} alt={`${currentChannel.name} logo`} className="w-full h-full object-cover"
                onError={e => { e.currentTarget.style.display = 'none'; }} />
            ) : (
              <Tv className="w-8 h-8 text-primary" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold mb-1">Watch {currentChannel.name} Live - Free Stream from {countryData.name}</h1>
            <div className="flex items-center gap-3 text-sm text-muted-foreground mb-3">
              <span className="flex items-center gap-1">
                <Eye className="w-3.5 h-3.5" />
                <span className="text-red-400">{formatViews(currentChannel.liveViews)} watching</span>
              </span>
              {currentChannel.category && (
                <span className="px-2 py-0.5 rounded bg-primary/20 text-primary text-xs">
                  {currentChannel.category}
                </span>
              )}
              <span className="flex items-center gap-1">
                <img src={countryData.flag} alt={`Flag of ${countryData.name}`} className="w-4 h-3 object-cover rounded" />
                {countryData.name}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => handleFavorite(currentChannel)}>
                <Heart className={`w-4 h-4 mr-1 ${isFavorite(currentChannel.url) ? 'fill-red-500 text-red-500' : ''}`} />
                {isFavorite(currentChannel.url) ? 'Saved' : 'Save'}
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleShare(currentChannel)}>
                <Share2 className="w-4 h-4 mr-1" />
                Share
              </Button>
              <Button variant="ghost" size="sm" onClick={() => navigate(`/${lang}/watch/${countrySlug}`)}>
                <ArrowLeft className="w-4 h-4 mr-1" />
                All channels
              </Button>
            </div>
          </div>
        </div>

        {/* About — Wikidata enrichment when available */}
        {(() => {
          const enrichment = channelSlug ? getChannelEnrichment(channelSlug) : undefined;
          if (!enrichment) return null;
          return (
            <section className="mb-6 p-4 rounded-lg bg-secondary/30 border border-border/50">
              <h2 className="text-base font-semibold mb-2">About {currentChannel.name}</h2>
              {enrichment.description && (
                <p className="text-sm text-muted-foreground mb-3">{enrichment.description}.</p>
              )}
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                {enrichment.founded && (
                  <div><dt className="text-muted-foreground">Founded</dt><dd className="font-medium">{enrichment.founded}</dd></div>
                )}
                {enrichment.owner && (
                  <div><dt className="text-muted-foreground">Owner</dt><dd className="font-medium">{enrichment.owner}</dd></div>
                )}
                {enrichment.country && (
                  <div><dt className="text-muted-foreground">Country</dt><dd className="font-medium">{enrichment.country}</dd></div>
                )}
                {enrichment.language && (
                  <div><dt className="text-muted-foreground">Language</dt><dd className="font-medium">{enrichment.language}</dd></div>
                )}
              </dl>
              {(enrichment.website || enrichment.wikipedia) && (
                <div className="flex gap-3 mt-3 text-xs">
                  {enrichment.website && (
                    <a href={enrichment.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                      Official site →
                    </a>
                  )}
                  {enrichment.wikipedia && (
                    <a href={enrichment.wikipedia} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                      Wikipedia →
                    </a>
                  )}
                </div>
              )}
            </section>
          );
        })()}

        {/* SEO Content - Unique per channel */}
        <section className="prose prose-sm prose-invert max-w-none mb-8">
          <h2>About {currentChannel.name}</h2>
          <p>
            {currentChannel.name} is a {currentChannel.category?.toLowerCase() || 'television'} channel broadcasting from {countryData.name}. 
            Watch {currentChannel.name} live online for free on CartoTV — no registration, no subscription, no downloads required.
            {currentChannel.category && ` As a ${currentChannel.category.toLowerCase()} channel, ${currentChannel.name} delivers quality ${currentChannel.category.toLowerCase()} programming to viewers worldwide.`}
          </p>
          <p>
            CartoTV provides free access to thousands of live TV channels from {countryData.name} and 178 other countries worldwide. 
            Whether you're looking for news, sports, entertainment, or cultural programming from {countryData.name}, 
            CartoTV has you covered with reliable, high-quality streams available 24/7.
          </p>
          <h3>How to Watch {currentChannel.name}</h3>
          <ol>
            <li>Click the play button above to start streaming {currentChannel.name} instantly</li>
            <li>No account creation or payment required — completely free</li>
            <li>Works on desktop, tablet, and mobile browsers</li>
            <li>Save this channel to your favorites for quick access later</li>
          </ol>
          {/* Genre matrix link for internal linking */}
          {(() => {
            const matchedGenre = GENRES.find(g => matchesGenre(currentChannel.category, g));
            if (!matchedGenre) return null;
            return (
              <p>
                Looking for more {matchedGenre.name.toLowerCase()} channels?{' '}
                <Link to={`/${lang}/watch/${countrySlug}/genre/${matchedGenre.slug}`} className="text-primary hover:underline">
                  Browse all free {matchedGenre.name.toLowerCase()} TV channels from {countryData.name}
                </Link>.
              </p>
            );
          })()}
          <h3>Why Watch {currentChannel.name} on CartoTV?</h3>
          <p>
            CartoTV aggregates free-to-air live TV streams from around the globe into one easy-to-use platform. 
            {currentChannel.name} from {countryData.name} is just one of over 10,000 channels available. 
            Our platform requires no sign-up, no credit card, and works on any modern browser. 
            Whether you're an expat missing home TV, a language learner, or simply curious about international media, 
            CartoTV makes it easy to explore television from every corner of the world.
          </p>
        </section>

        {/* Internal-link block — boosts crawl depth on long-tail */}
        <nav
          aria-label="Related pages"
          className="mb-8 p-4 rounded-lg bg-secondary/30 border border-border/50"
        >
          <h2 className="text-base font-semibold mb-3">Explore more on CartoTV</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Parent country + genre */}
            <div>
              <h3 className="text-xs uppercase tracking-wide text-muted-foreground mb-2">
                Browse hubs
              </h3>
              <ul className="space-y-1.5 text-sm">
                <li>
                  <Link to={`/${lang}/watch/${countrySlug}`} className="text-primary hover:underline">
                    All {countryData.name} TV channels
                  </Link>
                </li>
                {matchedGenre && (
                  <li>
                    <Link
                      to={`/${lang}/watch/${countrySlug}/genre/${matchedGenre.slug}`}
                      className="text-primary hover:underline"
                    >
                      {countryData.name} {matchedGenre.name.toLowerCase()} channels
                    </Link>
                  </li>
                )}
                {matchedGenre && (
                  <li>
                    <Link
                      to={`/${lang}/watch/genre/${matchedGenre.slug}`}
                      className="text-primary hover:underline"
                    >
                      Free {matchedGenre.name.toLowerCase()} TV worldwide
                    </Link>
                  </li>
                )}
              </ul>
            </div>

            {/* Cross-country same-genre */}
            {crossCountryGenre.length > 0 && (
              <div>
                <h3 className="text-xs uppercase tracking-wide text-muted-foreground mb-2">
                  {matchedGenre?.name} channels worldwide
                </h3>
                <ul className="space-y-1.5 text-sm">
                  {crossCountryGenre.map(s => (
                    <li key={`${s.countrySlug}-${s.channelSlug}`}>
                      <Link
                        to={`/${lang}/watch/${s.countrySlug}/${s.channelSlug}`}
                        className="text-primary hover:underline"
                      >
                        {s.channelName}
                      </Link>
                      <span className="text-muted-foreground"> — {s.countryName}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* 5 sibling channels (same country, any genre) */}
            {siblingChannels.length > 0 && (
              <div className="sm:col-span-2">
                <h3 className="text-xs uppercase tracking-wide text-muted-foreground mb-2">
                  More channels from {countryData.name}
                </h3>
                <ul className="flex flex-wrap gap-x-3 gap-y-1.5 text-sm">
                  {siblingChannels.map(ch => (
                    <li key={ch.name}>
                      <Link
                        to={`/${lang}/watch/${countrySlug}/${toChannelSlug(ch.name)}`}
                        className="text-primary hover:underline"
                      >
                        {ch.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </nav>

        {/* Related Channels */}
        {relatedChannels.length > 0 && (
          <section className="mb-8">
            <h2 className="text-lg font-bold mb-3">
              More {currentChannel.category || ''} channels from {countryData.name}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {relatedChannels.map((ch, i) => (
                <Link
                  key={`${ch.name}-${i}`}
                  to={`/${lang}/watch/${countrySlug}/${toChannelSlug(ch.name)}`}
                  className="group flex items-center gap-3 p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
                >
                  <div className="w-10 h-10 rounded-md bg-primary/20 flex items-center justify-center flex-shrink-0 overflow-hidden">
                    {ch.logo ? (
                      <img src={ch.logo} alt={`${ch.name} logo`} className="w-full h-full object-cover" loading="lazy" />
                    ) : (
                      <Tv className="w-5 h-5 text-primary" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{ch.name}</p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Eye className="w-3 h-3" />
                      <span className="text-red-400">{formatViews(ch.liveViews)}</span>
                    </p>
                  </div>
                  <Play className="w-4 h-4 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
      <Toaster />
    </div>
  );
};

export default WatchChannel;
