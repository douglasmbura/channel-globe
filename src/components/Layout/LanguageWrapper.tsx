import { useEffect } from 'react';
import { useParams, useNavigate, useLocation, Outlet } from '@/lib/router-compat';
import { useTranslation } from 'react-i18next';
import { languages, LanguageCode, defaultLanguage } from '@/i18n/config';

export const LanguageWrapper = () => {
  const { lang } = useParams<{ lang: string }>();
  const { i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Validate the language parameter
    const isValidLang = languages.some(l => l.code === lang);
    
    if (isValidLang && lang !== i18n.language) {
      i18n.changeLanguage(lang as LanguageCode);
    } else if (!isValidLang && lang) {
      // Invalid language code, redirect to detected or default language
      const detectedLang = i18n.language || defaultLanguage;
      const pathWithoutLang = location.pathname.replace(`/${lang}`, '');
      navigate(`/${detectedLang}${pathWithoutLang || ''}`, { replace: true });
    }
  }, [lang, i18n, navigate, location.pathname]);

  return <Outlet />;
};
