import { useNavigate } from '@/lib/router-compat';
import { useTranslation } from 'react-i18next';

export const useLocalizedNavigate = () => {
  const navigate = useNavigate();
  const { i18n } = useTranslation();

  const localizedNavigate = (path: string) => {
    // Ensure path starts with /
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    
    // Add language prefix
    const localizedPath = `/${i18n.language}${normalizedPath === '/' ? '' : normalizedPath}`;
    
    navigate(localizedPath);
  };

  return localizedNavigate;
};
