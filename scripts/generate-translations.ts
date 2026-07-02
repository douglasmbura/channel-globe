/**
 * AI-powered translation generation script.
 * Translates all English SEO content (countries, genres) to 10 target languages
 * using the Vercel AI SDK with Claude 3.5 Sonnet.
 *
 * Usage:
 *   bun run scripts/generate-translations.ts
 *
 * Output:
 *   - src/data/seo/{es,fr,pt,ar,de,hi,zh,sw,id,ru}/[africa|americas|europe|asia-oceania|genres].ts
 */

import { generateText } from 'ai';
import { createOpenai } from '@ai-sdk/openai';
import * as fs from 'fs';
import * as path from 'path';

const openai = createOpenai({
  apiKey: process.env.OPENAI_API_KEY,
});

const TARGET_LANGUAGES = {
  es: 'Spanish',
  fr: 'French',
  pt: 'Portuguese (Brazilian)',
  ar: 'Arabic (Modern Standard Arabic)',
  de: 'German',
  hi: 'Hindi',
  zh: 'Chinese (Simplified Mandarin)',
  sw: 'Swahili',
  id: 'Indonesian',
  ru: 'Russian',
};

const REGION_FILES = ['africa', 'americas', 'europe', 'asia-oceania'];

/**
 * Translate a single SEO content block (country or genre description).
 */
async function translateContent(
  englishContent: string,
  targetLang: string,
  contentType: string,
  itemName: string
): Promise<string> {
  const prompt = `You are a professional translator and SEO copywriter. Translate the following ${contentType} page content from English to ${targetLang}.

CRITICAL RULES:
1. Maintain the exact HTML structure and tags
2. Keep all <h2>, <h3>, <p>, <a> tags unchanged
3. Translate ONLY the text content between tags
4. Preserve all href attributes and URL structure
5. Keep the tone professional, engaging, and SEO-optimized for ${targetLang} speakers
6. Use culturally appropriate examples and references where relevant
7. Ensure translation is suitable for search engines in ${targetLang}

${contentType.toUpperCase()}: ${itemName}

English content to translate:
${englishContent}

Provide ONLY the translated HTML content, with no additional commentary or markdown.`;

  const { text } = await generateText({
    model: openai('gpt-4-turbo'),
    prompt,
    temperature: 0.3,
    maxTokens: 4000,
  });

  return text.trim();
}

/**
 * Load English SEO data from existing files.
 */
function loadEnglishSEO(): {
  countries: Record<string, Record<string, string>>;
  genres: Record<string, { title: string; description: string; longContent: string }>;
} {
  const countries: Record<string, Record<string, string>> = {};

  // Load country data from region files
  for (const region of REGION_FILES) {
    const filePath = path.join(
      process.cwd(),
      'src/data/seo',
      `${region}.ts`
    );
    if (!fs.existsSync(filePath)) continue;

    // Simple regex to extract the export const XXX_SEO = { ... }
    const content = fs.readFileSync(filePath, 'utf-8');
    const match = content.match(/export const \w+SEO: Record<string, string> = ({[\s\S]*?^};)/m);
    if (!match) continue;

    // Parse countries from this region
    const regionKey = region === 'asia-oceania' ? 'asiaOceania' : region;
    countries[regionKey] = {};

    // Extract country entries: "CountryName": `...html...`
    const entryRegex = /"([^"]+)":\s*`([^`]*(?:`[^`]*`)*)`/g;
    let entryMatch;
    while ((entryMatch = entryRegex.exec(content)) !== null) {
      const countryName = entryMatch[1];
      const htmlContent = entryMatch[2];
      countries[regionKey][countryName] = htmlContent;
    }
  }

  // Load genre data
  const genresPath = path.join(process.cwd(), 'src/data/seo/genres.ts');
  const genresContent = fs.readFileSync(genresPath, 'utf-8');
  const genres: Record<string, { title: string; description: string; longContent: string }> = {};

  // Extract genre entries
  const genreEntryRegex = /(\w+):\s*{[^}]*title:\s*'([^']*)',\s*description:\s*'([^']*)',\s*longContent:\s*`([^`]*(?:`[^`]*`)*)`/g;
  let genreMatch;
  while ((genreMatch = genreEntryRegex.exec(genresContent)) !== null) {
    const genreSlug = genreMatch[1];
    genres[genreSlug] = {
      title: genreMatch[2],
      description: genreMatch[3],
      longContent: genreMatch[4],
    };
  }

  return { countries, genres };
}

/**
 * Generate translated file content and write to disk.
 */
