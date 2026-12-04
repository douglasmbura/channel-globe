/**
 * Visible, server-rendered directory under the globe on the home page.
 *
 * The globe is WebGL, so clicking a country there is not a link search engines can
 * follow. This section gives every country, genre and hub page a real <a href> from
 * the home page, which is the strongest internal link on the site. Countries with no
 * indexable channels are listed as plain text, not links.
 */
import { useTranslation } from 'react-i18next';
import { Link } from '@/lib/router-compat';
import { REGIONS } from '@/data/regions';
import { GENRES } from '@/data/genres';
import { toSlug } from '@/utils/countrySlug';
import { hasIndexableChannels } from '@/data/indexableCountries';

export const HomeDirectory = ({ lang }: { lang: string }) => {
  const { i18n } = useTranslation();
  const t = i18n.getFixedT(lang);

  return (
    <section
      aria-labelledby="home-directory-heading"
      className="relative bg-background text-foreground border-t border-border"
    >
      <div className="max-w-6xl mx-auto px-4 py-10">
        <h1 id="home-directory-heading" className="text-2xl font-bold mb-2">
          {t('home.directory.title', { defaultValue: 'Free live TV channels from around the world' })}
        </h1>
        <p className="text-sm text-muted-foreground mb-6 max-w-3xl">
          {t('seo.description')}
        </p>

        <h3 className="text-lg font-semibold mb-3">
          {t('home.directory.genres', { defaultValue: 'Browse by genre' })}
        </h3>
        <ul className="flex flex-wrap gap-2 mb-8">
          {GENRES.map((g) => (
            <li key={g.slug}>
              <Link
                to={`/${lang}/watch/genre/${g.slug}`}
                className="inline-block px-3 py-1.5 rounded-md bg-secondary/60 hover:bg-secondary text-sm"
              >
                {t(`genrePage.genres.${g.slug}`, { defaultValue: g.name })}
              </Link>
            </li>
          ))}
          <li>
            <Link to={`/${lang}/tv-guide`} className="inline-block px-3 py-1.5 rounded-md bg-secondary/60 hover:bg-secondary text-sm">
              {t('nav.tvGuide', { defaultValue: 'TV Guide' })}
            </Link>
          </li>
          <li>
            <Link to="/en/blog" className="inline-block px-3 py-1.5 rounded-md bg-secondary/60 hover:bg-secondary text-sm">
              {t('nav.blog', { defaultValue: 'Blog' })}
            </Link>
          </li>
        </ul>

        <div className="grid gap-8 md:grid-cols-2">
          {REGIONS.map((region) => (
            <div key={region.slug}>
              <h3 className="text-lg font-semibold mb-3">{region.name}</h3>
              <ul className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1 text-sm">
                {region.countries.map((c) => (
                  <li key={c.name}>
                    {hasIndexableChannels(c.name) ? (
                      <Link to={`/${lang}/watch/${toSlug(c.name)}`} className="hover:text-primary hover:underline">
                        {c.name}
                      </Link>
                    ) : (
                      // No indexable channels: plain text, so crawlers are not sent to an empty page.
                      <span className="text-muted-foreground">
                        {c.name}{' '}
                        <span className="text-xs">({t('countryPage.noChannelsYet', { defaultValue: 'No channels yet' })})</span>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <nav className="mt-10 pt-6 border-t border-border flex flex-wrap gap-4 text-xs text-muted-foreground">
          <Link to={`/${lang}/who-we-are`} className="hover:text-foreground">{t('crawler.nav.about')}</Link>
          <Link to={`/${lang}/terms`} className="hover:text-foreground">{t('crawler.nav.terms')}</Link>
          <Link to={`/${lang}/privacy`} className="hover:text-foreground">{t('crawler.nav.privacy')}</Link>
        </nav>
      </div>
    </section>
  );
};
