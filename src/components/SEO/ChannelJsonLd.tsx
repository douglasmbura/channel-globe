import type { ChannelFacts } from '@/lib/channel-facts';

interface ChannelJsonLdProps {
  channelName: string;
  countryName: string;
  countrySlug: string;
  channelSlug: string;
  category?: string;
  logo?: string;
  lang: string;
  /** iptv-org/Wikidata facts matched by tvg-id (never by name). */
  facts?: ChannelFacts | null;
}

/**
 * Server-renders VideoObject + BroadcastEvent + BroadcastService + TVSeries + BreadcrumbList
 * JSON-LD for individual channel pages. Channel facts (iptv-org + Wikidata, when available) feed
 * description, owner, language, country, sameAs URLs — the highest-value entity signals
 * for Google Knowledge Graph matching.
 */
export const ChannelJsonLd = ({
  channelName,
  countryName,
  countrySlug,
  channelSlug,
  category,
  logo,
  lang,
  facts,
}: ChannelJsonLdProps) => {
  {
    const baseUrl = 'https://cartotv.com';
    const pageUrl = `${baseUrl}/${lang}/watch/${countrySlug}/${channelSlug}`;
    const qid = facts?.wiki?.qid ?? facts?.qid;
    const enrichment = facts
      ? {
          qid,
          description: facts.wiki?.description,
          owner: facts.owners?.[0],
          website: facts.website,
          wikipedia: facts.wiki?.wikipedia,
          language: facts.languages?.[0],
          country: undefined as string | undefined,
        }
      : undefined;

    const description = enrichment?.description
      ? `${enrichment.description}. Watch ${channelName} live for free from ${countryName} on CartoTV.`
      : `Watch ${channelName} live for free from ${countryName}. Stream ${category || 'TV'} content online with no registration on CartoTV.`;

    const broadcasterName = enrichment?.owner || channelName;
    const broadcastLanguage = enrichment?.language;
    const broadcastCountry = enrichment?.country || countryName;

    const sameAs: string[] = [];
    if (enrichment?.qid) sameAs.push(`https://www.wikidata.org/wiki/${enrichment.qid}`);
    if (enrichment?.wikipedia) sameAs.push(enrichment.wikipedia);
    if (enrichment?.website) sameAs.push(enrichment.website);

    // Live broadcast windows: started at midnight UTC today, ends 24h later.
    // Google requires startDate in the past or near-future and endDate in the
    // future for an item to be eligible for the Live badge.
    const now = new Date();
    const startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString();
    const endDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)).toISOString();

    const schemas: object[] = [
      // VideoObject with BroadcastEvent for Live badge eligibility
      {
        "@context": "https://schema.org",
        "@type": "VideoObject",
        "name": `${channelName} - Live Stream`,
        "description": description,
        "thumbnailUrl": logo || `${baseUrl}/og-image.png`,
        "uploadDate": startDate,
        "contentUrl": pageUrl,
        "embedUrl": pageUrl,
        "publication": {
          "@type": "BroadcastEvent",
          "isLiveBroadcast": true,
          "startDate": startDate,
          "endDate": endDate,
          "name": `${channelName} Live`,
        },
        "potentialAction": { "@type": "WatchAction", "target": pageUrl },
        ...(broadcastLanguage && { "inLanguage": broadcastLanguage }),
        "isFamilyFriendly": true,
        ...(category && { "genre": category }),
      },
      // BreadcrumbList
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": `${baseUrl}/${lang}` },
          { "@type": "ListItem", "position": 2, "name": "Watch", "item": `${baseUrl}/${lang}/watch` },
          { "@type": "ListItem", "position": 3, "name": countryName, "item": `${baseUrl}/${lang}/watch/${countrySlug}` },
          { "@type": "ListItem", "position": 4, "name": channelName, "item": pageUrl },
        ],
      },
      // BroadcastService — strongest entity grounding when enriched with sameAs
      {
        "@context": "https://schema.org",
        "@type": "BroadcastService",
        "name": channelName,
        "broadcastDisplayName": channelName,
        ...(broadcastLanguage && { "inLanguage": broadcastLanguage }),
        "areaServed": { "@type": "Country", "name": broadcastCountry },
        "broadcaster": {
          "@type": "Organization",
          "name": broadcasterName,
          ...(enrichment?.website && { "url": enrichment.website }),
        },
        ...(category && { "genre": category }),
        ...(sameAs.length && { "sameAs": sameAs }),
        "potentialAction": { "@type": "WatchAction", "target": pageUrl },
      },
      // TVSeries for richer entity understanding
      {
        "@context": "https://schema.org",
        "@type": "TVSeries",
        "name": channelName,
        "description": description,
        "countryOfOrigin": { "@type": "Country", "name": broadcastCountry },
        ...(category && { "genre": category }),
        "url": pageUrl,
        ...(sameAs.length && { "sameAs": sameAs }),
        "potentialAction": {
          "@type": "WatchAction",
          "target": {
            "@type": "EntryPoint",
            "urlTemplate": pageUrl,
            "actionPlatform": [
              "http://schema.org/DesktopWebPlatform",
              "http://schema.org/MobileWebPlatform",
            ],
          },
          "expectsAcceptanceOf": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD",
            "availability": "https://schema.org/InStock",
          },
        },
      },
    ];

    return (
      <>
        {schemas.map((schema, i) => (
          <script
            key={i}
            type="application/ld+json"
            data-channel-jsonld={`channel-${i}`}
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
          />
        ))}
      </>
    );
  }
};
