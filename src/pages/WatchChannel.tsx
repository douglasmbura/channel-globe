import { useState, useEffect, useMemo } from 'react';
import { getRouteApi } from '@tanstack/react-router';
import { useParams, useNavigate, Link } from '@/lib/router-compat';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Tv, Heart, Share2, Play, Loader2, ChevronRight } from 'lucide-react';
import { InlineVideoPlayer } from '@/components/UI/InlineVideoPlayer';
import { getCountryBySlug, toSlug } from '@/utils/countrySlug';
import { findChannel } from '@/utils/channelSlug';
import { Channel, parseM3U } from '@/data/countries';
import { Button } from '@/components/ui/button';
import { useFavorites } from '@/hooks/useFavorites';
import { toast } from '@/hooks/use-toast';
import { ChannelJsonLd } from '@/components/SEO/ChannelJsonLd';
import { Toaster } from '@/components/ui/toaster';
import { GoogleAd } from '@/components/GoogleAd';
import { buildLocalizedHeading, resolveCopyLang } from '@/utils/localizedCopy';
import { buildAboutText, isPlaceholderCategory, websiteLabel } from '@/lib/channel-facts';
import { GENRES, matchesGenre } from '@/data/genres';

const channelRouteApi = getRouteApi('/$lang/watch/$country/$channel');

