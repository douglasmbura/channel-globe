# Quick Deploy Checklist (15 minutes)

## Pre-Deployment (5 min)

- [ ] Fork/clone repository: `git clone https://github.com/douglasmbura/channel-globe.git`
- [ ] Navigate to project: `cd channel-globe`
- [ ] Verify branch is pushed: `git push origin seo-optimization-for-app`
- [ ] Confirm on GitHub: https://github.com/douglasmbura/channel-globe/tree/seo-optimization-for-app

## Vercel Setup (10 min)

### Option A: Web Dashboard (Easiest)
- [ ] Go to https://vercel.com/dashboard
- [ ] Sign in with GitHub
- [ ] Click "Add New" → "Project"
- [ ] Select "channel-globe" repository
- [ ] Framework detected: Vite ✓
- [ ] Click "Deploy"
- [ ] **Wait 15-20 minutes for build**

### Option B: Vercel CLI
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
cd /path/to/channel-globe
vercel deploy --prod --git-branch seo-optimization-for-app
```

## Post-Deployment (5 min)

- [ ] Build completed successfully (check Vercel Dashboard)
- [ ] Visit live URL: https://cartotv.com (or your custom domain)
- [ ] Test language variants:
  - [ ] https://cartotv.com/en/
  - [ ] https://cartotv.com/es/
  - [ ] https://cartotv.com/fr/
- [ ] Verify sitemaps exist:
  - [ ] https://cartotv.com/sitemap-index.xml
  - [ ] https://cartotv.com/sitemap-watch-en.xml
- [ ] Check robots.txt: https://cartotv.com/robots.txt

## SEO Setup (5 min)

- [ ] Go to Google Search Console: https://search.google.com/search-console
- [ ] Add property: https://cartotv.com
- [ ] Verify domain ownership (DNS/HTML file)
- [ ] Submit sitemap: https://cartotv.com/sitemap-index.xml
- [ ] Monitor status in GSC (takes 24-48 hours)

## Optional: Translations (30 min, later)

When ready to add translated content:

```bash
# Set API key
export OPENAI_API_KEY=sk-...

# Generate translations (for all languages)
bun run scripts/generate-translations.ts

# Rebuild and deploy
bun run build
vercel deploy --prod
```

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| "Build exceeds size limit" | Upgrade to Pro plan ($20/mo) |
| "Build timeout" | Upgrade to Pro plan (higher limit) |
| "Sitemaps not found" | Check `public/robots.txt` has correct path |
| "Pages not indexing" | Add to GSC, wait 1-2 weeks |
| "Hreflang not valid" | Rebuild and redeploy |

## Support Links

- Vercel Docs: https://vercel.com/docs
- Vite Docs: https://vitejs.dev
- Google Search Console: https://search.google.com/search-console
- Vercel Community: https://forums.vercel.com

---

**Estimated Total Time**: 20-30 minutes

**Result**: 94,754 prerendered pages live on CDN, discoverable by search engines, optimized for 100k+ daily users
