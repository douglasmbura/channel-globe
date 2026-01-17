import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { languages } from '@/i18n/config';

interface SEOHeadProps {
  titleKey?: string;
  descriptionKey?: string;
  defaultTitle?: string;
  defaultDescription?: string;
}

export const SEOHead = ({ 
  titleKey = 'seo.title',
  descriptionKey = 'seo.description',
  defaultTitle = 'Carto TV - Live TV Streaming Worldwide',
  defaultDescription = 'Watch 10,000+ free TV channels from 179 countries. Browse on an interactive 3D satellite globe.'
}: SEOHeadProps) => {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  
  const baseUrl = 'https://cartotv.com';
  const currentLang = i18n.language;
  
  // Get the path without language prefix for building alternate URLs
  const getPathWithoutLang = () => {
    const pathParts = location.pathname.split('/').filter(Boolean);
    const firstPart = pathParts[0];
    const isLangPrefix = languages.some(l => l.code === firstPart);
    
    if (isLangPrefix) {
      return '/' + pathParts.slice(1).join('/');
    }
    return location.pathname;
  };

  const pathWithoutLang = getPathWithoutLang();
  const canonicalUrl = `${baseUrl}/${currentLang}${pathWithoutLang === '/' ? '' : pathWithoutLang}`;

  useEffect(() => {
    // Update document title
    const title = t(titleKey, { defaultValue: defaultTitle });
    document.title = title;

    // Update meta description
    const description = t(descriptionKey, { defaultValue: defaultDescription });
    let metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', description);
    }

    // Update OG tags
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', title);
    
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', description);

    // Update Twitter tags
    const twitterTitle = document.querySelector('meta[name="twitter:title"]');
    if (twitterTitle) twitterTitle.setAttribute('content', title);
    
    const twitterDesc = document.querySelector('meta[name="twitter:description"]');
    if (twitterDesc) twitterDesc.setAttribute('content', description);

    // Set document language and direction
    const currentLangData = languages.find(l => l.code === currentLang);
    document.documentElement.lang = currentLang;
    document.documentElement.dir = currentLangData?.dir || 'ltr';

    // Remove existing hreflang tags
    document.querySelectorAll('link[hreflang]').forEach(el => el.remove());
    document.querySelector('link[rel="canonical"]')?.remove();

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

    // Cleanup on unmount
    return () => {
      document.querySelectorAll('link[hreflang]').forEach(el => el.remove());
      document.querySelector('link[rel="canonical"]')?.remove();
    };
  }, [currentLang, location.pathname, t, titleKey, descriptionKey, defaultTitle, defaultDescription, canonicalUrl, pathWithoutLang]);

  return null;
};
