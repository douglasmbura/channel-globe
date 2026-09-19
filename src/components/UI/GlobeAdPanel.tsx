import { useState } from 'react';
import { X } from 'lucide-react';
import { GoogleAd } from '@/components/GoogleAd';

export const GlobeAdPanel = () => {
  const [visible, setVisible] = useState(true);

  if (!visible) return null;

  return (
    <div className="absolute bottom-4 left-4 z-30 hidden w-[min(336px,calc(100vw-2rem))] lg:block">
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
