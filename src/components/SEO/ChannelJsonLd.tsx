import { useEffect } from 'react';

interface ChannelJsonLdProps {
  channelName: string;
  countryName: string;
  countrySlug: string;
  channelSlug: string;
  category?: string;
  logo?: string;
  lang: string;
}

/**
 * Injects VideoObject + BroadcastEvent JSON-LD for individual channel pages.
 * This enables rich video snippets and live badge in Google Search results.
 */
export const ChannelJsonLd = ({
  channelName,
  countryName,
  countrySlug,
  channelSlug,
  category,
  logo,
  lang,
}: ChannelJsonLdProps) => {
  useEffect(() => {
    const baseUrl = 'https://cartotv.com';
    const pageUrl = `${baseUrl}/${lang}/watch/${countrySlug}/${channelSlug}`;

    const schemas = [
      // VideoObject with BroadcastEvent for live badge
      {
        "@context": "https://schema.org",
        "@type": "VideoObject",
        "name": `${channelName} - Live Stream`,
        "description": `Watch ${channelName} live for free from ${countryName}. Stream ${category || 'TV'} content online with no registration on CartoTV.`,
        "thumbnailUrl": logo || `${baseUrl}/og-image.png`,
        "uploadDate": "2024-01-01",
        "contentUrl": pageUrl,
        "embedUrl": pageUrl,
        "duration": "P0D",
        "interactionStatistic": {
          "@type": "InteractionCounter",
          "interactionType": { "@type": "WatchAction" },
          "userInteractionCount": 0
        },
        "publication": {
          "@type": "BroadcastEvent",
          "isLiveBroadcast": true,
          "startDate": "2024-01-01",
          "name": `${channelName} Live`
        },
        "potentialAction": {
          "@type": "WatchAction",
          "target": pageUrl
        },
        "inLanguage": lang,
        "isFamilyFriendly": true,
        ...(category && { "genre": category })
      },
      // BreadcrumbList
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": "Home",
            "item": `${baseUrl}/${lang}`
          },
          {
            "@type": "ListItem",
            "position": 2,
            "name": "Watch",
            "item": `${baseUrl}/${lang}/watch`
          },
          {
            "@type": "ListItem",
            "position": 3,
            "name": countryName,
            "item": `${baseUrl}/${lang}/watch/${countrySlug}`
          },
          {
            "@type": "ListItem",
            "position": 4,
            "name": channelName,
            "item": pageUrl
          }
        ]
      },
      // TVSeries for richer entity understanding
      {
        "@context": "https://schema.org",
        "@type": "TVSeries",
        "name": channelName,
        "description": `Live television channel from ${countryName}`,
        "countryOfOrigin": {
          "@type": "Country",
          "name": countryName
        },
        ...(category && { "genre": category }),
        "url": pageUrl,
        "potentialAction": {
          "@type": "WatchAction",
          "target": {
            "@type": "EntryPoint",
            "urlTemplate": pageUrl,
            "actionPlatform": [
              "http://schema.org/DesktopWebPlatform",
              "http://schema.org/MobileWebPlatform"
            ]
          },
          "expectsAcceptanceOf": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD",
            "availability": "https://schema.org/InStock"
          }
        }
      }
    ];

    // Inject scripts
    const scriptElements: HTMLScriptElement[] = [];
    schemas.forEach((schema, i) => {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-channel-jsonld', `channel-${i}`);
      script.textContent = JSON.stringify(schema);
      document.head.appendChild(script);
      scriptElements.push(script);
    });

    return () => {
      scriptElements.forEach(el => el.remove());
    };
  }, [channelName, countryName, countrySlug, channelSlug, category, logo, lang]);

  return null;
};