async function generateTranslatedFiles() {
  console.log('[v0] Loading English SEO content...');
  const { countries, genres } = loadEnglishSEO();

  console.log(`[v0] Loaded ${Object.values(countries).reduce((sum, r) => sum + Object.keys(r).length, 0)} countries and ${Object.keys(genres).length} genres`);

  // Ensure output directories exist
  for (const langCode of Object.keys(TARGET_LANGUAGES)) {
    const langDir = path.join(process.cwd(), 'src/data/seo', langCode);
    if (!fs.existsSync(langDir)) {
      fs.mkdirSync(langDir, { recursive: true });
      console.log(`[v0] Created directory: ${langDir}`);
    }
  }

  let translatedItemCount = 0;

  // Translate country data for each language
  for (const [langCode, langName] of Object.entries(TARGET_LANGUAGES)) {
    console.log(`\n[v0] Translating to ${langName}...`);

    // Build all region files for this language
    const regionData: Record<string, Record<string, string>> = {};

    for (const [regionKey, regionCountries] of Object.entries(countries)) {
      regionData[regionKey] = {};
      const regionName = regionKey === 'asiaOceania' ? 'Asia-Oceania' : regionKey.charAt(0).toUpperCase() + regionKey.slice(1);

      for (const [countryName, englishContent] of Object.entries(regionCountries)) {
        try {
          console.log(`  [v0] Translating ${countryName} to ${langCode}...`);
          const translatedContent = await translateContent(
            englishContent,
            langName,
            'country',
            countryName
          );
          regionData[regionKey][countryName] = translatedContent;
          translatedItemCount++;

          // Add small delay to avoid rate limits
          await new Promise(resolve => setTimeout(resolve, 500));
        } catch (error) {
          console.error(`[v0] Error translating ${countryName} to ${langCode}:`, error);
          // Fall back to English if translation fails
          regionData[regionKey][countryName] = englishContent;
        }
      }
    }

    // Write region files
    for (const [regionKey, regionCountries] of Object.entries(regionData)) {
      const regionName =
        regionKey === 'asiaOceania' ? 'asia-oceania' : regionKey;
      const exportName = regionKey === 'asiaOceania' ? 'asiaOceaniaSEO' : `${regionKey}SEO`;

      const fileContent = `// Auto-generated translations. Do not edit manually.
// Generated by scripts/generate-translations.ts

export const ${exportName}: Record<string, string> = {
${Object.entries(regionCountries)
  .map(([country, content]) => {
    const escaped = content
      .replace(/\\/g, '\\\\')
      .replace(/`/g, '\\`')
      .replace(/\$/g, '\\$');
    return `  "${country}": \`${escaped}\`,`;
  })
  .join('\n')}
};

export const getCountrySEO = (countryName: string): string | undefined => ${exportName}[countryName];
`;

      const outputPath = path.join(
        process.cwd(),
        'src/data/seo',
        langCode,
        `${regionName}.ts`
      );

      fs.writeFileSync(outputPath, fileContent, 'utf-8');
      console.log(`[v0] Wrote ${outputPath}`);
    }

    // Translate genre content for this language
    console.log(`  [v0] Translating genres to ${langCode}...`);
    const translatedGenres: Record<string, { title: string; description: string; longContent: string }> = {};

    for (const [genreSlug, genreData] of Object.entries(genres)) {
      try {
        const translatedTitle = await translateContent(
          genreData.title,
          langName,
          'genre title',
          genreSlug
        );
        const translatedDescription = await translateContent(
          genreData.description,
          langName,
          'genre description',
          genreSlug
        );
        const translatedContent = await translateContent(
          genreData.longContent,
          langName,
          'genre',
          genreSlug
        );

        translatedGenres[genreSlug] = {
          title: translatedTitle,
          description: translatedDescription,
          longContent: translatedContent,
        };
        translatedItemCount++;

        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (error) {
        console.error(`[v0] Error translating genre ${genreSlug} to ${langCode}:`, error);
        translatedGenres[genreSlug] = genreData;
      }
    }

    // Write genres file
    const genresContent = `// Auto-generated translations. Do not edit manually.
// Generated by scripts/generate-translations.ts

export interface GenreSEO {
  title: string;
  description: string;
  longContent: string;
}

export const GENRE_SEO: Record<string, GenreSEO> = {
${Object.entries(translatedGenres)
  .map(([slug, data]) => {
    const titleEscaped = data.title.replace(/'/g, "\\'");
    const descEscaped = data.description.replace(/'/g, "\\'");
    const contentEscaped = data.longContent
      .replace(/\\/g, '\\\\')
      .replace(/`/g, '\\`')
      .replace(/\$/g, '\\$');
    return `  ${slug}: {
    title: '${titleEscaped}',
    description: '${descEscaped}',
    longContent: \`${contentEscaped}\`,
  },`;
  })
  .join('\n')}
};

export const getGenreSEO = (slug: string): GenreSEO | undefined => GENRE_SEO[slug];
`;

    const genresOutputPath = path.join(
      process.cwd(),
      'src/data/seo',
      langCode,
      'genres.ts'
    );

    fs.writeFileSync(genresOutputPath, genresContent, 'utf-8');
    console.log(`[v0] Wrote ${genresOutputPath}`);
  }

  console.log(`\n[v0] Translation complete! Generated translations for ${translatedItemCount} items across ${Object.keys(TARGET_LANGUAGES).length} languages.`);
}

// Run the translation generation
generateTranslatedFiles().catch(error => {
  console.error('[v0] Fatal error during translation:', error);
  process.exit(1);
});
