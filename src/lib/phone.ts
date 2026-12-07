/** Moroccan mobile numbers: 06/07 + 8 digits, stored as E.164 (+2126XXXXXXXX). */
const MOBILE_RE = /^(?:\+?212|00212|0)?([67]\d{8})$/;

export function toE164(input: string): string | null {
  const digits = input.replace(/[\s.\-()]/g, '');
  const match = MOBILE_RE.exec(digits);
  return match ? `+212${match[1]}` : null;
}

/** "+212612345678" → "+212 6 12 34 56 78" */
export function formatPhone(e164: string): string {
  const local = e164.replace(/^\+212/, '');
  if (local.length !== 9) return e164;
  return `+212 ${local[0]} ${local.slice(1, 3)} ${local.slice(3, 5)} ${local.slice(5, 7)} ${local.slice(7, 9)}`;
}

/** Formats what the user types after the +212 prefix: "612345678" → "6 12 34 56 78". */
export function formatLocalInput(raw: string): string {
  const d = raw.replace(/\D/g, '').replace(/^0/, '').slice(0, 9);
  const parts = [d.slice(0, 1), d.slice(1, 3), d.slice(3, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean);
  return parts.join(' ');
}
