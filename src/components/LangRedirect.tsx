import { Navigate } from "@/lib/router-compat";
import { useTranslation } from "react-i18next";
import { languages, defaultLanguage } from "@/i18n/config";

/** Redirects "/" (and unknown paths) to the detected-language homepage. */
export const RootRedirect = () => {
  const { i18n } = useTranslation();
  const lang = languages.some((l) => l.code === i18n.language) ? i18n.language : defaultLanguage;
  return <Navigate to={`/${lang}`} replace />;
};

/** Redirects legacy non-localized URLs to their localized versions. */
export const LegacyRedirect = ({ to }: { to: string }) => {
  const { i18n } = useTranslation();
  const lang = languages.some((l) => l.code === i18n.language) ? i18n.language : defaultLanguage;
  return <Navigate to={`/${lang}${to}`} replace />;
};
