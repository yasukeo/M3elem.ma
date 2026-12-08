/** Moroccan CNIE number: 1–2 letters then up to 6 digits (same rule as submit_pro_verification). */
const CIN_PATTERN = /^[A-Z]{1,2}[0-9]{1,6}$/;

/** "ab 123-456" → "AB123456" */
export function normalizeCin(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function isValidCin(value: string): boolean {
  return CIN_PATTERN.test(normalizeCin(value));
}
