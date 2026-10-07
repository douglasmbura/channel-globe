import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';

const STORAGE_KEY = 'cartotv_consent';

export const CookieConsent = () => {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const v = localStorage.getItem(STORAGE_KEY);
      // Show the notice unless the person has already made an explicit choice.
      if (v !== 'accepted' && v !== 'rejected') setVisible(true);
    } catch {
      // ignore
    }
  }, []);

  const accept = () => {
    try {
      localStorage.setItem(STORAGE_KEY, 'accepted');
    } catch {
      // ignore
    }
    setVisible(false);
    // Let floating panels (e.g. the globe ad) drop back into the corner.
    window.dispatchEvent(new Event('cartotv-consent-changed'));
  };

  const reject = () => {
    try {
      localStorage.setItem(STORAGE_KEY, 'rejected');
    } catch {
      // ignore
    }
    setVisible(false);
    // Scripts already running this session can't be unloaded cleanly —
    // reload so the next load skips firing them at all.
    window.location.reload();
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label={t('consent.aria', { defaultValue: 'Cookie notice' })}
      className="fixed bottom-4 left-4 right-4 z-[9999] md:left-6 md:right-auto md:max-w-md"
    >
      <div className="glass-panel border border-border/60 rounded-xl p-4 shadow-2xl backdrop-blur-lg bg-background/95">
        <p className="text-sm text-foreground mb-3">
          {t('consent.message', {
            defaultValue:
              'CartoTV uses cookies for analytics, advertising, and push notifications. You can reject non-essential cookies at any time.',
          })}{' '}
          <a href="/en/privacy" className="text-primary underline">
            {t('consent.learnMore', { defaultValue: 'Learn more' })}
          </a>
        </p>
        <div className="flex gap-2 justify-end">
          <Button variant="ghost" size="sm" onClick={reject}>
            {t('consent.reject', { defaultValue: 'Reject' })}
          </Button>
          <Button size="sm" onClick={accept}>
            {t('consent.accept', { defaultValue: 'Got it' })}
          </Button>
        </div>
      </div>
    </div>
  );
};
