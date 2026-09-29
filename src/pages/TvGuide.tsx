import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams, Link } from '@/lib/router-compat';
import { Tv, Play, Loader2, Search, ArrowLeft } from 'lucide-react';
import { parseM3U, Channel, Country } from '@/data/countries';
import { REGIONS } from '@/data/regions';
import { toSlug } from '@/utils/countrySlug';
import { toChannelSlug } from '@/utils/channelSlug';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SEOHead } from '@/components/SEO/SEOHead';
import { GoogleAd } from '@/components/GoogleAd';

interface GuideChannel extends Channel {
  countryName: string;
  countrySlug: string;
  countryFlag: string;
}

/** Countries loaded per region for the guide preview — keeps the page fast. */
const COUNTRIES_PER_REGION = 14;
const CHANNELS_PER_COUNTRY = 8;

const ChannelLogo = ({ logo, name }: { logo?: string; name: string }) => {
  const [errored, setErrored] = useState(false);
  if (logo && !errored) {
    return (
      <img
        src={logo}
        alt={`${name} logo`}
        loading="lazy"
        className="w-full h-full object-contain p-1"
        onError={() => setErrored(true)}
      />
    );
  }
  return <Tv className="w-6 h-6 text-primary" />;
};

const TvGuide = () => {
  const { t } = useTranslation();
  const { lang } = useParams();
  const langPrefix = lang || 'en';

  const [activeRegion, setActiveRegion] = useState(REGIONS[0]?.slug ?? 'africa');
  const [channels, setChannels] = useState<GuideChannel[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const cancelRef = useRef(false);

  const region = useMemo(
    () => REGIONS.find(r => r.slug === activeRegion) ?? REGIONS[0],
    [activeRegion]
  );

  useEffect(() => {
    if (!region) return;
    cancelRef.current = false;
    setChannels([]);
    setLoading(true);

    const picks: Country[] = region.countries.slice(0, COUNTRIES_PER_REGION);
    const collected: GuideChannel[] = [];

    const loadOne = async (country: Country) => {
      try {
        const res = await fetch(country.url);
        if (!res.ok) return;
        const parsed = parseM3U(await res.text());
        const withLogos = parsed.filter(c => !!c.logo).slice(0, CHANNELS_PER_COUNTRY);
        const list = withLogos.length ? withLogos : parsed.slice(0, CHANNELS_PER_COUNTRY);
        collected.push(
          ...list.map(c => ({
            ...c,
            countryName: country.name,
            countrySlug: toSlug(country.name),
            countryFlag: country.flag,
          }))
        );
        if (!cancelRef.current) setChannels([...collected]);
      } catch {
        /* skip unavailable playlists */
      }
    };

    Promise.allSettled(picks.map(loadOne)).then(() => {
      if (!cancelRef.current) setLoading(false);
    });

    return () => { cancelRef.current = true; };
  }, [region]);

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? channels.filter(c => c.name.toLowerCase().includes(q) || c.countryName.toLowerCase().includes(q))
      : channels;
    const map = new Map<string, GuideChannel[]>();
    for (const ch of filtered) {
      const arr = map.get(ch.countryName) ?? [];
      arr.push(ch);
      map.set(ch.countryName, arr);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [channels, query]);

  const title = t('tvGuidePage.seoTitle');
  const description = t('tvGuidePage.seoDescription');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Free TV Guide by Region',
    description,
    url: `https://www.cartotv.com/${langPrefix}/tv-guide`,
    isPartOf: { '@type': 'WebSite', name: 'Carto TV', url: 'https://www.cartotv.com' },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: REGIONS.length,
      itemListElement: REGIONS.map((r, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: `${r.name} TV channels`,
        url: `https://www.cartotv.com/${langPrefix}/tv-guide`,
      })),
    },
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SEOHead
        titleKey="tvGuidePage.seoTitle"
        descriptionKey="tvGuidePage.seoDescription"
        defaultTitle={title}
        defaultDescription={description}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="max-w-5xl mx-auto px-4 py-8">
        <header className="mb-6">
          <Link
            to={`/${langPrefix}`}
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            {t('common.backToGlobe')}
          </Link>
          <h1 className="text-2xl md:text-3xl font-bold">{t('tvGuidePage.heading')}</h1>
          <p className="text-sm text-muted-foreground mt-2 max-w-2xl">
            {t('tvGuidePage.intro')}
          </p>
        </header>

        {/* Region tabs */}
        <nav className="flex flex-wrap gap-2 mb-4" aria-label="Regions">
          {REGIONS.map(r => (
            <Button
              key={r.slug}
              variant={r.slug === activeRegion ? 'default' : 'secondary'}
              size="sm"
              onClick={() => setActiveRegion(r.slug)}
            >
              {r.name}
            </Button>
          ))}
        </nav>

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search channels or countries"
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="pl-9 bg-secondary/50"
            aria-label="Search channels"
          />
        </div>

        {loading && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading live channels…
          </div>
        )}

        {grouped.map(([countryName, list]) => {
          const countrySlug = list[0].countrySlug;
          return (
            <section key={countryName} className="mb-8">
              <div className="flex items-center gap-2 mb-3">
                <img
                  src={list[0].countryFlag}
                  alt={`${countryName} flag`}
                  className="w-7 h-5 object-cover rounded shadow"
                  loading="lazy"
                />
                <h2 className="text-lg font-semibold">{countryName}</h2>
                <Link
                  to={`/${langPrefix}/watch/${countrySlug}`}
                  className="text-xs text-primary hover:underline ml-auto"
                >
                  All {countryName} channels
                </Link>
              </div>
              <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {list.map((ch, i) => (
                  <li key={`${ch.name}-${i}`}>
                    <Link
                      to={`/${langPrefix}/watch/${countrySlug}/${toChannelSlug(ch.name)}`}
                      className="flex flex-col h-full gap-2 p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
                    >
                      <div className="w-full h-16 rounded-md bg-background/60 flex items-center justify-center overflow-hidden">
                        <ChannelLogo logo={ch.logo} name={ch.name} />
                      </div>
                      <span className="text-sm font-medium line-clamp-2">{ch.name}</span>
                      <span className="mt-auto inline-flex items-center gap-1 text-xs text-primary">
                        <Play className="w-3 h-3" /> Watch free
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}

        {!loading && grouped.length === 0 && (
          <p className="text-muted-foreground py-8 text-center">No channels match your search.</p>
        )}

        {/* Full country index for this region */}
        {region && (
          <section className="mt-10 border-t border-border/50 pt-6">
            <h2 className="text-lg font-semibold mb-3">All countries in {region.name}</h2>
            <ul className="flex flex-wrap gap-2">
              {region.countries.map(c => (
                <li key={c.name}>
                  <Link
                    to={`/${langPrefix}/watch/${toSlug(c.name)}`}
                    className="text-xs px-2 py-1 rounded bg-secondary/50 hover:bg-secondary"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-10">
          <GoogleAd />
        </div>
      </div>
    </div>
  );
};

export default TvGuide;
