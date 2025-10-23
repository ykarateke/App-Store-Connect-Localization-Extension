import { Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { setLanguagePreference, type Language } from '@/i18n/storage';

interface LanguageSwitcherProps {
  variant?: 'dropdown' | 'footer';
}

export const LanguageSwitcher = ({ variant = 'dropdown' }: LanguageSwitcherProps) => {
  const { i18n } = useTranslation();

  const changeLanguage = async (language: Language) => {
    await setLanguagePreference(language);
    await i18n.changeLanguage(language);
  };

  if (variant === 'footer') {
    return (
      <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
        <button
          onClick={() => changeLanguage('tr')}
          className={`hover:text-foreground transition-colors ${
            i18n.language === 'tr' ? 'font-semibold text-foreground' : ''
          }`}
        >
          TR
        </button>
        <span>|</span>
        <button
          onClick={() => changeLanguage('en')}
          className={`hover:text-foreground transition-colors ${
            i18n.language === 'en' ? 'font-semibold text-foreground' : ''
          }`}
        >
          EN
        </button>
      </div>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex items-center gap-2 px-3 py-2 rounded-md hover:bg-accent transition-colors">
          <Globe className="h-4 w-4" />
          <span className="text-sm font-medium">{i18n.language.toUpperCase()}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          onClick={() => changeLanguage('tr')}
          className={i18n.language === 'tr' ? 'bg-accent' : ''}
        >
          <span className="flex items-center gap-2">
            <span>🇹🇷</span>
            <span>Türkçe</span>
          </span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => changeLanguage('en')}
          className={i18n.language === 'en' ? 'bg-accent' : ''}
        >
          <span className="flex items-center gap-2">
            <span>🇬🇧</span>
            <span>English</span>
          </span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
