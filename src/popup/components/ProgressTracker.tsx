import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Clock, Pause, Play, Square, TrendingUp } from 'lucide-react';
import type { ProgressUpdate } from '@/types';

interface ProgressTrackerProps {
  progress: ProgressUpdate;
  isPaused?: boolean;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
}

export function ProgressTracker({ progress, isPaused = false, onPause, onResume, onStop }: ProgressTrackerProps) {
  const { t } = useTranslation(['common', 'languages']);
  const percentage = Math.round((progress.completedCount / progress.totalCount) * 100);

  const formatTime = (ms: number): string => {
    const seconds = Math.floor(ms / 1000);
    if (seconds < 60) {
      return `${seconds}${t('timeFormat.seconds')}`;
    }
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return t('timeFormat.minutesSeconds', { seconds: remainingSeconds }).replace('m', `${minutes}m`);
  };

  return (
    <Card className={isPaused ? "border-amber-200 bg-amber-50" : "border-blue-200 bg-blue-50"}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className={`text-base ${isPaused ? 'text-amber-900' : 'text-blue-900'}`}>
            {isPaused ? t('progress.pausedTitle') : t('progress.title')}
          </CardTitle>
          <div className="flex gap-2">
            {isPaused ? (
              <Button
                variant="default"
                size="sm"
                onClick={onResume}
                className="h-8"
              >
                <Play className="mr-1 h-3 w-3" />
                {t('buttons.resume')}
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={onPause}
                className="h-8"
              >
                <Pause className="mr-1 h-3 w-3" />
                {t('buttons.pause')}
              </Button>
            )}
            <Button
              variant="destructive"
              size="sm"
              onClick={onStop}
              className="h-8"
            >
              <Square className="mr-1 h-3 w-3" />
              {t('buttons.stop')}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Paused message or current language */}
        {isPaused ? (
          <div className="text-sm font-medium text-amber-900 text-center py-2">
            {t('progress.pausedMessage')}
          </div>
        ) : (
          <div className={`text-sm font-medium ${isPaused ? 'text-amber-900' : 'text-blue-900'}`}>
            {t('progress.currentLanguage', { language: t(`languages:${progress.currentLanguage}`, progress.currentLanguage) })}
          </div>
        )}

        {/* Progress bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-blue-700">
            <span>{t('progress.completed', { completed: progress.completedCount, total: progress.totalCount })}</span>
            <span className="font-semibold">{percentage}%</span>
          </div>
          <Progress value={percentage} className="h-2" />
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-2 pt-2">
          <div className="flex items-center gap-2 text-xs text-blue-700">
            <Clock className="h-3 w-3" />
            <div>
              <div className="font-medium">{t('progress.elapsedTime')}</div>
              <div className="text-blue-600">{formatTime(progress.elapsedTime)}</div>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-blue-700">
            <TrendingUp className="h-3 w-3" />
            <div>
              <div className="font-medium">{t('progress.estimatedRemaining')}</div>
              <div className="text-blue-600">~{formatTime(progress.estimatedRemaining)}</div>
            </div>
          </div>
        </div>

        {!isPaused && (
          <div className="pt-2 border-t border-blue-200 text-xs text-blue-600">
            💡 {t('progress.stopHint')}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
