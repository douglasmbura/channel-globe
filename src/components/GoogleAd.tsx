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
}

export function GoogleAd({ horizontal = false }: GoogleAdProps) {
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

  return (
    <aside className="w-full min-w-0 overflow-hidden py-4" aria-label="Advertisement">
      <ins
        ref={adRef}
        className={
          horizontal
            ? "adsbygoogle block h-[50px] w-full min-w-0 overflow-hidden sm:h-[60px] md:h-[90px]"
            : "adsbygoogle block min-h-24 w-full overflow-hidden"
        }
        style={{ display: "block" }}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={ADSENSE_SLOT}
        data-ad-format={horizontal ? "horizontal" : "auto"}
        data-full-width-responsive="true"
      />
    </aside>
  );
}

export default GoogleAd;
