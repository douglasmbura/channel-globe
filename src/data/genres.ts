export interface Genre {
  slug: 'news' | 'sports' | 'kids' | 'entertainment' | 'music' | 'movies';
  name: string;
  keywords: string[];
}

export const GENRES: Genre[] = [
  {
    slug: 'news',
    name: 'News',
    keywords: ['news', 'noticias', 'noticia', 'nachrichten', 'info', 'actualités', 'actualites', 'информ', 'новости', 'अखबार', '新闣', 'berita', 'habari', 'أخبار'],
  },
  {
    slug: 'sports',
    name: 'Sports',
    keywords: ['sport', 'sports', 'deportes', 'foot', 'futebol', 'futbol', 'soccer', 'cricket', 'rugby', 'basket', 'tennis', 'спорт', 'खेल', '体育', 'olahraga', 'michezo', 'رياضة'],
  },
  {
    slug: 'kids',
    name: 'Kids',
    keywords: ['kid', 'kids', 'child', 'children', 'niño', 'ninos', 'enfant', 'cartoon', 'anime', 'family', 'familia', 'дети', 'बच्चे', '少儿', 'anak', 'watoto', 'أطفال'],
  },
  {
    slug: 'entertainment',
    name: 'Entertainment',
    keywords: ['entertainment', 'general', 'variety', 'lifestyle', 'culture', 'reality', 'show', 'entretenimiento', 'divertissement', 'unterhaltung', 'развлеч', 'मनोरंजन', '综合', 'hiburan', 'burudani', 'ترفيه'],
  },
  {
    slug: 'music',
    name: 'Music',
    keywords: ['music', 'musica', 'música', 'musique', 'musik', 'hits', 'mtv', 'pop', 'rock', 'hip hop', 'jazz', 'classical', 'музык', 'संगीत', '音乐', 'musik', 'muziki', 'موسيقى'],
  },
  {
    slug: 'movies',
    name: 'Movies',
    keywords: ['movie', 'movies', 'film', 'films', 'cinema', 'cine', 'pelicula', 'película', 'peliculas', 'kino', 'фильм', 'кино', 'फिल्म', '电影', 'filem', 'sinema', 'أفلام'],
  },
];

export const getGenreBySlug = (slug: string): Genre | undefined =>
  GENRES.find(g => g.slug === slug);

export const GENRE_SLUGS = GENRES.map(g => g.slug);

export const matchesGenre = (category: string | undefined, genre: Genre): boolean => {
  if (!category) return false;
  const c = category.toLowerCase();
  return genre.keywords.some(k => c.includes(k.toLowerCase()));
};
