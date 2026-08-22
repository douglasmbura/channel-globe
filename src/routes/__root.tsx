import { QueryClientProvider } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  HeadContent,
  Outlet,
  Scripts,
  useRouter,
} from "@tanstack/react-router";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { HelmetProvider } from "react-helmet-async";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { AuthProvider } from "@/hooks/useAuth";
import { CookieConsent } from "@/components/CookieConsent";
import { RootRedirect } from "@/components/LangRedirect";
import { reportLovableError } from "@/lib/lovable-error-reporting";
import appCss from "../styles.css?url";

const CONSENT_KEY = "cartotv_consent";

declare global {
  interface Window {
    OneSignalDeferred?: Array<(oneSignal: { init: (options: Record<string, unknown>) => Promise<void> }) => void | Promise<void>>;
    adsbygoogle?: unknown[];
  }
}

// ported from main.tsx — i18next init (11 languages; browser detection is internally guarded)
import "@/i18n/config";

// ported from index.html — sitewide Content-Security-Policy
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://pagead2.googlesyndication.com https://*.googlesyndication.com https://tpc.googlesyndication.com https://*.adtrafficquality.google https://fundingchoicesmessages.google.com https://www.google.com https://www.gstatic.com https://cdn.onesignal.com https://*.onesignal.com https://onesignal.com https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https: http:",
  "media-src 'self' blob: https: http:",
  "connect-src 'self' https: wss: http:",
  "frame-src https://googleads.g.doubleclick.net https://tpc.googlesyndication.com https://*.google.com https://*.googlesyndication.com https://*.adtrafficquality.google https://fundingchoicesmessages.google.com https://*.onesignal.com https://challenges.cloudflare.com",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "UTF-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1.0" },
      { name: "msvalidate.01", content: "54877744799106B3304BF9074BD01A16" },
      { httpEquiv: "Content-Security-Policy", content: CSP },
      { title: "CartoTV – Free Live TV Channels Worldwide" },
      {
        name: "description",
        content:
          "Watch live TV channels from around the world with CartoTV. Stream news, sports, movies, kids and entertainment channels online by country — No sign-up required.",
      },
      { name: "author", content: "Carto TV" },
      { name: "robots", content: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" },
      { name: "googlebot", content: "index, follow" },
      { name: "bingbot", content: "index, follow" },
      { name: "theme-color", content: "#00e6b8" },
      { name: "application-name", content: "Carto TV" },
      // Sitewide fallback OG image (per-route og:* comes from SEOHead after hydration)
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Carto TV" },
      { property: "og:image", content: "https://cartotv.com/og-image.png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "Carto TV - Interactive 3D Globe with Live TV Channels" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@CartoTV" },
      { name: "twitter:creator", content: "@CartoTV" },
      { name: "twitter:image", content: "https://cartotv.com/og-image.png" },
      { name: "twitter:image:alt", content: "Carto TV - Interactive 3D Globe with Live TV Channels" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "sitemap", type: "application/xml", href: "/sitemap-index.xml" },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "apple-touch-icon", href: "/favicon.png" },
      { rel: "preconnect", href: "https://www.googletagmanager.com" },
      { rel: "preconnect", href: "https://pagead2.googlesyndication.com" },
      { rel: "dns-prefetch", href: "https://cdn.onesignal.com" },
    ],
    scripts: [

    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: RootRedirect,
  errorComponent: RootErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  // ported from index.html — noscript fallback for crawlers without JS
  const noscriptHtml = `
    <div style="max-width:960px;margin:0 auto;padding:2rem;font-family:system-ui,sans-serif;color:#e0e0e0;background:#0a0a1a;">
      <header>
        <h1>Carto TV – Watch Free Live TV Channels Worldwide</h1>
        <p>Stream 10,000+ live TV channels from 179 countries on an interactive 3D satellite globe. No registration required.</p>
      </header>
      <main>
        <section>
          <h2>Watch Live TV by Category</h2>
          <ul>
            <li><strong>News</strong> – Live news from BBC, Al Jazeera, CNN, France 24, DW and more</li>
            <li><strong>Sports</strong> – Football, cricket, basketball, tennis channels worldwide</li>
            <li><strong>Entertainment</strong> – Movies, comedy, drama, reality TV from every continent</li>
            <li><strong>Kids</strong> – Children's channels and cartoons from around the world</li>
            <li><strong>Music</strong> – Music TV channels and live concerts</li>
            <li><strong>Documentary</strong> – Nature, science, history documentaries</li>
          </ul>
        </section>
        <section>
          <h2>Browse by Region</h2>
          <p>Click any country on our interactive 3D globe to discover local TV channels. Coverage spans Africa, Asia, Europe, North America, South America, and Oceania.</p>
        </section>
        <section>
          <h2>Why Carto TV?</h2>
          <ul>
            <li>100% free – no subscription, no credit card</li>
            <li>No account or registration needed</li>
            <li>10,000+ channels from 179 countries</li>
            <li>Available in 11 languages</li>
            <li>Works on any device with a web browser</li>
          </ul>
        </section>
        <section>
          <h2>Frequently Asked Questions</h2>
          <dl>
            <dt>Is Carto TV free?</dt><dd>Yes, completely free with no registration required.</dd>
            <dt>How many channels are available?</dt><dd>Over 10,000 live TV channels from 179 countries.</dd>
            <dt>What languages are supported?</dt><dd>English, Spanish, French, German, Portuguese, Arabic, Chinese, Hindi, Swahili, Indonesian, and Russian.</dd>
          </dl>
        </section>
      </main>
      <nav>
        <h2>Pages</h2>
        <ul>
          <li><a href="/en">Home (English)</a></li>
          <li><a href="/es">Inicio (Español)</a></li>
          <li><a href="/fr">Accueil (Français)</a></li>
          <li><a href="/de">Startseite (Deutsch)</a></li>
          <li><a href="/pt">Início (Português)</a></li>
          <li><a href="/ar">الرئيسية (العربية)</a></li>
          <li><a href="/zh">首页 (中文)</a></li>
          <li><a href="/hi">होम (हिन्दी)</a></li>
          <li><a href="/sw">Nyumbani (Kiswahili)</a></li>
          <li><a href="/id">Beranda (Bahasa Indonesia)</a></li>
          <li><a href="/ru">Главная (Русский)</a></li>
          <li><a href="/en/who-we-are">About Us</a></li>
          <li><a href="/en/terms">Terms of Service</a></li>
          <li><a href="/en/privacy">Privacy Policy</a></li>
        </ul>
      </nav>
      <footer>
        <p>&copy; 2024-2026 Carto TV. Live streaming worldwide.</p>
        <p>Contact: <a href="mailto:hello@cartotv.com">hello@cartotv.com</a></p>
      </footer>
    </div>`;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <noscript dangerouslySetInnerHTML={{ __html: noscriptHtml }} />
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <CookieConsent />
            <Trackers />
            <Outlet />
            <SitewideAdUnit />
          </TooltipProvider>
        </AuthProvider>
      </QueryClientProvider>
    </HelmetProvider>
  );
}

