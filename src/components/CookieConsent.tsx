import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';

const STORAGE_KEY = 'cartotv_consent';

declare global {
  interface Window {
    __cartotvActivateTrackers?: () => void;
  }
}

export const CookieConsent = () => {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const v = localStorage.getItem(STORAGE_KEY);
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
    window.dispatchEvent(new Event('cartotv:consent-accepted'));
    if (typeof window.__cartotvActivateTrackers === 'function') {
      window.__cartotvActivateTrackers();
    }
    setVisible(false);
  };

  const reject = () => {
    try {
      localStorage.setItem(STORAGE_KEY, 'rejected');
    } catch {
      // ignore
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label={t('consent.aria', { defaultValue: 'Cookie consent' })}
      className="fixed bottom-4 left-4 right-4 z-[9999] md:left-6 md:right-auto md:max-w-md"
    >
      <div className="glass-panel border border-border/60 rounded-xl p-4 shadow-2xl backdrop-blur-lg bg-background/95">
        <p className="text-sm text-foreground mb-3">
          {t('consent.message', {
            defaultValue:
              'We use cookies for analytics, advertising, and push notifications to improve your experience. You can accept or reject non-essential cookies.',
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
            {t('consent.accept', { defaultValue: 'Accept' })}
          </Button>
        </div>
      </div>
    </div>
  );
};
