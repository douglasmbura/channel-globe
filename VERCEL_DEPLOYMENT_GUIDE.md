# Complete Vercel Deployment Guide for CartoTV

## Can It Run on Hobby (Free) Plan?

### ⚠️ Short Answer: **NOT RECOMMENDED**

The Hobby plan has critical limitations that make it unsuitable for this application:

| Feature | Hobby (Free) | Pro ($20/mo) | Required |
|---------|-------------|-------------|----------|
| **Build Output Size** | 100 MB limit | Unlimited | ❌ Exceeds by ~50-100MB |
| **Prerendered Pages** | Limited | Full support | ❌ 94,754 pages |
| **Sitemaps** | Limited | Full support | ❌ 46 XML files |
| **Build Time** | 45 seconds | Higher limit | ⚠️ 8-10 minutes needed |
| **Bandwidth** | Limited (burst) | 1 TB/month | ✅ 5-10GB/month estimated |
| **Serverless Functions** | Limited | Full | ✅ Not needed (static) |
| **Deployments** | Limited | Unlimited | ⚠️ Daily CI/CD recommended |
| **Environment Variables** | 10 limit | Unlimited | ✅ ~3 needed |

### Expected Build Artifact Size

Based on 94,754 prerendered HTML pages:
- **HTML files**: ~380-420 MB (4-5 KB per page average)
- **Assets (JS/CSS)**: ~15-20 MB (Vite bundle)
- **Sitemaps**: ~8-12 MB
- **Total**: ~403-452 MB

**Hobby Plan Limit**: 100 MB → **Cannot deploy**

### Recommendation: **Use Pro Plan ($20/month)**

The Pro plan is the minimum viable option and provides:
- Unlimited build artifacts (handles 400+ MB output)
- Proper CDN distribution for 94,754 pages
- 1 TB bandwidth/month (ample for 100k+ daily users)
- Environment variable management for translations
- Staging deployments for testing

---

## Step-by-Step Deployment Guide

### Phase 1: Pre-Deployment Setup (5 minutes)

#### Step 1: Ensure You Have a Vercel Account
```bash
# Visit https://vercel.com/signup
# Sign up with GitHub, GitLab, or email
# Connect your GitHub account (required for auto-deploy)
```

#### Step 2: Verify Git Remote
```bash
cd /path/to/channel-globe
git remote -v
# Should show: origin	https://github.com/douglasmbura/channel-globe.git
```

#### Step 3: Ensure seo-optimization-for-app Branch Is Pushed
```bash
git push origin seo-optimization-for-app
# Verify on GitHub: https://github.com/douglasmbura/channel-globe/tree/seo-optimization-for-app
```

---

### Phase 2: Create Vercel Project (10 minutes)

#### Step 4: Create New Vercel Project
```bash
# Option A: Via Web Interface (Recommended for first-time)
# 1. Go to https://vercel.com/dashboard
# 2. Click "Add New" → "Project"
# 3. Import git repository → Select "channel-globe"
# 4. Framework preset: Vite (auto-detected)
# 5. Click "Deploy"

# Option B: Via Vercel CLI
vercel link
# Follow prompts to create/connect project
```

#### Step 5: Configure Build Settings
In Vercel Dashboard → Project Settings → Build & Development:
```
Framework: Vite
Build Command: bun run build
Output Directory: dist
Install Command: bun install
```

#### Step 6: Set Environment Variables (if translating)
In Vercel Dashboard → Settings → Environment Variables:

```
OPENAI_API_KEY = sk-... (optional, for translations)
```

**Note**: The main build doesn't require env vars. Only needed if running `generate-translations.ts`

---

### Phase 3: Initial Deployment (15-20 minutes)

#### Step 7: Deploy seo-optimization-for-app Branch
```bash
# Create a pull request on GitHub
# https://github.com/douglasmbura/channel-globe/pull/new/seo-optimization-for-app

# Or deploy directly via Vercel CLI:
vercel deploy --prod --git-branch seo-optimization-for-app
```

Vercel will:
1. Install dependencies (bun install) → ~30 seconds
2. Run build (vite build + prerender) → ~8-10 minutes
3. Generate sitemaps → ~2-3 minutes
4. Run SEO validation → ~2-3 minutes
5. Deploy to global CDN → ~1 minute

**Total**: ~15-20 minutes for first deployment

