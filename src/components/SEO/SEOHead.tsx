import { useEffect, useMemo } from 'react';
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
}

interface PageSEOConfig {
  jsonLdType: string;
  breadcrumbName: string;
  keywords: string[];
}

const PAGE_CONFIG: Record<PageType, PageSEOConfig> = {
  home: {
    jsonLdType: 'WebApplication',
    breadcrumbName: 'Home',
    keywords: [
      'live tv streaming', 'free tv channels', 'watch tv online free', 'international tv channels',
      'global live tv', 'online television', 'free streaming tv', 'world tv channels',
      'live news streaming', 'sports channels free', 'entertainment tv online', 'movie channels',
      '3D globe tv', 'satellite tv streaming', 'tv from any country', 'multilingual tv',
      'no registration tv', 'free live broadcast', '10000 channels', '179 countries tv'
    ]
  },
  about: {
    jsonLdType: 'AboutPage',
    breadcrumbName: 'Who We Are',
    keywords: [
      'about carto tv', 'carto tv mission', 'free global television platform', 'international streaming service',
      'world tv access', 'free tv provider', 'global media platform', '3D globe tv interface',
      'interactive tv map', 'worldwide television access', 'no subscription tv', 'free broadcast platform'
    ]
  },
  terms: {
    jsonLdType: 'WebPage',
    breadcrumbName: 'Terms of Service',
    keywords: [
      'carto tv terms of service', 'streaming terms and conditions', 'tv service agreement',
      'user conduct policy', 'content disclaimer', 'intellectual property rights', 'service usage terms',
      'free tv legal terms', 'streaming platform policy', 'liability disclaimer'
    ]
  },
  privacy: {
    jsonLdType: 'WebPage',
    breadcrumbName: 'Privacy Policy',
    keywords: [
      'carto tv privacy policy', 'streaming privacy', 'data protection policy', 'cookie policy',
      'no registration privacy', 'anonymous streaming', 'user data protection', 'gdpr compliance',
      'minimal data collection', 'privacy-first streaming', 'secure tv streaming', 'browser storage policy'
    ]
  }
};

const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  es: 'Español',
  fr: 'Français',
  pt: 'Português',
  ar: 'العربية',
  de: 'Deutsch',
  hi: 'हिन्दी',
  zh: '中文',
  sw: 'Kiswahili',
  id: 'Bahasa Indonesia',
  ru: 'Русский'
};

export const SEOHead = ({ 
  titleKey = 'seo.title',
  descriptionKey = 'seo.description',
  defaultTitle = 'Carto TV - Live TV Streaming Worldwide',
  defaultDescription = 'Watch 10,000+ free TV channels from 179 countries. Browse on an interactive 3D satellite globe.',
  pageType = 'home'
}: SEOHeadProps) => {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  
  const baseUrl = 'https://cartotv.com';
  const currentLang = i18n.language;
  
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

  const canonicalUrl = `${baseUrl}/${currentLang}${pathWithoutLang === '/' ? '' : pathWithoutLang}`;
  const ogImageUrl = `${baseUrl}/og-image.png`;
  
  const pageConfig = PAGE_CONFIG[pageType];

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
    
    if (pageType === 'about') {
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

  useEffect(() => {
    const title = t(titleKey, { defaultValue: defaultTitle });
    const description = t(descriptionKey, { defaultValue: defaultDescription });

    // Update document title
    document.title = title;

    // Update or create meta tags
    const updateMetaTag = (selector: string, content: string, attr = 'content') => {
      let tag = document.querySelector(selector);
      if (tag) {
        tag.setAttribute(attr, content);
      }
    };

    // Standard meta tags
    updateMetaTag('meta[name="description"]', description);
    updateMetaTag('meta[name="keywords"]', pageConfig.keywords.join(', '));

    // Open Graph tags
    updateMetaTag('meta[property="og:title"]', title);
    updateMetaTag('meta[property="og:description"]', description);
    updateMetaTag('meta[property="og:url"]', canonicalUrl);
    updateMetaTag('meta[property="og:image"]', ogImageUrl);
    updateMetaTag('meta[property="og:locale"]', currentLang);

    // Twitter Card tags
    updateMetaTag('meta[name="twitter:title"]', title);
    updateMetaTag('meta[name="twitter:description"]', description);
    updateMetaTag('meta[name="twitter:image"]', ogImageUrl);

    // Set document language and direction
    const currentLangData = languages.find(l => l.code === currentLang);
    document.documentElement.lang = currentLang;
    document.documentElement.dir = currentLangData?.dir || 'ltr';

    // Remove existing dynamic SEO elements
    document.querySelectorAll('link[hreflang]').forEach(el => el.remove());
    document.querySelector('link[rel="canonical"]')?.remove();
    document.querySelectorAll('script[data-seo-jsonld]').forEach(el => el.remove());

    // Add canonical link
    const canonicalLink = document.createElement('link');
    canonicalLink.rel = 'canonical';
    canonicalLink.href = canonicalUrl;
    document.head.appendChild(canonicalLink);

    // Add hreflang tags for all languages
    languages.forEach((lang) => {
      const hreflangLink = document.createElement('link');
      hreflangLink.rel = 'alternate';
      hreflangLink.hreflang = lang.code;
      hreflangLink.href = `${baseUrl}/${lang.code}${pathWithoutLang === '/' ? '' : pathWithoutLang}`;
      document.head.appendChild(hreflangLink);
    });

    // Add x-default hreflang
    const xDefaultLink = document.createElement('link');
    xDefaultLink.rel = 'alternate';
    xDefaultLink.hreflang = 'x-default';
    xDefaultLink.href = `${baseUrl}/en${pathWithoutLang === '/' ? '' : pathWithoutLang}`;
    document.head.appendChild(xDefaultLink);

    // Add JSON-LD structured data
    generateJsonLd.forEach((schema, index) => {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-seo-jsonld', `${pageType}-${index}`);
      script.textContent = JSON.stringify(schema);
      document.head.appendChild(script);
    });

    // Cleanup on unmount
    return () => {
      document.querySelectorAll('link[hreflang]').forEach(el => el.remove());
      document.querySelector('link[rel="canonical"]')?.remove();
      document.querySelectorAll('script[data-seo-jsonld]').forEach(el => el.remove());
    };
  }, [currentLang, location.pathname, t, titleKey, descriptionKey, defaultTitle, defaultDescription, canonicalUrl, pathWithoutLang, pageConfig.keywords, generateJsonLd, pageType, ogImageUrl]);

  return null;
};
