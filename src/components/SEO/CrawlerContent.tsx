/**
 * CrawlerContent renders hidden semantic HTML per page.
 * This provides unique, indexable text content for each route,
 * helping search engines differentiate SPA pages.
 * 
 * The content is visually hidden but accessible to crawlers.
 * All text is localized via i18n translation keys.
 */

import { useTranslation } from 'react-i18next';
import { useParams } from '@/lib/router-compat';

type PageType = 'home' | 'about' | 'terms' | 'privacy';

interface CrawlerContentProps {
  pageType: PageType;
}

const srOnlyStyle: React.CSSProperties = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  padding: 0,
  margin: '-1px',
  overflow: 'hidden',
  clip: 'rect(0,0,0,0)',
  whiteSpace: 'nowrap',
  borderWidth: 0,
};

export const CrawlerContent = ({ pageType }: CrawlerContentProps) => {
  const { i18n } = useTranslation();
  const { lang = 'en' } = useParams<{ lang: string }>();
  const t = i18n.getFixedT(lang);

  return (
    <div style={srOnlyStyle}>
      {pageType === 'home' && (
        <article>
          <h1>{t('seo.title')}</h1>
          <p>{t('seo.description')}</p>
          <section>
            <h3>{t('crawler.home.streamingTitle')}</h3>
            <p>{t('crawler.home.streamingText')}</p>
          </section>
          <section>
            <h3>{t('crawler.home.categoriesTitle')}</h3>
            <ul>
              <li>{t('crawler.home.news')}</li>
              <li>{t('crawler.home.sports')}</li>
              <li>{t('crawler.home.entertainment')}</li>
              <li>{t('crawler.home.kids')}</li>
              <li>{t('crawler.home.music')}</li>
              <li>{t('crawler.home.documentary')}</li>
            </ul>
          </section>
          <nav>
            <a href={`/${lang}/who-we-are`}>{t('crawler.nav.about')}</a>
            <a href={`/${lang}/terms`}>{t('crawler.nav.terms')}</a>
            <a href={`/${lang}/privacy`}>{t('crawler.nav.privacy')}</a>
          </nav>
        </article>
      )}

      {pageType === 'about' && (
        <article>
          <h2>{t('about.seo.title')}</h2>
          <p>{t('about.seo.description')}</p>
          <section>
            <h3>{t('about.mission.title')}</h3>
            <p>{t('crawler.about.missionText')}</p>
          </section>
          <nav>
            <a href={`/${lang}`}>{t('crawler.nav.backToGlobe')}</a>
            <a href={`/${lang}/terms`}>{t('crawler.nav.terms')}</a>
            <a href={`/${lang}/privacy`}>{t('crawler.nav.privacy')}</a>
          </nav>
        </article>
      )}

      {pageType === 'terms' && (
        <article>
          <h2>{t('terms.seo.title')}</h2>
          <p>{t('terms.seo.description')}</p>
          <section>
            <h3>{t('terms.title')}</h3>
            <p>{t('crawler.terms.text')}</p>
          </section>
          <nav>
            <a href={`/${lang}`}>{t('crawler.nav.home')}</a>
            <a href={`/${lang}/privacy`}>{t('crawler.nav.privacy')}</a>
          </nav>
        </article>
      )}

      {pageType === 'privacy' && (
        <article>
          <h2>{t('privacy.seo.title')}</h2>
          <p>{t('privacy.seo.description')}</p>
          <section>
            <h3>{t('privacy.title')}</h3>
            <p>{t('crawler.privacy.text')}</p>
          </section>
          <nav>
            <a href={`/${lang}`}>{t('crawler.nav.home')}</a>
            <a href={`/${lang}/terms`}>{t('crawler.nav.terms')}</a>
          </nav>
        </article>
      )}
    </div>
  );
};
