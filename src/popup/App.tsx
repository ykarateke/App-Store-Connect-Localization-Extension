import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { FileUploader } from './components/FileUploader';
import { LanguageList } from './components/LanguageList';
import { ResultsDisplay } from './components/ResultsDisplay';
import { ProgressTracker } from './components/ProgressTracker';
import { ValidationErrorDisplay } from './components/ValidationErrorDisplay';
import { LanguageSwitcher } from './components/LanguageSwitcher';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { parseFile } from '@/lib/parser';
import { saveLocalizations, getLocalizations, clearLocalizations, getProcessState, saveProcessState, clearProcessState, setShouldStop, setShouldPause, PROCESS_STATE_KEY } from '@/lib/storage';
import { ValidationError } from '@/lib/validation';
import type { Localization, MessagePayload, MessageResponse, FillResult, ProgressUpdate, ProgressMessage, ValidationError as ValidationErrorType } from '@/types';
import { AlertCircle, CheckCircle, Languages, Loader2 } from 'lucide-react';

export function App() {
  const { t } = useTranslation();
  const [localizations, setLocalizations] = useState<Localization[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isFilling, setIsFilling] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [fillResults, setFillResults] = useState<FillResult[] | null>(null);
  const [totalTime, setTotalTime] = useState<number | undefined>(undefined);
  const [progressData, setProgressData] = useState<ProgressUpdate | null>(null);
  const [validationErrors, setValidationErrors] = useState<ValidationErrorType[] | null>(null);
  const activeTabIdRef = useRef<number | null>(null);

  // Load saved localizations on mount
  useEffect(() => {
    getLocalizations().then(setLocalizations).catch(console.error);
  }, []);

  // Load process state on mount (restore progress if popup was closed)
  useEffect(() => {
    const loadProcessState = async () => {
      const state = await getProcessState();
      if (state?.isProcessing) {
        console.log('📊 Devam eden işlem bulundu, yükleniyor...', state);
        setIsFilling(true);
        setProgressData(state.progress);
        activeTabIdRef.current = state.tabId;
      }
    };

    loadProcessState();
  }, []);

  // Listen for progress updates from content script
  useEffect(() => {
    const handleMessage = (message: ProgressMessage) => {
      if (message.type === 'PROGRESS_UPDATE') {
        console.log('📊 Progress update received:', message.data);
        setProgressData(message.data);
      }
    };

    chrome.runtime.onMessage.addListener(handleMessage);
    return () => {
      chrome.runtime.onMessage.removeListener(handleMessage);
    };
  }, []);

  // Listen for storage changes (sync state across popup open/close)
  useEffect(() => {
    const handleStorageChange = (
      changes: { [key: string]: chrome.storage.StorageChange },
      areaName: string
    ) => {
      if (areaName === 'local' && changes[PROCESS_STATE_KEY]) {
        const newState = changes[PROCESS_STATE_KEY].newValue;
        console.log('🔄 Storage changed, updating UI:', newState);

        if (newState) {
          setIsFilling(newState.isProcessing);
          setIsPaused(newState.isPaused || false);
          setProgressData(newState.progress);
          activeTabIdRef.current = newState.tabId;
        } else {
          // Process state cleared (process finished)
          setIsFilling(false);
          setIsPaused(false);
          setProgressData(null);
        }
      }
    };

    chrome.storage.onChanged.addListener(handleStorageChange);
    return () => {
      chrome.storage.onChanged.removeListener(handleStorageChange);
    };
  }, []);

  const handleFileSelect = async (file: File) => {
    setIsLoading(true);
    setError(null);
    setSuccess(null);
    setValidationErrors(null);

    try {
      const parsed = await parseFile(file);
      setLocalizations(parsed);
      await saveLocalizations(parsed);
      setSuccess(t('messages:success.fileUploaded', { count: parsed.length }));
    } catch (err) {
      if (err instanceof ValidationError) {
        // Validation errors - show detailed list
        setValidationErrors(err.errors);
      } else {
        // Other errors - show generic message
        setError(err instanceof Error ? err.message : t('messages:error.fileUpload'));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleCloseValidationError = () => {
    setValidationErrors(null);
  };

  const handleClear = async () => {
    try {
      await clearLocalizations();
      setLocalizations([]);
      setFillResults(null);
      setTotalTime(undefined);
      setError(null);
      setSuccess(t('messages:success.dataCleared'));
    } catch (err) {
      setError(t('messages:error.dataClear'));
    }
  };

  const checkContentScriptReady = async (tabId: number): Promise<boolean> => {
    try {
      const response = await chrome.tabs.sendMessage(tabId, { type: 'PING' });
      return response?.status === 'ready';
    } catch (error) {
      console.error('Content script ping failed:', error);
      return false;
    }
  };

  const handlePause = async () => {
    console.log('⏸️  User requested pause');

    // Set shouldPause flag in storage (works even if popup closes)
    await setShouldPause(true);
    console.log('✅ shouldPause flag set in storage');

    // Also try to send direct message to content script (faster if popup is open)
    if (activeTabIdRef.current) {
      try {
        await chrome.tabs.sendMessage(activeTabIdRef.current, { type: 'PAUSE_FILLING' });
        console.log('✅ Direct pause message sent to content script');
      } catch (error) {
        console.warn('⚠️ Could not send direct message, will use storage flag', error);
      }
    }
  };

  const handleResume = async () => {
    console.log('▶️  User requested resume');

    // Clear shouldPause flag in storage
    await setShouldPause(false);
    console.log('✅ shouldPause flag cleared in storage');

    // Also try to send direct message to content script
    if (activeTabIdRef.current) {
      try {
        await chrome.tabs.sendMessage(activeTabIdRef.current, { type: 'RESUME_FILLING' });
        console.log('✅ Direct resume message sent to content script');
      } catch (error) {
        console.warn('⚠️ Could not send direct message, will use storage flag', error);
      }
    }

    setIsPaused(false);
  };

  const handleStop = async () => {
    console.log('⏹️  User requested stop');

    // Set shouldStop flag in storage (works even if popup closes)
    await setShouldStop(true);
    console.log('✅ shouldStop flag set in storage');

    // Also try to send direct message to content script (faster if popup is open)
    if (activeTabIdRef.current) {
      try {
        await chrome.tabs.sendMessage(activeTabIdRef.current, { type: 'STOP_FILLING' });
        console.log('✅ Direct stop message sent to content script');
      } catch (error) {
        console.warn('⚠️ Could not send direct message, will use storage flag', error);
      }
    }
  };

  const handleFill = async (selectedLanguages: string[]) => {
    setIsFilling(true);
    setError(null);
    setSuccess(null);
    setFillResults(null);
    setTotalTime(undefined);
    setProgressData(null);

    try {
      // Get active tab
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      if (!tab.id) {
        throw new Error(t('messages:error.noActiveTab'));
      }

      // Store tab ID for stop functionality
      activeTabIdRef.current = tab.id;

      // Initialize process state in storage
      await saveProcessState({
        isProcessing: true,
        shouldStop: false,
        shouldPause: false,
        isPaused: false,
        progress: null,
        startTime: Date.now(),
        tabId: tab.id,
      });

      // Check if we're on App Store Connect
      if (!tab.url?.includes('appstoreconnect.apple.com')) {
        throw new Error(t('messages:error.notOnAppStoreConnect'));
      }

      // Check if content script is ready
      console.log('Checking if content script is ready...');
      const isReady = await checkContentScriptReady(tab.id);

      if (!isReady) {
        throw new Error(t('messages:error.contentScriptNotReady'));
      }

      console.log('✅ Content script is ready!');

      // Filter selected localizations
      const selectedLocs = localizations.filter(loc =>
        selectedLanguages.includes(loc.language)
      );

      // Send message to content script
      const message: MessagePayload = {
        type: 'FILL_LOCALIZATIONS',
        selectedLanguages,
        localizations: selectedLocs,
      };

      const response = await chrome.tabs.sendMessage(tab.id, message) as MessageResponse;

      // Store results
      setFillResults(response.results);
      setTotalTime(response.totalTime);

      // Set success/error messages
      const successCount = response.results.filter(r => r.success).length;
      const failureCount = response.results.filter(r => !r.success).length;

      if (successCount > 0) {
        if (failureCount === 0) {
          setSuccess(t('messages:success.allFilled', { count: successCount, total: response.results.length }));
        } else {
          setSuccess(t('messages:success.partialFilled', { success: successCount, failed: failureCount }));
        }
      } else {
        setError(t('messages:error.noLanguagesFilled'));
      }

    } catch (err) {
      setError(err instanceof Error ? err.message : t('messages:error.unknown'));
      await clearProcessState();
    } finally {
      setIsFilling(false);
      setProgressData(null);
      activeTabIdRef.current = null;
    }
  };

  return (
    <div className="w-[400px] min-h-[500px] p-4 space-y-4">
      <Card className="border-none shadow-none">
        <CardHeader className="p-4 pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Languages className="h-6 w-6 text-primary" />
              <div>
                <CardTitle className="text-lg">{t('app.title')}</CardTitle>
                <CardDescription className="text-xs">
                  {t('app.subtitle')}
                </CardDescription>
              </div>
            </div>
            <LanguageSwitcher variant="dropdown" />
          </div>
        </CardHeader>
      </Card>

      {isFilling && progressData && (
        <ProgressTracker
          progress={progressData}
          isPaused={isPaused}
          onPause={handlePause}
          onResume={handleResume}
          onStop={handleStop}
        />
      )}

      {isFilling && !progressData && (
        <Alert>
          <Loader2 className="h-4 w-4 animate-spin" />
          <AlertTitle>{t('messages:alerts.processingStarted')}</AlertTitle>
          <AlertDescription>
            {t('messages:alerts.processingMessage')}
          </AlertDescription>
        </Alert>
      )}

      {validationErrors && validationErrors.length > 0 && (
        <ValidationErrorDisplay
          errors={validationErrors}
          onClose={handleCloseValidationError}
        />
      )}

      {error && !isFilling && !validationErrors && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>{t('messages:alerts.error')}</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && !isFilling && !validationErrors && (
        <Alert variant="success">
          <CheckCircle className="h-4 w-4" />
          <AlertTitle>{t('messages:alerts.success')}</AlertTitle>
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      <FileUploader onFileSelect={handleFileSelect} isLoading={isLoading} />

      {localizations.length > 0 && (
        <LanguageList
          localizations={localizations}
          onFill={handleFill}
          onClear={handleClear}
          isFilling={isFilling}
        />
      )}

      {fillResults && fillResults.length > 0 && (
        <ResultsDisplay results={fillResults} totalTime={totalTime} />
      )}

      {localizations.length === 0 && !fillResults && (
        <Card className="border-dashed">
          <CardContent className="p-6 text-center space-y-3">
            <p className="text-sm text-muted-foreground">
              {t('emptyState.instruction')}
            </p>
            <div className="text-xs text-muted-foreground space-y-1">
              <p>💡 <strong>{t('emptyState.firstTimeTitle')}</strong></p>
              <p className="pl-4">{t('emptyState.firstTimeStep1')}</p>
              <p className="pl-4">{t('emptyState.firstTimeStep2')}</p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="pt-2 border-t">
        <LanguageSwitcher variant="footer" />
      </div>
    </div>
  );
}
