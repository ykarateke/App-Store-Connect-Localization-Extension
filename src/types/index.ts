export interface Localization {
  language: string;
  displayName: string;
  description: string;
  status?: string;
}

export interface LocalizationData {
  localizations: Localization[];
}

export interface MessagePayload {
  type: 'FILL_LOCALIZATIONS' | 'STOP_FILLING' | 'PAUSE_FILLING' | 'RESUME_FILLING' | 'PING';
  selectedLanguages?: string[];
  localizations?: Localization[];
}

export interface ProgressUpdate {
  currentLanguage: string;
  completedCount: number;
  totalCount: number;
  elapsedTime: number; // milliseconds
  estimatedRemaining: number; // milliseconds
}

export interface ProgressMessage {
  type: 'PROGRESS_UPDATE';
  data: ProgressUpdate;
}

export interface FillResult {
  language: string;
  success: boolean;
  isNew: boolean; // Yeni eklendi mi yoksa güncellendi mi
  error?: string;
  retryCount?: number;
}

export interface MessageResponse {
  success: boolean;
  message: string;
  results: FillResult[];
  totalTime?: number; // milliseconds
}

export interface ValidationError {
  language: string;
  field: 'displayName' | 'description';
  currentLength: number;
  maxLength: number;
  value: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

export interface ProcessState {
  isProcessing: boolean;
  shouldStop: boolean;
  shouldPause: boolean;
  isPaused: boolean;
  progress: ProgressUpdate | null;
  startTime: number;
  tabId: number | null;
}
