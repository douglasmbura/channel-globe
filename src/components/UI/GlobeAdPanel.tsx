import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { GoogleAd } from '@/components/GoogleAd';

export const GlobeAdPanel = () => {
  const [visible, setVisible] = useState(true);
  const wrapRef = useRef<HTMLDivElement>(null);

  // Keep the panel clear of the bottom-right globe controls on every screen:
  // width = viewport minus space for the zoom buttons, capped at leaderboard size.
  const style = {
    width: 'min(calc(100vw - 7rem), 728px)',
  } as const;

  useEffect(() => {
    if (!visible) return;
    // AdSense measures the slot when the script pushes; make sure it has real
    // horizontal space before initializing.
    const el = wrapRef.current;
    if (!el || el.offsetWidth < 120) return;
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      ref={wrapRef}
      className="fixed bottom-3 left-3 z-30 sm:bottom-4 sm:left-4"
      style={style}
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
