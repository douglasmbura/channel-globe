import { useState } from 'react';
import { X } from 'lucide-react';
import { GoogleAd } from '@/components/GoogleAd';

export const GlobeAdPanel = () => {
  const [visible, setVisible] = useState(true);

  if (!visible) return null;

  return (
    // Docked bottom-left so it never collides with the zoom controls
    // (bottom-right). Width leaves room for those controls on small screens
    // and caps at a standard 728px leaderboard on desktop.
    <div
      className="fixed bottom-3 left-3 z-30 sm:bottom-4 sm:left-4"
      style={{ width: 'min(calc(100vw - 7rem), 728px)' }}
    >
      <div className="glass-panel relative rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setVisible(false)}
          aria-label="Close advertisement"
          className="absolute top-0.5 right-0.5 z-10 p-1 rounded-md text-muted-foreground hover:text-foreground transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
        <GoogleAd horizontal />
      </div>
    </div>
  );
};

export default GlobeAdPanel;
