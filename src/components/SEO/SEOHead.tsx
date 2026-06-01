import { useEffect, useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { languages } from '@/i18n/config';

type PageType = 'home' | 'about' | 'terms' | 'privacy';

interface SEOHeadProps {
  titleKey?: string;
  descriptionKey?: string;
  defaultTitle?: string;
  defaultDescription?: string;
  pageType?: PageType;
  /** Force canonical URL to point to a specific language version (e.g. 'en' for English-only content) */
  canonicalLang?: string;
  /** Open Graph type — defaults to 'website'. Use 'article' for blog posts. */
  ogType?: string;
}

interface PageSEOConfig {
  jsonLdType: string;
  breadcrumbName: string;
}

// Map our short language codes to BCP-47-ish locales used by Open Graph.
const OG_LOCALE: Record<string, string> = {
  en: 'en_US', es: 'es_ES', fr: 'fr_FR', pt: 'pt_BR', ar: 'ar_AR',
  de: 'de_DE', hi: 'hi_IN', zh: 'zh_CN', sw: 'sw_KE', id: 'id_ID', ru: 'ru_RU',
};

const PAGE_CONFIG: Record<PageType, PageSEOConfig> = {
  home: {
    jsonLdType: 'WebApplication',
    breadcrumbName: 'Home',
  },
  about: {
    jsonLdType: 'AboutPage',
    breadcrumbName: 'Who We Are',
  },
  terms: {
    jsonLdType: 'WebPage',
    breadcrumbName: 'Terms of Service',
  },
  privacy: {
    jsonLdType: 'WebPage',
    breadcrumbName: 'Privacy Policy',
  }
};

export const SEOHead = ({ 
  titleKey = 'seo.title',
  descriptionKey = 'seo.description',
  defaultTitle = 'Carto TV - Live TV Streaming Worldwide',
  defaultDescription = 'Watch 10,000+ free TV channels from 179 countries. Browse on an interactive 3D satellite globe.',
  pageType = 'home',
  canonicalLang,
  ogType = 'website',
}: SEOHeadProps) => {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  
  const baseUrl = 'https://cartotv.com';
  const routeLang = location.pathname.split('/').filter(Boolean)[0];
  const currentLang = languages.some(l => l.code === routeLang) ? routeLang : i18n.language;
  const currentLangData = languages.find(l => l.code === currentLang);
  
  // Get the path without language prefix for building alternate URLs
  const pathWithoutLang = useMemo(() => {
    const pathParts = location.pathname.split('/').filter(Boolean);
    const firstPart = pathParts[0];
    const isLangPrefix = languages.some(l => l.code === firstPart);
    
    if (isLangPrefix) {
      return '/' + pathParts.slice(1).join('/');
    }
    return location.pathname;
  }, [location.pathname]);

  const canonicalLangCode = canonicalLang || currentLang;
  const canonicalUrl = `${baseUrl}/${canonicalLangCode}${pathWithoutLang === '/' ? '' : pathWithoutLang}`;
  const ogImageUrl = `${baseUrl}/og-image.png`;
  const title = t(titleKey, { defaultValue: defaultTitle });
  const description = t(descriptionKey, { defaultValue: defaultDescription });
  // When canonicalLang is set, content is consolidated — every hreflang must point
  // to the canonical language URL so hreflang and canonical agree.
  const alternateLinks = languages.map((lang) => {
    const targetLang = canonicalLang || lang.code;
    return {
      rel: 'alternate',
      hreflang: lang.code,
      href: `${baseUrl}/${targetLang}${pathWithoutLang === '/' ? '' : pathWithoutLang}`,
    };
  });
  const xDefaultLang = canonicalLang || 'en';
  const xDefaultHref = `${baseUrl}/${xDefaultLang}${pathWithoutLang === '/' ? '' : pathWithoutLang}`;
  
  const pageConfig = PAGE_CONFIG[pageType];

  useEffect(() => {
    document.querySelectorAll('link[rel="canonical"]:not([data-rh])').forEach(el => el.remove());
    document.querySelectorAll('link[hreflang]:not([data-rh])').forEach(el => el.remove());
    document.querySelectorAll('script[data-prerender]:not([data-rh]), script[data-seo-jsonld]:not([data-rh])').forEach(el => el.remove());
    document.querySelectorAll([
      'meta[name="description"]:not([data-rh])',
      'meta[property="og:title"]:not([data-rh])',
      'meta[property="og:description"]:not([data-rh])',
      'meta[property="og:url"]:not([data-rh])',
      'meta[property="og:image"]:not([data-rh])',
      'meta[property="og:type"]:not([data-rh])',
      'meta[property="og:site_name"]:not([data-rh])',
      'meta[property="og:locale"]:not([data-rh])',
      'meta[property="og:locale:alternate"]:not([data-rh])',
      'meta[name="twitter:card"]:not([data-rh])',
      'meta[name="twitter:title"]:not([data-rh])',
      'meta[name="twitter:description"]:not([data-rh])',
      'meta[name="twitter:image"]:not([data-rh])',
    ].join(',')).forEach(el => el.remove());
  }, [location.pathname]);

  // Generate JSON-LD structured data based on page type
  const generateJsonLd = useMemo(() => {
    const title = t(titleKey, { defaultValue: defaultTitle });
    const description = t(descriptionKey, { defaultValue: defaultDescription });
    
    const organizationSchema = {
      "@context": "https://schema.org",
      "@type": "Organization",
      "name": "Carto TV",
      "url": baseUrl,
      "logo": `${baseUrl}/favicon.png`,
      "sameAs": [
        "https://x.com/CartoTv1",
        "https://www.facebook.com/cartotv1"
      ],
      "contactPoint": {
        "@type": "ContactPoint",
        "email": "hello@cartotv.com",
        "contactType": "customer service"
      }
    };

    const breadcrumbSchema = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": `${baseUrl}/${currentLang}`
        },
        ...(pageType !== 'home' ? [{
          "@type": "ListItem",
          "position": 2,
          "name": pageConfig.breadcrumbName,
          "item": canonicalUrl
        }] : [])
      ]
    };

    let pageSchema: object;

    switch (pageType) {
      case 'home':
        pageSchema = {
          "@context": "https://schema.org",
          "@type": "WebApplication",
          "name": "Carto TV",
          "description": description,
          "url": canonicalUrl,
          "applicationCategory": "Entertainment",
          "operatingSystem": "Any",
          "browserRequirements": "Requires JavaScript",
          "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
          },
          "aggregateRating": {
            "@type": "AggregateRating",
            "ratingValue": "4.8",
            "ratingCount": "1250"
          },
          "inLanguage": languages.map(l => l.code)
        };
        break;
      
      case 'about':
        pageSchema = {
          "@context": "https://schema.org",
          "@type": "AboutPage",
          "name": title,
          "description": description,
          "url": canonicalUrl,
          "datePublished": "2024-01-01",
          "dateModified": "2025-01-01",
          "publisher": {
            "@type": "Organization",
            "name": "Carto TV",
            "url": baseUrl,
            "logo": {
              "@type": "ImageObject",
              "url": `${baseUrl}/favicon.png`
            }
          },
          "mainEntity": {
            "@type": "Organization",
            "name": "Carto TV",
            "description": "A platform dedicated to providing free access to live television channels from around the world through an innovative 3D globe interface.",
            "foundingDate": "2024",
            "knowsAbout": ["Live TV Streaming", "International Television", "Free Broadcasting", "Global Media Access"],
            "slogan": "Live streaming worldwide"
          },
          "speakable": {
            "@type": "SpeakableSpecification",
            "cssSelector": ["h1", "h2", ".mission-text"]
          },
          "inLanguage": currentLang
        };
        break;
      
      case 'terms':
        pageSchema = {
          "@context": "https://schema.org",
          "@type": "WebPage",
          "name": title,
          "description": description,
          "url": canonicalUrl,
          "datePublished": "2024-01-01",
          "dateModified": "2025-01-01",
          "inLanguage": currentLang,
          "isPartOf": {
            "@type": "WebSite",
            "name": "Carto TV",
            "url": baseUrl
          },
          "publisher": {
            "@type": "Organization",
            "name": "Carto TV"
          },
          "mainContentOfPage": {
            "@type": "WebPageElement",
            "cssSelector": ".glass-panel"
          },
          "specialty": "Terms and Conditions for Free TV Streaming Service",
          "about": {
            "@type": "Thing",
            "name": "Terms of Service",
            "description": "Legal agreement governing use of Carto TV free streaming platform"
          }
        };
        break;
      
      case 'privacy':
        pageSchema = {
          "@context": "https://schema.org",
          "@type": "WebPage",
          "name": title,
          "description": description,
          "url": canonicalUrl,
          "datePublished": "2024-01-01",
          "dateModified": "2025-01-01",
          "inLanguage": currentLang,
          "isPartOf": {
            "@type": "WebSite",
            "name": "Carto TV",
            "url": baseUrl
          },
          "publisher": {
            "@type": "Organization",
            "name": "Carto TV"
          },
          "mainContentOfPage": {
            "@type": "WebPageElement",
            "cssSelector": ".glass-panel"
          },
          "specialty": "Privacy and Data Protection Policy",
          "about": {
            "@type": "Thing",
            "name": "Privacy Policy",
            "description": "How Carto TV protects user privacy with minimal data collection and no registration requirements"
          },
          "mentions": [
            { "@type": "Thing", "name": "Cookie Policy" },
            { "@type": "Thing", "name": "Data Protection" },
            { "@type": "Thing", "name": "GDPR" },
            { "@type": "Thing", "name": "User Rights" }
          ]
        };
        break;
      
      default:
        pageSchema = {
          "@context": "https://schema.org",
          "@type": "WebPage",
          "name": title,
          "description": description,
          "url": canonicalUrl,
          "inLanguage": currentLang
        };
    }

    // Add FAQPage schema for about page
    const additionalSchemas: object[] = [];
    
    if (pageType === 'home') {
      additionalSchemas.push({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
          {
            "@type": "Question",
            "name": "Is Carto TV free to use?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Yes, Carto TV is completely free. No registration or subscription is required to watch any of our 10,000+ channels from 179 countries."
            }
          },
          {
            "@type": "Question",
            "name": "How does Carto TV work?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Carto TV uses an interactive 3D satellite globe interface. Simply click on any country marker to browse and stream live TV channels from that location."
            }
          },
          {
            "@type": "Question",
            "name": "What content is available on Carto TV?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "We offer live streaming of News, Sports, Entertainment, Movies across genres including Action, Horror, Sci-Fi, Crime, Comedy and more from around the world."
            }
          }
        ]
      });
    }

    return [organizationSchema, breadcrumbSchema, pageSchema, ...additionalSchemas];
  }, [t, titleKey, descriptionKey, defaultTitle, defaultDescription, pageType, canonicalUrl, currentLang, pageConfig.breadcrumbName]);

  return (
    <Helmet htmlAttributes={{ lang: currentLang, dir: currentLangData?.dir || 'ltr' }}>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonicalUrl} />
      {alternateLinks.map((link) => (
        <link key={link.hreflang} rel={link.rel} hrefLang={link.hreflang} href={link.href} />
      ))}
      <link rel="alternate" hrefLang="x-default" href={xDefaultHref} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={ogImageUrl} />
      <meta property="og:type" content={ogType} />
      <meta property="og:site_name" content="Carto TV" />
      <meta property="og:locale" content={OG_LOCALE[currentLang] || 'en_US'} />
      {languages
        .filter(l => l.code !== currentLang)
        .map(l => (
          <meta key={`og-alt-${l.code}`} property="og:locale:alternate" content={OG_LOCALE[l.code] || l.code} />
        ))}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImageUrl} />
      {generateJsonLd.map((schema, index) => (
        <script key={`${pageType}-${index}`} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Helmet>
  );
};
