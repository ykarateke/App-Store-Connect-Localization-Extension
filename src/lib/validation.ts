import type { Localization, ValidationError as ValidationErrorType, ValidationResult } from '@/types';

/**
 * Character limits for App Store Connect localization fields
 */
export const LIMITS = {
  displayName: 35,
  description: 55,
} as const;

/**
 * Custom error class for validation failures
 */
export class ValidationError extends Error {
  constructor(public errors: ValidationErrorType[]) {
    super('Karakter limiti aşıldı');
    this.name = 'ValidationError';
  }
}

/**
 * Validate localizations against character limits
 *
 * @param localizations - Array of localizations to validate
 * @returns ValidationResult with isValid flag and array of errors
 */
export function validateLocalizations(localizations: Localization[]): ValidationResult {
  const errors: ValidationErrorType[] = [];

  localizations.forEach(loc => {
    // Validate displayName
    if (loc.displayName.length > LIMITS.displayName) {
      errors.push({
        language: loc.language,
        field: 'displayName',
        currentLength: loc.displayName.length,
        maxLength: LIMITS.displayName,
        value: loc.displayName,
      });
    }

    // Validate description
    if (loc.description.length > LIMITS.description) {
      errors.push({
        language: loc.language,
        field: 'description',
        currentLength: loc.description.length,
        maxLength: LIMITS.description,
        value: loc.description,
      });
    }
  });

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Helper to group errors by language
 */
export function groupErrorsByLanguage(errors: ValidationErrorType[]): Record<string, ValidationErrorType[]> {
  return errors.reduce((acc, error) => {
    if (!acc[error.language]) {
      acc[error.language] = [];
    }
    acc[error.language].push(error);
    return acc;
  }, {} as Record<string, ValidationErrorType[]>);
}
