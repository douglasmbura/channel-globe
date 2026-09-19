import { useEffect, useRef } from "react";

const ADSENSE_CLIENT = "ca-pub-2116450199889361";
const ADSENSE_SLOT = "9987172782";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export function GoogleAd() {
  const adRef = useRef<HTMLModElement>(null);
  const pushedRef = useRef(false);

  useEffect(() => {
    if (pushedRef.current || !adRef.current) return;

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
