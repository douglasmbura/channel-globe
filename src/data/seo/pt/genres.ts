// Placeholder translation for PT
// This is initially a copy of the English content.
// Run: bun run scripts/generate-translations.ts
// to generate actual translations from AI.

/**
 * Long-form SEO content per genre. English only by convention
 * (matches existing country-page strategy). UI strings localized via i18n.
 */

export interface GenreSEO {
  title: string;
  description: string;
  longContent: string; // HTML
}

export const GENRE_SEO: Record<string, GenreSEO> = {
  news: {
    title: 'Watch Live News Channels Free Online | CartoTV',
    description: 'Stream live news channels from around the world for free. Breaking news, world headlines, business and politics — no signup required.',
    longContent: `
      <h2>Watch Live News Channels Free Online</h2>
      <p>CartoTV streams hundreds of live news channels from around the globe — from major international networks to local broadcasters covering breaking stories where they happen. Whether you are tracking a developing world event, following business markets, or staying connected to news from your home country, every stream is free, instant, and available without registration.</p>
      <h3>Global News at Your Fingertips</h3>
      <p>Our news catalog spans 24-hour international networks, regional cable news, public service broadcasters, and independent news outlets across more than 150 countries. You can watch English-language coverage from the United States, United Kingdom, Australia and India, switch to French and German European broadcasters, or tune into Spanish, Portuguese, Arabic, Chinese, Hindi and Russian news from their native sources for a perspective the major aggregators rarely show.</p>
      <h3>What You Will Find</h3>
      <p>Live breaking news, world headlines, financial and business reporting, political analysis, weather, sports news, and in-depth documentary journalism. Many channels feature live press conferences, parliamentary sessions, and event coverage as it unfolds. The streams play instantly in your browser — no app installs, no buffering paywalls, no account creation.</p>
      <h3>Why Stream News on CartoTV</h3>
      <p>Cord-cutters, expatriates, students, journalists, and anyone curious about the wider world use CartoTV to bypass traditional cable subscriptions and access primary news sources directly. Pair the news genre with our <a href="/en/watch">country browser</a> to find the local broadcaster nearest to a story you are following, then bookmark your favorite stations for one-click access on every visit.</p>
    `,
  },
  sports: {
    title: 'Watch Free Live Sports Channels Online | CartoTV',
    description: 'Stream free live sports channels online — football, cricket, basketball, tennis, racing and more. No subscription, watch instantly.',
    longContent: `
      <h2>Watch Free Live Sports Channels Online</h2>
      <p>CartoTV brings together free live sports channels from across the world in a single streaming hub. Football matches, cricket tournaments, basketball games, tennis grand slams, motor racing, rugby, baseball, esports and Olympic coverage are all just a click away — with no subscription, no registration, and no regional blackouts to navigate manually.</p>
      <h3>Every Sport, Every Region</h3>
      <p>From Premier League and La Liga coverage on European broadcasters to NBA, NFL and MLB on American networks, IPL and PSL on South Asian channels, and AFL, rugby union and Formula 1 on Oceania and Latin American stations, our sports lineup mirrors the global passion for live competition. Use the search bar to find a specific channel or scroll the curated list to discover something new.</p>
      <h3>Live and On-Demand</h3>
      <p>Most sports channels stream their full broadcast schedule live, including pre-game shows, in-depth analysis, post-match interviews and highlight reels. Niche stations cover combat sports, cycling, winter sports, water sports and the growing world of esports. Whatever the season, there is always a live game streaming somewhere on CartoTV.</p>
      <h3>Stream From Any Device</h3>
      <p>All sports streams play directly in your browser on desktop, mobile and smart TVs — no plugins required. Combine the sports genre view with our <a href="/en/watch">country pages</a> to follow leagues from the broadcasters that cover them best, and never miss a match again.</p>
    `,
  },
  kids: {
    title: 'Free Kids TV Channels - Watch Online | CartoTV',
    description: 'Free kids TV channels online — cartoons, animation, family shows and educational programming streaming live worldwide.',
    longContent: `
      <h2>Free Kids TV Channels Online</h2>
      <p>CartoTV gathers a wide selection of free kids TV channels from broadcasters worldwide — animation studios, family entertainment networks, educational stations and classic cartoon channels — all streaming live in one place. Parents can give children a safe, varied, ad-supported viewing experience without paying for cable bundles or premium streaming subscriptions.</p>
      <h3>Cartoons, Animation and Family Shows</h3>
      <p>Discover beloved animation channels, anime stations from Japan and Korea, Latin American family networks, European children's broadcasters and educational channels that mix entertainment with learning. From preschool programming for the youngest viewers to action and adventure series for older kids, the catalog covers every age band.</p>
      <h3>Multilingual Programming for Bilingual Families</h3>
      <p>Many of our kids channels stream in their original language, which makes CartoTV a useful resource for bilingual families and language learners. Children can enjoy cartoons in Spanish, French, Portuguese, Arabic, Hindi, Mandarin or Russian and pick up vocabulary naturally through familiar stories and characters.</p>
      <h3>Safe, Free, No Account Needed</h3>
      <p>No registration, no payment details, no app downloads. Streams play instantly in your browser. Browse the kids genre below or jump to your <a href="/en/watch">country page</a> to find local family broadcasters from anywhere in the world.</p>
    `,
  },
  entertainment: {
    title: 'Free Entertainment TV Channels Online | CartoTV',
    description: 'Watch free entertainment TV channels online — variety shows, lifestyle, reality TV, talk shows and general entertainment streaming live.',
    longContent: `
      <h2>Free Entertainment TV Channels Online</h2>
      <p>CartoTV streams hundreds of free entertainment channels from broadcasters in more than 150 countries. Variety shows, talk shows, reality TV, lifestyle programming, drama, comedy, game shows and general-interest networks are all available live, instantly, and at no cost.</p>
      <h3>Discover Global Pop Culture</h3>
      <p>Watch the prime-time lineups of major American, European, Asian, African and Latin American broadcasters as they air. Follow the same talk shows and reality competitions millions of viewers tune into every night, or explore international formats — Korean variety, Brazilian telenovelas, Turkish drama, Bollywood entertainment — that have built passionate global audiences.</p>
      <h3>Something for Every Mood</h3>
      <p>Our entertainment catalog covers cooking and food channels, home and garden lifestyle networks, travel programming, fashion and beauty, dating and reality formats, sketch comedy, sitcoms, crime drama and prestige fiction. Use the search to find a specific show or scroll to discover something unexpected.</p>
      <h3>Free, Instant, No Sign-Up</h3>
      <p>Every stream plays directly in your browser on any device. No accounts, no payment details, no installs. Pair the entertainment genre with our <a href="/en/watch">country browser</a> to follow local programming from anywhere in the world, exactly as it airs.</p>
    `,
  },
  music: {
    title: 'Free Music TV Channels - Live Streaming | CartoTV',
    description: 'Stream free music TV channels live — pop, rock, hip hop, electronic, jazz, classical, regional hits and music videos from around the world.',
    longContent: `
      <h2>Free Music TV Channels Streaming Live</h2>
      <p>CartoTV streams free music TV channels from broadcasters around the world — pop, rock, hip hop, electronic, jazz, classical, country, Latin, K-pop, Afrobeats, regional hits and more. Whether you want a non-stop video playlist in the background or a deep dive into a specific genre, every channel is free, live, and ready to play instantly.</p>
      <h3>Every Genre, Every Region</h3>
      <p>Watch global music video networks alongside national chart shows, regional hit channels and niche stations dedicated to specific genres. Follow the latest hits in their original markets — reggaeton from Latin America, K-pop from South Korea, Bollywood music from India, Afrobeats and amapiano from Africa, French chanson, German schlager, Russian pop and beyond.</p>
      <h3>Live Concerts and Music Discovery</h3>
      <p>Many music channels broadcast live concerts, festival coverage, artist interviews and curated discovery shows that surface emerging acts before they break into the mainstream. It is the easiest way to keep your ear to the ground on what is moving in music globally.</p>
      <h3>Always On, Always Free</h3>
      <p>No subscriptions, no playlists to build, no login. Open the page and a music channel is already playing. Combine the music genre with our <a href="/en/watch">country pages</a> to find regional broadcasters from any corner of the world.</p>
    `,
  },
  movies: {
    title: 'Free Movie Channels - Watch Films Live | CartoTV',
    description: 'Watch free movie channels live online — classic films, action, drama, comedy, horror, sci-fi and international cinema streaming worldwide.',
    longContent: `
      <h2>Free Movie Channels Streaming Live</h2>
      <p>CartoTV streams free movie channels from broadcasters around the world, with films airing live across every genre — action, drama, comedy, horror, sci-fi, romance, thriller, documentary, classic Hollywood, world cinema and indie. No subscription, no rental fees, no account required.</p>
      <h3>Hollywood, World Cinema and Hidden Gems</h3>
      <p>Our movie catalog spans 24-hour film networks, classic cinema channels, Bollywood and regional Indian movie stations, Latin American telenovela-and-film hybrids, European art-house broadcasters, Korean and Chinese film channels, Nollywood, Arabic-language cinema and dedicated horror, sci-fi and action stations. Every region is represented, often with films you will not find on the major subscription platforms.</p>
      <h3>Live Schedules, Real Discovery</h3>
      <p>Unlike on-demand catalogs that paralyze viewers with infinite choice, live movie channels create a sense of occasion — you tune in to whatever is on, and you discover films you would never have searched for. It is a refreshing way to rediscover the joy of watching cinema.</p>
      <h3>Watch Instantly, Anywhere</h3>
      <p>Streams play directly in your browser on desktop, mobile and smart TVs. No installs, no accounts, no payment details. Browse the movie genre below or jump to a specific <a href="/en/watch">country page</a> to find regional film broadcasters from anywhere in the world.</p>
    `,
  },
};

export const getGenreSEO = (slug: string): GenreSEO | undefined => GENRE_SEO[slug];
