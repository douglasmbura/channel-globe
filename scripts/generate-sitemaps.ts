/**
 * Sitemap generator for CartoTV
 * Used by the Vite plugin to generate sitemap-index.xml, sitemap-pages.xml, and sitemap-watch.xml at build time.
 */

const BASE_URL = 'https://cartotv.com';
const LANGUAGES = ['en', 'es', 'fr', 'de', 'pt', 'ar', 'zh', 'hi', 'sw', 'id', 'ru'];
const TODAY = new Date().toISOString().split('T')[0];

// Country names must match src/data/countries.ts exactly
const COUNTRY_NAMES = [
  "Afghanistan","Albania","Algeria","Andorra","Angola","Antigua and Barbuda","Argentina","Armenia","Australia","Austria","Azerbaijan",
  "Bahamas","Bahrain","Bangladesh","Barbados","Belarus","Belgium","Belize","Benin","Bhutan","Bolivia","Bosnia and Herzegovina","Botswana","Brazil","Brunei","Bulgaria","Burkina Faso","Burundi",
  "Côte d'Ivoire","Cabo Verde","Cambodia","Cameroon","Canada","Central African Republic","Chad","Chile","China","Colombia","Comoros","Congo","Costa Rica","Croatia","Cuba","Cyprus","Czech Republic",
  "DR Congo","Denmark","Djibouti","Dominica","Dominican Republic",
  "Ecuador","Egypt","El Salvador","Equatorial Guinea","Eritrea","Estonia","Eswatini","Ethiopia",
  "Fiji","Finland","France",
  "Gabon","Gambia","Georgia","Germany","Ghana","Greece","Grenada","Guatemala","Guinea","Guinea-Bissau","Guyana",
  "Haiti","Honduras","Hungary",
  "Iceland","India","Indonesia","Iran","Iraq","Ireland","Israel","Italy",
  "Jamaica","Japan","Jordan",
  "Kazakhstan","Kenya","Kiribati","Kuwait","Kyrgyzstan",
  "Laos","Latvia","Lebanon","Lesotho","Liberia","Libya","Liechtenstein","Lithuania","Luxembourg",
  "Madagascar","Malawi","Malaysia","Maldives","Mali","Malta","Mauritania","Mauritius","Mexico","Moldova","Monaco","Mongolia","Montenegro","Morocco","Mozambique","Myanmar",
  "Namibia","Nepal","Netherlands","New Zealand","Nicaragua","Niger","Nigeria","North Korea","North Macedonia","Norway",
  "Oman",
  "Pakistan","Panama","Papua New Guinea","Paraguay","Peru","Philippines","Poland","Portugal",
  "Qatar",
  "Romania","Russia","Rwanda",
  "Saudi Arabia","Senegal","Serbia","Sierra Leone","Singapore","Slovakia","Slovenia","Somalia","South Africa","South Korea","South Sudan","Spain","Sri Lanka","Sudan","Suriname","Sweden","Switzerland","Syria",
  "Taiwan","Tajikistan","Tanzania","Thailand","Togo","Trinidad and Tobago","Tunisia","Turkey","Turkmenistan",
  "Uganda","Ukraine","United Arab Emirates","United Kingdom","United States","Uruguay","Uzbekistan",
  "Vatican City","Venezuela","Vietnam",
  "Yemen","Zambia","Zimbabwe"
];

function toSlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function hreflangBlock(path: string): string {
  return LANGUAGES.map(lang =>
    `    <xhtml:link rel="alternate" hreflang="${lang}" href="${BASE_URL}/${lang}${path}" />`
  ).join('\n') + `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${BASE_URL}/en${path}" />`;
}

function urlEntry(lang: string, path: string, changefreq: string, priority: string): string {
  return `  <url>
    <loc>${BASE_URL}/${lang}${path}</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
${hreflangBlock(path)}
  </url>`;
}

function xmlHeader(): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">`;
}

export function generateSitemapIndex(): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>${BASE_URL}/sitemap-pages.xml</loc>
    <lastmod>${TODAY}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${BASE_URL}/sitemap-watch.xml</loc>
    <lastmod>${TODAY}</lastmod>
  </sitemap>
</sitemapindex>`;
}

export function generatePagesSitemap(): string {
  const pages = [
    { path: '', changefreq: 'daily', enPriority: '1.0', otherPriority: '0.9' },
    { path: '/who-we-are', changefreq: 'monthly', enPriority: '0.7', otherPriority: '0.6' },
    { path: '/terms', changefreq: 'yearly', enPriority: '0.5', otherPriority: '0.4' },
    { path: '/privacy', changefreq: 'yearly', enPriority: '0.5', otherPriority: '0.4' },
  ];

  const urls: string[] = [];
  for (const page of pages) {
    for (const lang of LANGUAGES) {
      const priority = lang === 'en' ? page.enPriority : page.otherPriority;
      urls.push(urlEntry(lang, page.path, page.changefreq, priority));
    }
  }

  return `${xmlHeader()}\n\n${urls.join('\n\n')}\n\n</urlset>`;
}

export function generateWatchSitemap(): string {
  const urls: string[] = [];

  // Watch index page
  for (const lang of LANGUAGES) {
    const priority = lang === 'en' ? '0.8' : '0.7';
    urls.push(urlEntry(lang, '/watch', 'daily', priority));
  }

  // Country landing pages
  const slugs = COUNTRY_NAMES.map(toSlug);
  for (const slug of slugs) {
    for (const lang of LANGUAGES) {
      const priority = lang === 'en' ? '0.7' : '0.6';
      urls.push(urlEntry(lang, `/watch/${slug}`, 'weekly', priority));
    }
  }

  return `${xmlHeader()}\n\n${urls.join('\n\n')}\n\n</urlset>`;
}
