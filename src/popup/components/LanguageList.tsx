import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import type { Localization } from '@/types';
import { Globe, CheckCircle2 } from 'lucide-react';

interface LanguageListProps {
  localizations: Localization[];
  onFill: (selectedLanguages: string[]) => void;
  onClear: () => void;
  isFilling: boolean;
}

export function LanguageList({ localizations, onFill, onClear, isFilling }: LanguageListProps) {
  const { t } = useTranslation(['common', 'languages']);
  const [selectedLanguages, setSelectedLanguages] = useState<Set<string>>(new Set());
  const [selectAll, setSelectAll] = useState(false);

  const handleToggle = (language: string) => {
    setSelectedLanguages(prev => {
      const newSet = new Set(prev);
      if (newSet.has(language)) {
        newSet.delete(language);
      } else {
        newSet.add(language);
      }
      return newSet;
    });
  };

  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedLanguages(new Set());
    } else {
      setSelectedLanguages(new Set(localizations.map(l => l.language)));
    }
    setSelectAll(!selectAll);
  };

  const handleFill = () => {
    onFill(Array.from(selectedLanguages));
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Globe className="h-4 w-4" />
            {t('languageList.title', { count: localizations.length })}
          </CardTitle>
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSelectAll}
            >
              {selectAll ? t('buttons.deselectAll') : t('buttons.selectAll')}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onClear}
              disabled={isFilling}
            >
              {t('buttons.clear')}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="max-h-60 overflow-y-auto space-y-2 pr-2">
          {localizations.map((loc) => (
            <div
              key={loc.language}
              className="flex items-start space-x-3 p-2 rounded-md hover:bg-accent transition-colors"
            >
              <Checkbox
                id={loc.language}
                checked={selectedLanguages.has(loc.language)}
                onCheckedChange={() => handleToggle(loc.language)}
              />
              <div className="flex-1 space-y-1">
                <Label
                  htmlFor={loc.language}
                  className="text-sm font-medium cursor-pointer"
                >
                  {t(`languages:${loc.language}`, loc.language)}
                </Label>
                <p className="text-xs text-muted-foreground line-clamp-1">
                  {loc.displayName}
                </p>
              </div>
            </div>
          ))}
        </div>

        {localizations.length > 0 && (
          <div className="pt-3 border-t">
            <Button
              className="w-full"
              onClick={handleFill}
              disabled={selectedLanguages.size === 0 || isFilling}
            >
              {isFilling ? (
                <>{t('buttons.filling')}</>
              ) : (
                <>
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  {t('buttons.fill', { count: selectedLanguages.size })}
                </>
              )}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
