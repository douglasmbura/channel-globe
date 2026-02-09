/**
 * CrawlerContent renders hidden semantic HTML per page.
 * This provides unique, indexable text content for each route,
 * helping search engines differentiate SPA pages.
 * 
 * The content is visually hidden but accessible to crawlers.
 */

import { useTranslation } from 'react-i18next';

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
  const { t } = useTranslation();

  return (
    <div style={srOnlyStyle} aria-hidden="true" role="presentation">
      {pageType === 'home' && (
        <article>
          <h1>{t('seo.title', { defaultValue: 'Carto TV - Live TV Streaming Worldwide' })}</h1>
          <p>{t('seo.description', { defaultValue: 'Watch 10,000+ free TV channels from 179 countries. Browse on an interactive 3D satellite globe.' })}</p>
          <section>
            <h2>Free Live TV Streaming</h2>
            <p>Carto TV offers free access to over 10,000 live television channels from 179 countries worldwide. Browse channels using our interactive 3D satellite globe interface. Watch News, Sports, Entertainment, Movies, Music, Kids content, and Documentaries — no registration or subscription required.</p>
          </section>
          <section>
            <h2>Available Categories</h2>
            <ul>
              <li>Live News Channels</li>
              <li>Sports Streaming</li>
              <li>Entertainment &amp; Movies</li>
              <li>Kids &amp; Family</li>
              <li>Music Channels</li>
              <li>Documentary Channels</li>
            </ul>
          </section>
          <nav>
            <a href="/en/who-we-are">About Carto TV</a>
            <a href="/en/terms">Terms of Service</a>
            <a href="/en/privacy">Privacy Policy</a>
          </nav>
        </article>
      )}

      {pageType === 'about' && (
        <article>
          <h1>{t('about.seo.title', { defaultValue: 'About Carto TV - Who We Are' })}</h1>
          <p>{t('about.seo.description', { defaultValue: 'Learn about Carto TV\'s mission to provide free live TV streaming worldwide.' })}</p>
          <section>
            <h2>Our Mission</h2>
            <p>Carto TV is dedicated to providing free access to live television from around the world. Our innovative 3D globe interface lets you explore and watch TV channels from 179 countries without registration.</p>
          </section>
          <nav>
            <a href="/en">Back to Globe</a>
            <a href="/en/terms">Terms of Service</a>
            <a href="/en/privacy">Privacy Policy</a>
          </nav>
        </article>
      )}

      {pageType === 'terms' && (
        <article>
          <h1>{t('terms.seo.title', { defaultValue: 'Terms of Service - Carto TV' })}</h1>
          <p>{t('terms.seo.description', { defaultValue: 'Read the terms and conditions for using Carto TV\'s free live TV streaming service.' })}</p>
          <section>
            <h2>Terms of Service</h2>
            <p>These terms govern your use of the Carto TV free live television streaming platform. By using our service, you agree to these terms.</p>
          </section>
          <nav>
            <a href="/en">Home</a>
            <a href="/en/privacy">Privacy Policy</a>
          </nav>
        </article>
      )}

      {pageType === 'privacy' && (
        <article>
          <h1>{t('privacy.seo.title', { defaultValue: 'Privacy Policy - Carto TV' })}</h1>
          <p>{t('privacy.seo.description', { defaultValue: 'Learn how Carto TV protects your privacy with minimal data collection.' })}</p>
          <section>
            <h2>Privacy Policy</h2>
            <p>Carto TV is committed to protecting your privacy. We collect minimal data and require no registration. Learn about our cookie policy, data protection practices, and your rights.</p>
          </section>
          <nav>
            <a href="/en">Home</a>
            <a href="/en/terms">Terms of Service</a>
          </nav>
        </article>
      )}
    </div>
  );
};