const WatchChannel = () => {
  const { lang, country: countrySlug, channel: channelSlug } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { isFavorite, toggleFavorite } = useFavorites();
  const loaderData = channelRouteApi.useLoaderData();
  // Playlist outage: details come from the snapshot and there is no stream to play.
  const unavailable = loaderData?.unavailable ?? false;

  const [channels, setChannels] = useState<Channel[]>(loaderData?.channels ?? []);
  const [loading, setLoading] = useState(!loaderData);
  const [error, setError] = useState<string | null>(null);
  

  const countryData = countrySlug ? getCountryBySlug(countrySlug) : undefined;

  // Server-loaded data (SSR + client navigations) — keep state in sync.
  useEffect(() => {
    if (loaderData) {
      setChannels(loaderData.channels);
      setLoading(false);
    }
  }, [loaderData]);

  useEffect(() => {
    if (!countryData || loaderData) return;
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
  }, [countryData, loaderData, t]);

  const currentChannel = useMemo(() => {
    if (!channelSlug || channels.length === 0) return null;
    return findChannel(channels, channelSlug)?.channel ?? null;
  }, [channels, channelSlug]);

  const relatedChannels = useMemo(() => {
    if (!currentChannel) return channels.slice(0, 12);
    return channels
      .filter(ch => ch.slug !== currentChannel.slug)
      .filter(ch => ch.category === currentChannel.category)
      .slice(0, 12);
  }, [channels, currentChannel]);

  // 5 sibling channels from the same country (any genre) for the
  // internal-link block — separate from the category-filtered relatedChannels.
  const siblingChannels = useMemo(() => {
    if (!currentChannel) return [];
    return channels
      .filter(ch => ch.slug !== currentChannel.slug)
      .slice(0, 5);
  }, [channels, currentChannel]);

  const matchedGenre = useMemo(
    () => (currentChannel ? GENRES.find(g => matchesGenre(currentChannel.category, g)) : undefined),
    [currentChannel],
  );

  // 3 same-genre channels from OTHER countries (cross-country crawl boost).
  const crossCountryGenre = loaderData?.crossCountry ?? [];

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
          <h1 className="text-xl font-bold mb-2">{unavailable ? 'Channel temporarily unavailable' : 'Channel not found'}</h1>
          <p className="text-muted-foreground mb-4">
            {unavailable
              ? 'We could not load the channel list right now. Please try again in a little while.'
              : 'This channel may no longer be available.'}
          </p>
          <Button onClick={() => navigate(`/${lang}/watch/${countrySlug}`)}>
            Browse {countryData.name} channels
          </Button>
        </div>
      </div>
    );
  }

  if (!currentChannel) return null;

  const copyLang = resolveCopyLang(lang);
  const categoryLabel = (currentChannel.category || 'live TV').toLowerCase();
  const channelH1 = buildLocalizedHeading({
    lang: copyLang,
    pageType: 'channel',
    vars: { s: currentChannel.name, c: countryData.name, t: categoryLabel },
  });

  // Facts from iptv-org's channel database and Wikidata/Wikipedia, matched by tvg-id.
  const details = loaderData?.details ?? null;
  const facts = details?.facts ?? null;
  const wiki = facts?.wiki;
  const aboutText = buildAboutText({
    name: currentChannel.name,
    countryName: countryData.name,
    category: currentChannel.category,
    facts,
  });
  const sameLanguage = details?.sameLanguage ?? [];
  const status = details?.status ?? null;

  return (
    <div className="min-h-screen bg-background text-foreground">

      <ChannelJsonLd
        channelName={currentChannel.name}
        countryName={countryData.name}
        countrySlug={countrySlug || ''}
        channelSlug={channelSlug || ''}
        category={currentChannel.category}
        logo={currentChannel.logo}
        lang={lang || 'en'}
        facts={facts}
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
          {currentChannel.url ? (
            <InlineVideoPlayer channel={currentChannel} />
          ) : (
            <div className="aspect-video w-full rounded-lg bg-secondary/50 flex flex-col items-center justify-center text-center p-6">
              <Tv className="w-10 h-10 mb-3 text-muted-foreground" />
              <p className="font-medium">The stream is temporarily unavailable</p>
              <p className="text-sm text-muted-foreground">We could not reach the stream list. Please try again in a little while.</p>
            </div>
          )}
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
            <h1 className="text-2xl font-bold mb-1">{channelH1}</h1>
            <div className="flex items-center gap-3 text-sm text-muted-foreground mb-3">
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
              {currentChannel.url && (
                <Button variant="outline" size="sm" onClick={() => handleFavorite(currentChannel)}>
                  <Heart className={`w-4 h-4 mr-1 ${isFavorite(currentChannel.url) ? 'fill-red-500 text-red-500' : ''}`} />
                  {isFavorite(currentChannel.url) ? 'Saved' : 'Save'}
                </Button>
              )}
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


        {/* Facts about this channel from iptv-org and Wikidata/Wikipedia. No generated filler text. */}
        <section className="prose prose-sm prose-invert max-w-none mb-8">
          <h2>About {currentChannel.name}</h2>
          <p>
            {aboutText}
            {currentChannel.notAlways && ' This stream is not on air 24 hours a day, so it may be offline when you visit.'}
            {currentChannel.geoBlocked && ` The broadcaster limits this stream to viewers in ${countryData.name}.`}
          </p>
          {(wiki?.extract || wiki?.description) && (
            <p>
              {wiki.extract ?? `${wiki.description!.charAt(0).toUpperCase()}${wiki.description!.slice(1)}.`}{' '}
              <span className="text-xs text-muted-foreground">
                (Source:{' '}
                <a href={wiki.extract && wiki.wikipedia ? wiki.wikipedia : wiki.source} target="_blank" rel="noopener noreferrer">
                  {wiki.extract && wiki.wikipedia ? 'Wikipedia' : 'Wikidata'}
                </a>
                )
              </span>
            </p>
          )}
          <table className="not-prose w-full text-sm my-4 border-collapse">
            <caption className="sr-only">{currentChannel.name} facts</caption>
            <tbody className="[&_th]:py-1.5 [&_th]:pr-4 [&_th]:text-left [&_th]:font-normal [&_th]:text-muted-foreground [&_th]:align-top [&_td]:py-1.5 [&_tr]:border-b [&_tr]:border-border/40">
              {facts?.owners?.length ? (
                <tr><th scope="row">Owner</th><td>{facts.owners.join(', ')}</td></tr>
              ) : null}
              {facts?.languages?.length ? (
                <tr><th scope="row">Language</th><td>{facts.languages.join(', ')}</td></tr>
              ) : null}
              {facts?.launched ? (
                <tr><th scope="row">Launched</th><td>{facts.launched}</td></tr>
              ) : null}
              {facts?.website ? (
                <tr>
                  <th scope="row">Website</th>
                  <td>
                    <a href={facts.website} target="_blank" rel="nofollow noopener noreferrer" className="text-primary hover:underline">
                      {websiteLabel(facts.website)}
                    </a>
                  </td>
                </tr>
              ) : null}
              <tr><th scope="row">Country</th><td>{facts?.city ? `${facts.city}, ${countryData.name}` : countryData.name}</td></tr>
              <tr>
                <th scope="row">Category</th>
                <td>
                  {facts?.categories?.length
                    ? facts.categories.join(', ')
                    : isPlaceholderCategory(currentChannel.category)
                      ? 'General'
                      : currentChannel.category}
                </td>
              </tr>
              {currentChannel.quality && (
                <tr><th scope="row">Stream quality</th><td>{currentChannel.quality}</td></tr>
              )}
              <tr>
                <th scope="row">Availability</th>
                <td>{currentChannel.geoBlocked ? 'Geo-blocked' : currentChannel.notAlways ? 'Part-time' : '24/7'}</td>
              </tr>
            </tbody>
          </table>
          {status && (
            <p className="text-xs text-muted-foreground">
              Stream status: {status.online ? 'online' : 'offline'}, last checked{' '}
              <time dateTime={status.checkedAt}>
                {new Date(status.checkedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' })} UTC
              </time>
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            {facts ? (
              <>
                Channel facts from the{' '}
                <a href="https://github.com/iptv-org/database" target="_blank" rel="noopener noreferrer">iptv-org database</a>
                {wiki && (
                  <>
                    {' '}and{' '}
                    <a href={wiki.source} target="_blank" rel="noopener noreferrer">Wikidata</a>
                  </>
                )}
                . The stream is listed in the community-maintained{' '}
              </>
            ) : (
              <>The stream is listed in the community-maintained{' '}</>
            )}
            <a href="https://github.com/iptv-org/iptv" target="_blank" rel="noopener noreferrer">iptv-org</a> playlists.
          </p>
          <h3>How to watch {currentChannel.name}</h3>
          <ol>
            <li>Press play on the stream embedded above — it starts instantly.</li>
            <li>No account, payment, or download is ever required.</li>
            <li>Works on desktop, tablet and mobile browsers.</li>
            <li>Tap the heart to save {currentChannel.name} to your favorites for one-click access next visit.</li>
          </ol>
          {matchedGenre && !isPlaceholderCategory(currentChannel.category) && (
            <p>
              Looking for more {matchedGenre.name.toLowerCase()} channels?{' '}
              <Link to={`/${lang}/watch/${countrySlug}/genre/${matchedGenre.slug}`} className="text-primary hover:underline">
                Browse every free {matchedGenre.name.toLowerCase()} TV channel from {countryData.name}
              </Link>.
            </p>
          )}
        </section>

        <GoogleAd />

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
                    <li key={`${s.countrySlug}-${s.slug}`}>
                      <Link
                        to={`/${lang}/watch/${s.countrySlug}/${s.slug}`}
                        className="text-primary hover:underline"
                      >
                        {s.name}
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
                        to={`/${lang}/watch/${countrySlug}/${ch.slug}`}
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

        {/* Indexable channels in the same language (from the server-side catalog) */}
        {sameLanguage.length > 0 && facts?.languages?.[0] && (
          <section className="mb-8">
            <h2 className="text-lg font-bold mb-3">More channels in {facts.languages[0]}</h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {sameLanguage.map(ch => (
                <li key={`${ch.countrySlug}-${ch.slug}`}>
                  <Link
                    to={`/${lang}/watch/${ch.countrySlug}/${ch.slug}`}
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
                      <p className="text-xs text-muted-foreground truncate">{ch.countryName}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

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
                  to={`/${lang}/watch/${countrySlug}/${ch.slug}`}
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
