import { useEffect, useRef } from "react";

const ADSENSE_CLIENT = "ca-pub-2116450199889361";
const ADSENSE_SLOT = "9987172782";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

interface GoogleAdProps {
  /** Render as a horizontal, responsive banner instead of an auto-shaped unit. */
  horizontal?: boolean;
  /** Render as a responsive square/rectangle unit sized by AdSense (used on the globe home page). */
  square?: boolean;
}

export function GoogleAd({ horizontal = false, square = false }: GoogleAdProps) {
  const adRef = useRef<HTMLModElement>(null);
  const pushedRef = useRef(false);

  useEffect(() => {
    if (pushedRef.current || !adRef.current) return;
    // Don't initialize when the slot has no measurable width — AdSense
    // throws "No slot size for availableWidth=0" in that case.
    if (adRef.current.offsetWidth < 120) return;

    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushedRef.current = true;
    } catch (error) {
      console.error("Google AdSense failed to initialize", error);
    }
  }, []);

  if (square) {
    // Responsive rectangle/square: AdSense picks the creative shape and size
    // (up to 336x280 large rectangle) based on the available width, so it
    // works on mobile, tablet and desktop without fixed heights.
    return (
      <aside className="w-full min-w-0 overflow-hidden py-3" aria-label="Advertisement">
        <div className="mx-auto flex w-full items-center justify-center overflow-hidden">
          <ins
            ref={adRef}
            className="adsbygoogle block w-full"
            style={{ display: "block" }}
            data-ad-client={ADSENSE_CLIENT}
            data-ad-slot={ADSENSE_SLOT}
            data-ad-format="rectangle"
            data-full-width-responsive="true"
          />
        </div>
      </aside>
    );
  }

  if (horizontal) {
    // Fixed-height wrapper: AdSense never gets room to render a tall
    // (vertical/square) creative — it only ever fills a leaderboard shape.
    return (
      <aside className="w-full min-w-0 overflow-hidden py-3" aria-label="Advertisement">
        <div className="h-[50px] w-full overflow-hidden sm:h-[60px] md:h-[90px]">
          <ins
            ref={adRef}
            className="adsbygoogle block w-full"
            style={{ display: "block", width: "100%", height: "100%" }}
            data-ad-client={ADSENSE_CLIENT}
            data-ad-slot={ADSENSE_SLOT}
            data-ad-format="horizontal"
          />
        </div>
      </aside>
    );
  }

  return (
    <aside className="w-full min-w-0 overflow-hidden py-4" aria-label="Advertisement">
      <ins
        ref={adRef}
        className="adsbygoogle block aspect-square w-full overflow-hidden"
        style={{ display: "block" }}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={ADSENSE_SLOT}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}

export default GoogleAd;
