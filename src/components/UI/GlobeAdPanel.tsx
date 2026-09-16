import { useState } from 'react';
import { X } from 'lucide-react';
import { GoogleAd } from '@/components/GoogleAd';

export const GlobeAdPanel = () => {
  const [visible, setVisible] = useState(true);

  if (!visible) return null;

  return (
    <div className="fixed left-4 bottom-4 z-30 hidden lg:block w-[320px]">
      <div className="glass-panel relative px-3 pb-2 pt-6 rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setVisible(false)}
          aria-label="Close advertisement"
          className="absolute top-1 right-1 p-1 rounded-md text-muted-foreground hover:text-foreground transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
        <GoogleAd />
      </div>
    </div>
  );
};

export default GlobeAdPanel;
