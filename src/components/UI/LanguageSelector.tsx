import { Globe } from 'lucide-react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useLocation } from '@/lib/router-compat';
import { languages, LanguageCode } from '@/i18n/config';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';

export const LanguageSelector = () => {
  const { i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  const routeLang = location.pathname.split('/').filter(Boolean)[0];
  const currentLang = languages.find(l => l.code === routeLang) || languages.find(l => l.code === i18n.language) || languages[0];

  useEffect(() => {
    if (languages.some(l => l.code === routeLang) && i18n.language !== routeLang) {
      void i18n.changeLanguage(routeLang);
    }
  }, [i18n, routeLang]);

  const handleLanguageChange = (langCode: LanguageCode) => {
    // Get the current path without the language prefix
    const pathParts = location.pathname.split('/').filter(Boolean);
    const currentLangInPath = languages.find(l => l.code === pathParts[0]);
    
    let newPath: string;
    if (currentLangInPath) {
      // Replace the language prefix
      pathParts[0] = langCode;
      newPath = '/' + pathParts.join('/');
    } else {
      // Add language prefix
      newPath = `/${langCode}${location.pathname === '/' ? '' : location.pathname}`;
    }

    // Change i18n language
    i18n.changeLanguage(langCode);
    
    // Navigate to the new path
    navigate(newPath);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="glass-panel border-0 gap-2 px-3">
          <Globe className="w-4 h-4" />
          <span className="hidden sm:inline">{currentLang.nativeName}</span>
          <span className="sm:hidden">{currentLang.code.toUpperCase()}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent 
        align="end" 
        className="w-48 bg-card/95 backdrop-blur-xl border-border/50"
      >
        {languages.map((lang) => (
          <DropdownMenuItem
            key={lang.code}
            onClick={() => handleLanguageChange(lang.code)}
            className={`flex items-center justify-between cursor-pointer ${
              i18n.language === lang.code ? 'bg-primary/20 text-primary' : ''
            }`}
          >
            <span>{lang.nativeName}</span>
            <span className="text-xs text-muted-foreground">{lang.name}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