#### Step 8: Monitor Build Logs
In Vercel Dashboard → Deployments → Latest:
- ✅ "Build successful" → Prerender completed
- ✅ "Pre-rendered X static HTML pages" → All 94,754 pages ready
- ✅ "Sitemaps generated: 46 child files" → SEO infrastructure live
- ❌ "SEO check failed" → Fix errors before deploying

---

### Phase 4: Post-Deployment Verification (10 minutes)

#### Step 9: Verify Deployment
```bash
# Test the live URL
curl -I https://cartotv.com/ # Should return 200

# Check all language variants
for lang in en es fr pt ar de hi zh sw id ru; do
  curl -I "https://cartotv.com/$lang/" 
done

# Verify sitemaps
curl "https://cartotv.com/sitemap-index.xml" | head -20
curl "https://cartotv.com/sitemap-watch-en.xml" | head -20
```

#### Step 10: Check Vercel Analytics
In Vercel Dashboard → Analytics:
- ✅ Core Web Vitals (should show data within 5 minutes)
- ✅ Request count (verify traffic being served)
- ✅ Response time (should be <100ms globally)

#### Step 11: Test SEO Structure
```bash
# Verify canonical URLs
curl "https://cartotv.com/es/watch/france/" | grep 'rel="canonical"'
# Should show: <link rel="canonical" href="https://cartotv.com/es/watch/france" />

# Verify hreflang alternates
curl "https://cartotv.com/es/watch/france/" | grep 'hreflang=' | wc -l
# Should show: 12 (11 languages + x-default)
```

---

### Phase 5: Google Search Console Integration (15 minutes)

#### Step 12: Verify Domain in GSC
```bash
# Go to https://search.google.com/search-console
# Add property: https://cartotv.com

# Verification options:
# - DNS record (easiest, if you own domain)
# - HTML file upload
# - Google Analytics verification
```

#### Step 13: Submit Sitemaps to Google
```bash
# In GSC, go to Sitemaps
# Submit: https://cartotv.com/sitemap-index.xml

# Google will automatically discover:
# - sitemap-pages.xml
# - sitemap-watch-*.xml (11 languages)
# - sitemap-genres-*.xml (11 languages)
# - sitemap-blog-*.xml (11 languages)
# - sitemap-channels-*.xml (variable languages)
```

#### Step 14: Monitor Indexing
GSC will show:
- Week 1: Discovery (Google crawls sitemaps)
- Week 2-3: Processing (validates hreflang, canonicals)
- Week 3-4: Indexing (starts appearing in search results)

Expected timeline:
- **Week 1**: 5,000-10,000 pages discovered
- **Week 2**: 20,000-40,000 pages indexed
- **Week 3-4**: 80,000-94,000 pages indexed

---

## Advanced Deployment Options

### Option A: Continuous Deployment (Recommended)

Every push to `main` automatically deploys:

```bash
# Merge seo-optimization-for-app to main
git checkout main
git pull origin main
git merge origin/seo-optimization-for-app
git push origin main
```

Vercel will automatically:
1. Detect the push
2. Start build
3. Run tests/validation
4. Deploy to production (if successful)

**Benefits**: 
- Always live with latest code
- SEO changes reflected in minutes
- Automatic rollback if build fails

### Option B: Staging Deployments

Test before going live:

```bash
# Create feature branch
git checkout -b feature/translation-updates
# Make changes
git push origin feature/translation-updates

# Vercel auto-creates preview deployment
# Visit: https://cartotv-staging.vercel.app (auto-generated URL)
# Test everything
# Create PR on GitHub → Get preview link
# Once approved: merge to main → auto-deploys to production
```

### Option C: Manual Production Rollback

If something breaks:

```bash
# In Vercel Dashboard → Deployments
# Click three dots on previous good deployment
# Select "Promote to Production"
# Live immediately (~2 seconds)
```

---

## Optimization Tips for Hobby → Pro Upgrade Path

### If You Must Start Free (Not Recommended)

**Workaround** (temporary):
1. Deploy only `/en` pages (8,614 HTML instead of 94,754)
2. Remove non-English sitemaps from build
3. Gradually translate and expand

**Implementation**:
```bash
# Edit vite.config.ts - comment out non-English sitemap generation
# Edit scripts/prerender.ts - filter languages: LANGUAGES.filter(l => l.code === 'en')
# Deploy → ~100 MB output (barely fits)
```

**Then upgrade to Pro and re-enable all languages**

