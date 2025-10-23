import Papa from 'papaparse';
import type { Localization, LocalizationData } from '@/types';
import { validateLocalizations, ValidationError } from './validation';

export async function parseJSON(file: File): Promise<Localization[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const data: LocalizationData = JSON.parse(content);

        if (!data.localizations || !Array.isArray(data.localizations)) {
          throw new Error('Geçersiz JSON formatı. "localizations" array\'i bulunamadı.');
        }

        resolve(data.localizations);
      } catch (error) {
        reject(error instanceof Error ? error : new Error('JSON parse hatası'));
      }
    };

    reader.onerror = () => reject(new Error('Dosya okuma hatası'));
    reader.readAsText(file);
  });
}

export async function parseCSV(file: File): Promise<Localization[]> {
  return new Promise((resolve, reject) => {
    Papa.parse<Localization>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.errors.length > 0) {
          reject(new Error(`CSV parse hatası: ${results.errors[0].message}`));
          return;
        }

        const localizations = results.data.filter(row =>
          row.language && row.displayName && row.description
        );

        if (localizations.length === 0) {
          reject(new Error('CSV dosyasında geçerli veri bulunamadı'));
          return;
        }

        resolve(localizations);
      },
      error: (error) => {
        reject(new Error(`CSV okuma hatası: ${error.message}`));
      }
    });
  });
}

export async function parseFile(file: File): Promise<Localization[]> {
  const extension = file.name.split('.').pop()?.toLowerCase();

  let localizations: Localization[];

  if (extension === 'json') {
    localizations = await parseJSON(file);
  } else if (extension === 'csv') {
    localizations = await parseCSV(file);
  } else {
    throw new Error('Desteklenmeyen dosya formatı. Sadece .json veya .csv dosyaları yükleyebilirsiniz.');
  }

  // Validate character limits
  const validation = validateLocalizations(localizations);
  if (!validation.isValid) {
    throw new ValidationError(validation.errors);
  }

  return localizations;
}
