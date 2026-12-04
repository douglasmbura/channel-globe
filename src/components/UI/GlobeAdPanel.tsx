import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { GoogleAd } from '@/components/GoogleAd';

/** Same key CookieConsent writes — while no choice has been made, the notice
 *  sits over the bottom-left corner, so the ad panel lifts above it. */
const CONSENT_KEY = 'cartotv_consent';

const consentPending = () => {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v !== 'accepted' && v !== 'rejected';
  } catch {
    return false;
  }
};

export const GlobeAdPanel = () => {
  const [visible, setVisible] = useState(true);
  const [lifted, setLifted] = useState(false);

  useEffect(() => {
    const sync = () => setLifted(consentPending());
    sync();
    window.addEventListener('cartotv-consent-changed', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('cartotv-consent-changed', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`absolute left-3 z-30 w-[min(250px,calc(100vw-1.5rem))] sm:left-4 sm:w-[min(336px,calc(100vw-2rem))] ${
        lifted ? 'bottom-[168px]' : 'bottom-3 sm:bottom-4'
      }`}
    >
      <div className="glass-panel relative overflow-hidden rounded-xl px-3 pb-2 pt-6">
        <button
          type="button"
          onClick={() => setVisible(false)}
          aria-label="Close advertisement"
          className="absolute top-0.5 right-0.5 z-10 p-1 rounded-md text-muted-foreground hover:text-foreground transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
        <GoogleAd square />
      </div>
    </div>
  );
};

export default GlobeAdPanel;