### Cost Analysis for 100k+ Daily Users

| Metric | Estimate | Cost |
|--------|----------|------|
| **Build artifacts** | 400 MB | $0 (included) |
| **CDN bandwidth** | 8-12 GB/month | Included in Pro |
| **Serverless functions** | None (static) | $0 |
| **Database storage** | None needed | $0 |
| **Total monthly** | - | **$20 (Pro plan)** |

**Breakdown**:
- 100k daily users = 3M monthly visitors
- Average 3 pages per session = 9M page views
- ~30 MB/day bandwidth (heavily cached)
- Pro plan includes 1 TB = 1,000 GB/month (plenty)

---

## Troubleshooting Common Issues

### Issue 1: Build Exceeds Time Limit (> 45 seconds on Hobby)

**Solution**: Upgrade to Pro plan
- Hobby: 45 second timeout
- Pro: 12 minute timeout (sufficient)

```bash
# Check build time
vercel deploy --cwd . --prod 2>&1 | grep "Build completed"
```

### Issue 2: "Build artifacts exceed limit"

**Error**: Hobby plan maxes at 100 MB, you have 400 MB

**Solution**: 
```bash
# Option 1: Upgrade to Pro
vercel teams switch # Switch account settings
vercel upgrade

# Option 2: Reduce prerendered pages (temporary)
# See "Optimization Tips" section above
```

### Issue 3: Sitemaps Not Discovered

**Check**:
1. Are sitemaps present? `curl https://cartotv.com/sitemap-index.xml`
2. Is robots.txt pointing to them? `curl https://cartotv.com/robots.txt`
3. Is GSC seeing them? GSC → Sitemaps → Check status

**Fix**:
```bash
# Verify robots.txt
cat public/robots.txt

# Should include:
# Sitemap: https://cartotv.com/sitemap-index.xml

# Resubmit in GSC
```

### Issue 4: Hreflang Not Valid

**Check**:
```bash
# Test page
curl "https://cartotv.com/es/watch/france/" | grep hreflang | head -5

# Should show 12 links (11 langs + x-default)
# Each should be valid: https://cartotv.com/{lang}/watch/france
```

**Fix**:
```bash
# Run locally
bun run build
# Check dist/es/watch/france/index.html
grep hreflang dist/es/watch/france/index.html
```

---

## Performance Expectations

### Build Performance

```
Dependencies:        ~30s (bun install)
Vite build:          ~2-3m (JS/CSS bundling)
Prerendering:        ~5-8m (94,754 pages)
Sitemap generation:  ~2-3m (46 XML files)
SEO validation:      ~2-3m (scan all pages)
────────────────────────────
Total:               ~15-20 minutes (Pro plan)
```

### Runtime Performance

After deployment to Vercel's global CDN:

```
Time to First Byte (TTFB):  <50ms (cached)
Largest Contentful Paint:   <1.5s
Cumulative Layout Shift:    <0.1 (excellent)
First Input Delay:          <100ms
```

---

## Maintenance & Monitoring

### Weekly Checklist

- [ ] Monitor GSC for indexing progress
- [ ] Check Vercel Analytics for traffic spikes
- [ ] Review error logs in Vercel Dashboard
- [ ] Verify sitemaps are being crawled (GSC → Sitemaps)

### Monthly Tasks

- [ ] Run translation generation: `bun run scripts/generate-translations.ts`
- [ ] Rebuild and deploy with new translations
- [ ] Check Core Web Vitals in Vercel Analytics
- [ ] Review traffic sources in Google Analytics

### Quarterly Review

- [ ] Analyze organic search traffic growth
- [ ] Check keyword rankings in GSC
- [ ] Review language breakdown in analytics
- [ ] Plan next optimization phase

---

## Summary

**Minimum Requirements**: Vercel Pro Plan ($20/month)

**Deployment Time**: 20-30 minutes total
- Pre-deployment setup: 5m
- Project creation: 10m  
- Initial deployment: 15-20m
- Post-verification: 10m

**Key Benefits of Vercel**:
- ✅ Auto-deploy on git push
- ✅ Instant rollback if needed
- ✅ Global CDN (94,754 pages cached worldwide)
- ✅ SEO-friendly (no JavaScript rendering required)
- ✅ Affordable at scale ($20/month for 100k+ users)

**Next Step**: Proceed to Phase 1 above or contact Vercel support for upgrade guidance.
