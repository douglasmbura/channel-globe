import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { SEOHead } from '@/components/SEO/SEOHead';
import { CrawlerContent } from '@/components/SEO/CrawlerContent';
import { useLocalizedNavigate } from '@/hooks/useLocalizedNavigate';
import { GoogleAd } from '@/components/GoogleAd';

const TermsOfService = () => {
  const { t } = useTranslation();
  const navigate = useLocalizedNavigate();

  return (
    <div className="min-h-screen bg-background">
      <SEOHead 
        titleKey="terms.seo.title"
        descriptionKey="terms.seo.description"
        pageType="terms"
      />
      <CrawlerContent pageType="terms" />
      
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Button
          variant="ghost"
          className="mb-6 gap-2"
          onClick={() => navigate('/')}
        >
          <ArrowLeft className="w-4 h-4" />
          {t('common.backToGlobe')}
        </Button>

        <div className="glass-panel p-8 space-y-6">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold gradient-text mb-4">{t('terms.title')}</h1>
            <p className="text-muted-foreground text-sm">{t('terms.lastUpdated')}</p>
          </div>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-foreground">{t('terms.sections.acceptance.title')}</h2>
            <p className="text-muted-foreground leading-relaxed">
              {t('terms.sections.acceptance.text')}
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-foreground">{t('terms.sections.description.title')}</h2>
            <p className="text-muted-foreground leading-relaxed">
              {t('terms.sections.description.text')}
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-foreground">{t('terms.sections.content.title')}</h2>
            <p className="text-muted-foreground leading-relaxed">
              {t('terms.sections.content.text')}
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-foreground">{t('terms.sections.conduct.title')}</h2>
            <p className="text-muted-foreground leading-relaxed">{t('terms.sections.conduct.intro')}</p>
            <ul className="text-muted-foreground space-y-2 list-disc list-inside ml-4">
              <li>{t('terms.sections.conduct.items.unlawful')}</li>
              <li>{t('terms.sections.conduct.items.interfere')}</li>
              <li>{t('terms.sections.conduct.items.reproduce')}</li>
              <li>{t('terms.sections.conduct.items.automated')}</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-foreground">{t('terms.sections.ip.title')}</h2>
            <p className="text-muted-foreground leading-relaxed">
              {t('terms.sections.ip.text')}
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-foreground">{t('terms.sections.liability.title')}</h2>
            <p className="text-muted-foreground leading-relaxed">
              {t('terms.sections.liability.text')}
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-foreground">{t('terms.sections.changes.title')}</h2>
            <p className="text-muted-foreground leading-relaxed">
              {t('terms.sections.changes.text')}
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-foreground">{t('terms.sections.contact.title')}</h2>
            <p className="text-muted-foreground leading-relaxed">
              {t('terms.sections.contact.text')}{' '}
              <a href="mailto:hello@cartotv.com" className="text-primary hover:underline">
                hello@cartotv.com
              </a>
            </p>
          </section>
        </div>

        <GoogleAd />
      </div>
    </div>
  );
};

export default TermsOfService;
