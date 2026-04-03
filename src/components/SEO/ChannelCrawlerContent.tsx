/**
 * Hidden semantic HTML for channel and country pages.
 * Provides unique indexable content per page for search engine crawlers.
 */

import { toChannelSlug } from '@/utils/channelSlug';

interface Channel {
  name: string;
  category?: string;
  url: string;
}

interface ChannelCrawlerContentProps {
  type: 'channel' | 'country' | 'watch-index';
  channelName?: string;
  countryName?: string;
  countrySlug?: string;
  category?: string;
  lang?: string;
  channels?: Channel[];
  relatedChannels?: Channel[];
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

export const ChannelCrawlerContent = ({
  type,
  channelName,
  countryName,
  countrySlug,
  category,
  lang = 'en',
  channels = [],
  relatedChannels = [],
}: ChannelCrawlerContentProps) => {
  return (
    <div style={srOnlyStyle} aria-hidden="true" role="presentation">
      {type === 'channel' && channelName && countryName && (
        <article>
          <h1>Watch {channelName} Live - Free Stream from {countryName}</h1>
          <p>
            Stream {channelName} live online for free on CartoTV. {channelName} is a
            {category ? ` ${category.toLowerCase()}` : ''} channel from {countryName}.
            No registration, no subscription, no downloads required.
          </p>
          <section>
            <h2>About {channelName}</h2>
            <p>
              {channelName} broadcasts from {countryName} and is available to watch free online.
              CartoTV provides instant access to live TV channels from {countryName} and 178 other countries.
            </p>
          </section>
          <section>
            <h2>How to Watch {channelName}</h2>
            <ol>
              <li>Click play to start streaming {channelName} instantly</li>
              <li>No account or payment required</li>
              <li>Works on desktop, tablet, and mobile</li>
              <li>Save to favorites for quick access</li>
            </ol>
          </section>
          {relatedChannels.length > 0 && (
            <nav>
              <h3>More {category || 'TV'} Channels from {countryName}</h3>
              <ul>
                {relatedChannels.slice(0, 20).map((ch, i) => (
                  <li key={i}>
                    <a href={`/${lang}/watch/${countrySlug}/${toChannelSlug(ch.name)}`}>
                      Watch {ch.name} Live
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <nav>
            <a href={`/${lang}/watch/${countrySlug}`}>All {countryName} TV Channels</a>
            <a href={`/${lang}/watch`}>Browse All Countries</a>
            <a href={`/${lang}`}>CartoTV Home</a>
          </nav>
        </article>
      )}

      {type === 'country' && countryName && (
        <article>
          <h1>Watch {countryName} TV Channels - Free Live Stream</h1>
          <p>
            Stream live TV channels from {countryName} for free on CartoTV.
            Watch news, sports, entertainment, and more from {countryName} online.
          </p>
          {channels.length > 0 && (
            <nav>
              <h2>Available Channels from {countryName}</h2>
              <ul>
                {channels.slice(0, 50).map((ch, i) => (
                  <li key={i}>
                    <a href={`/${lang}/watch/${countrySlug}/${toChannelSlug(ch.name)}`}>
                      {ch.name}{ch.category ? ` - ${ch.category}` : ''}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </article>
      )}
    </div>
  );
};