function Trackers() {
  useEffect(() => {
    // Default posture is "accepted" — only an explicit prior rejection skips this.
    let rejected = false;
    try {
      rejected = localStorage.getItem(CONSENT_KEY) === "rejected";
    } catch {
      // If storage is unavailable, fall back to firing (default-accepted).
    }
    if (rejected || document.querySelector("[data-cartotv-trackers]")) return;

    const marker = document.createElement("meta");
    marker.dataset.cartotvTrackers = "true";
    document.head.appendChild(marker);

    const appendScript = (src: string, attributes: Record<string, string> = {}) => {
      const script = document.createElement("script");
      script.src = src;
      Object.entries(attributes).forEach(([key, value]) => script.setAttribute(key, value));
      document.head.appendChild(script);
    };

    // Google Analytics
    const analyticsConfig = document.createElement("script");
    analyticsConfig.textContent =
      "window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', 'G-LVEWCM7QE2');";
    document.head.appendChild(analyticsConfig);
    appendScript("https://www.googletagmanager.com/gtag/js?id=G-LVEWCM7QE2", { async: "" });

    // AdSense loader
    appendScript("https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2116450199889361", {
      async: "",
      crossorigin: "anonymous",
    });

    // Auto Ads — tells Google to scan the page and place ads itself,
    // no per-page <ins> tags required for this part.
    const autoAdsConfig = document.createElement("script");
    autoAdsConfig.textContent =
      "(window.adsbygoogle = window.adsbygoogle || []).push({ google_ad_client: 'ca-pub-2116450199889361', enable_page_level_ads: true });";
    document.head.appendChild(autoAdsConfig);

    // OneSignal
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push(async (OneSignal) => {
      await OneSignal.init({
        appId: "4c598172-f798-4bd2-9483-90e2aefaf259",
        serviceWorkerPath: "/OneSignalSDKWorker.js",
        serviceWorkerParam: { scope: "/" },
      });
    });
    appendScript("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js", { defer: "" });
  }, []);

  return null;
}

/**
 * One manual, responsive display ad unit rendered on every page via the root
 * layout — sits below the page's main content (after <Outlet/>). This is
 * separate from Auto Ads above: Auto Ads places ads Google chooses to place
 * automatically; this is a guaranteed slot you control the position of.
 * Replace data-ad-slot with a real slot ID from your AdSense dashboard.
 */
/**
function SitewideAdUnit() {
  useEffect(() => {
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // adsbygoogle.js may not have loaded yet (e.g. consent rejected) — ignore.
    }
  }, []);

  return (
    <div className="w-full flex justify-center py-4" data-testid="sitewide-ad-slot">
      <ins
        className="adsbygoogle"
        style={{ display: "block", width: "100%", maxWidth: "970px" }}
        data-ad-client="ca-pub-2116450199889361"
        data-ad-slot="XXXXXXXXX_XXXX_PUT YOUR ID HERE"
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}
*/
function RootErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground gap-4 p-8">
      <h1 className="text-2xl font-bold">This page didn't load</h1>
      <p className="text-muted-foreground">Something went wrong while loading Carto TV.</p>
      <div className="flex gap-3">
        <button
          className="px-4 py-2 rounded-md bg-primary text-primary-foreground"
          onClick={() => {
            router.invalidate();
            reset();
          }}
        >
          Try again
        </button>
        <a href="/" className="px-4 py-2 rounded-md border border-border">
          Go home
        </a>
      </div>
    </div>
  );
}
