import type { Localization, ProcessState } from '@/types';

const STORAGE_KEY = 'app_store_localizations';
const PROCESS_STATE_KEY = 'app_store_process_state';

export async function saveLocalizations(localizations: Localization[]): Promise<void> {
  return new Promise((resolve, reject) => {
    chrome.storage.local.set({ [STORAGE_KEY]: localizations }, () => {
      if (chrome.runtime.lastError) {
        reject(chrome.runtime.lastError);
      } else {
        resolve();
      }
    });
  });
}

export async function getLocalizations(): Promise<Localization[]> {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get([STORAGE_KEY], (result) => {
      if (chrome.runtime.lastError) {
        reject(chrome.runtime.lastError);
      } else {
        resolve(result[STORAGE_KEY] || []);
      }
    });
  });
}

export async function clearLocalizations(): Promise<void> {
  return new Promise((resolve, reject) => {
    chrome.storage.local.remove([STORAGE_KEY], () => {
      if (chrome.runtime.lastError) {
        reject(chrome.runtime.lastError);
      } else {
        resolve();
      }
    });
  });
}

// ============================================================================
// PROCESS STATE MANAGEMENT
// ============================================================================

export async function saveProcessState(state: ProcessState): Promise<void> {
  return new Promise((resolve, reject) => {
    chrome.storage.local.set({ [PROCESS_STATE_KEY]: state }, () => {
      if (chrome.runtime.lastError) {
        reject(chrome.runtime.lastError);
      } else {
        resolve();
      }
    });
  });
}

export async function getProcessState(): Promise<ProcessState | null> {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get([PROCESS_STATE_KEY], (result) => {
      if (chrome.runtime.lastError) {
        reject(chrome.runtime.lastError);
      } else {
        resolve(result[PROCESS_STATE_KEY] || null);
      }
    });
  });
}

export async function clearProcessState(): Promise<void> {
  return new Promise((resolve, reject) => {
    chrome.storage.local.remove([PROCESS_STATE_KEY], () => {
      if (chrome.runtime.lastError) {
        reject(chrome.runtime.lastError);
      } else {
        resolve();
      }
    });
  });
}

export async function setShouldStop(shouldStop: boolean): Promise<void> {
  const state = await getProcessState();
  if (state) {
    state.shouldStop = shouldStop;
    await saveProcessState(state);
  }
}

export async function setShouldPause(shouldPause: boolean): Promise<void> {
  const state = await getProcessState();
  if (state) {
    state.shouldPause = shouldPause;
    await saveProcessState(state);
  }
}

export { PROCESS_STATE_KEY };
