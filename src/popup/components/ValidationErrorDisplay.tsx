import { useTranslation } from 'react-i18next';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertCircle } from 'lucide-react';
import type { ValidationError } from '@/types';
import { groupErrorsByLanguage } from '@/lib/validation';

interface ValidationErrorDisplayProps {
  errors: ValidationError[];
  onClose: () => void;
}

export function ValidationErrorDisplay({ errors, onClose }: ValidationErrorDisplayProps) {
  const { t } = useTranslation(['common', 'languages']);
  const byLanguage = groupErrorsByLanguage(errors);
  const languageCount = Object.keys(byLanguage).length;

  return (
    <Alert variant="destructive" className="border-red-300">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>{t('validation.title')}</AlertTitle>
      <AlertDescription className="space-y-3">
        <p className="text-sm">
          {t('validation.message', { count: errors.length, languages: languageCount })}
        </p>

        {/* Detailed error list */}
        <div className="mt-3 max-h-60 overflow-y-auto space-y-3 border-t border-red-200 pt-3">
          {Object.entries(byLanguage).map(([lang, errs]) => (
            <div key={lang} className="border-l-2 border-red-400 pl-3 space-y-2">
              <div className="font-semibold text-sm">
                {t(`languages:${lang}`, lang)}
              </div>
              {errs.map((err, idx) => (
                <div key={idx} className="space-y-1">
                  <Badge variant="destructive" className="text-xs">
                    {t('validation.fieldLabel', {
                      field: t(`fieldNames.${err.field}`),
                      current: err.currentLength,
                      max: err.maxLength
                    })}
                  </Badge>
                  <p className="text-xs text-red-800 truncate opacity-90" title={err.value}>
                    "{err.value}"
                  </p>
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* Close button */}
        <div className="pt-2 border-t border-red-200">
          <Button
            variant="outline"
            size="sm"
            onClick={onClose}
            className="w-full"
          >
            {t('buttons.ok')}
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
}
