import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle2, XCircle, Clock, Plus, RefreshCw } from 'lucide-react';
import type { FillResult } from '@/types';

interface ResultsDisplayProps {
  results: FillResult[];
  totalTime?: number;
}

export function ResultsDisplay({ results, totalTime }: ResultsDisplayProps) {
  const { t } = useTranslation(['common', 'languages']);
  const successCount = results.filter(r => r.success).length;
  const failureCount = results.filter(r => !r.success).length;
  const newCount = results.filter(r => r.success && r.isNew).length;
  const updatedCount = results.filter(r => r.success && !r.isNew).length;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center justify-between">
          <span>{t('results.title')}</span>
          {totalTime && (
            <div className="flex items-center gap-1 text-sm font-normal text-muted-foreground">
              <Clock className="h-3 w-3" />
              {(totalTime / 1000).toFixed(1)}{t('timeFormat.seconds')}
            </div>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Summary Stats */}
        <div className="grid grid-cols-2 gap-2 pb-2 border-b">
          <div className="text-center p-2 bg-green-50 rounded-lg">
            <div className="text-2xl font-bold text-green-600">{successCount}</div>
            <div className="text-xs text-green-700">{t('results.successful')}</div>
          </div>
          {failureCount > 0 && (
            <div className="text-center p-2 bg-red-50 rounded-lg">
              <div className="text-2xl font-bold text-red-600">{failureCount}</div>
              <div className="text-xs text-red-700">{t('results.failed')}</div>
            </div>
          )}
        </div>

        {/* Detailed breakdown */}
        {successCount > 0 && (
          <div className="flex items-center gap-3 text-sm">
            {newCount > 0 && (
              <div className="flex items-center gap-1 text-blue-600">
                <Plus className="h-3 w-3" />
                <span>{t('results.newAdded', { count: newCount })}</span>
              </div>
            )}
            {updatedCount > 0 && (
              <div className="flex items-center gap-1 text-amber-600">
                <RefreshCw className="h-3 w-3" />
                <span>{t('results.updated', { count: updatedCount })}</span>
              </div>
            )}
          </div>
        )}

        {/* Results list */}
        <div className="space-y-1 max-h-48 overflow-y-auto">
          {results.map((result, idx) => (
            <div
              key={idx}
              className={`flex items-start gap-2 p-2 rounded-md text-sm ${
                result.success
                  ? 'bg-green-50'
                  : 'bg-red-50'
              }`}
            >
              {result.success ? (
                <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
              ) : (
                <XCircle className="h-4 w-4 text-red-600 mt-0.5 flex-shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <div className={`font-medium ${
                  result.success ? 'text-green-900' : 'text-red-900'
                }`}>
                  {t(`languages:${result.language}`, result.language)}
                  {result.success && (
                    <span className="ml-1 text-xs font-normal opacity-75">
                      ({result.isNew ? t('results.new') : t('results.updatedStatus')})
                    </span>
                  )}
                </div>
                {!result.success && result.error && (
                  <div className="text-xs text-red-700 mt-0.5">
                    {result.error}
                  </div>
                )}
                {result.retryCount !== undefined && result.retryCount > 0 && (
                  <div className="text-xs opacity-75 mt-0.5">
                    {t('results.afterRetries', { count: result.retryCount })}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {failureCount > 0 && (
          <div className="pt-2 border-t text-xs text-muted-foreground">
            💡 {t('results.retryHint')}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
