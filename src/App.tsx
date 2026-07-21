import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LanguageWrapper } from "@/components/Layout/LanguageWrapper";
import { languages, defaultLanguage } from "@/i18n/config";
import Index from "./pages/Index";
import WhoWeAre from "./pages/WhoWeAre";
import TermsOfService from "./pages/TermsOfService";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import WatchCountry from "./pages/WatchCountry";
import WatchChannel from "./pages/WatchChannel";
import Blog from "./pages/Blog";
import BlogPost from "./pages/BlogPost";
import WatchGenre from "./pages/WatchGenre";
import WatchCountryGenre from "./pages/WatchCountryGenre";
import Auth from "./pages/Auth";
import OAuthConsent from "./pages/OAuthConsent";
import { AuthProvider } from "./hooks/useAuth";
import { CookieConsent } from "./components/CookieConsent";


const queryClient = new QueryClient();

// Component to handle root redirect based on detected language
const RootRedirect = () => {
  const { i18n } = useTranslation();
  const lang = languages.some(l => l.code === i18n.language) 
    ? i18n.language 
    : defaultLanguage;
  return <Navigate to={`/${lang}`} replace />;
};

// Component to handle old URL redirects to localized versions
const LegacyRedirect = ({ to }: { to: string }) => {
  const { i18n } = useTranslation();
  const lang = languages.some(l => l.code === i18n.language) 
    ? i18n.language 
    : defaultLanguage;
  return <Navigate to={`/${lang}${to}`} replace />;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <CookieConsent />
        <BrowserRouter>
          <Routes>
            {/* Root redirect to detected language */}
            <Route path="/" element={<RootRedirect />} />

            {/* OAuth 2.1 consent page for MCP clients */}
            <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />

            {/* Legacy URLs redirect to localized versions */}
            <Route path="/who-we-are" element={<LegacyRedirect to="/who-we-are" />} />
            <Route path="/terms" element={<LegacyRedirect to="/terms" />} />
            <Route path="/privacy" element={<LegacyRedirect to="/privacy" />} />

            {/* Language-prefixed routes */}
            <Route path="/:lang" element={<LanguageWrapper />}>
              <Route index element={<Index />} />
              <Route path="auth" element={<Auth />} />
              <Route path="watch" element={<WatchCountry />} />
              {/* Genre routes MUST come before /watch/:country/:channel to avoid slug collision */}
              <Route path="watch/genre" element={<WatchGenre />} />
              <Route path="watch/genre/:genre" element={<WatchGenre />} />
              <Route path="watch/:country" element={<WatchCountry />} />
              {/* Country-genre matrix MUST come before /watch/:country/:channel */}
              <Route path="watch/:country/genre/:genre" element={<WatchCountryGenre />} />
              <Route path="watch/:country/:channel" element={<WatchChannel />} />
              <Route path="who-we-are" element={<WhoWeAre />} />
              <Route path="terms" element={<TermsOfService />} />
              <Route path="privacy" element={<PrivacyPolicy />} />
              <Route path="blog" element={<Blog />} />
              <Route path="blog/:slug" element={<BlogPost />} />
            </Route>

            {/* Catch-all redirect to homepage */}
            <Route path="*" element={<RootRedirect />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
