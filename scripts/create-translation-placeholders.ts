/**
 * Create placeholder translation files (copies of English) for all languages.
 * These serve as fallbacks until AI translation is completed.
 * Run this once to set up the directory structure, then run generate-translations.ts
 * to fill in actual translations.
 *
 * Usage:
 *   bun run scripts/create-translation-placeholders.ts
 */

import fs from 'fs';
import path from 'path';

const LANGUAGES = ['es', 'fr', 'pt', 'ar', 'de', 'hi', 'zh', 'sw', 'id', 'ru'];
const REGION_FILES = ['africa.ts', 'americas.ts', 'europe.ts', 'asia-oceania.ts', 'genres.ts'];

function createPlaceholders() {
  console.log('[v0] Creating translation placeholder files...');

  for (const lang of LANGUAGES) {
    for (const file of REGION_FILES) {
      const sourceFile = path.join(process.cwd(), 'src/data/seo', file);
      const destFile = path.join(process.cwd(), 'src/data/seo', lang, file);

      // Only create if source exists
      if (!fs.existsSync(sourceFile)) continue;

      // Read source (English) file
      const content = fs.readFileSync(sourceFile, 'utf-8');

      // Add a comment indicating this is a placeholder
      const placeholder = `// Placeholder translation for ${lang.toUpperCase()}
// This is initially a copy of the English content.
// Run: bun run scripts/generate-translations.ts
// to generate actual translations from AI.

${content}`;

      // Write placeholder file
      fs.writeFileSync(destFile, placeholder, 'utf-8');
      console.log(`[v0] Created placeholder: ${destFile}`);
    }
  }

  console.log('[v0] Translation placeholders created. Next steps:');
  console.log('[v0] 1. Set OPENAI_API_KEY environment variable');
  console.log('[v0] 2. Run: bun run scripts/generate-translations.ts');
}

createPlaceholders();
