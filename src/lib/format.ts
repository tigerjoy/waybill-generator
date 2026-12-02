import type { Language } from './i18n/languages.ts';

/**
 * Format an amount in Indian Rupees with grouping and Unicode minus for negatives.
 */
export function fmtINR(n: number): string {
  const neg = n < 0;
  return `${neg ? '−₹' : '₹'}${Math.abs(Math.round(n)).toLocaleString('en-IN')}`;
}

/**
 * Parse a numeric input string (stripping non-digits except decimal point).
 */
export function parseNum(value: string | number | undefined | null): number {
  const n = parseFloat(String(value ?? '').replace(/[^\d.]/g, ''));
  return Number.isNaN(n) ? 0 : n;
}

/**
 * Parse an integer string (digits only).
 */
export function parseIntDigits(value: string): number {
  return parseInt(value.replace(/[^\d]/g, ''), 10) || 0;
}

/**
 * Parse an optional integer string: empty string stays empty, digits become a number.
 */
export function parseOptionalDigits(value: string): number | '' {
  const digits = value.replace(/[^\d]/g, '');
  return digits ? parseInt(digits, 10) : '';
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

/** Today's date in canonical YYYY-MM-DD form, using the device's local date. */
export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Parse an ISO date as UTC so the result never shifts with device timezone. */
function parseISODate(iso: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const date = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Format ISO date (YYYY-MM-DD) into "Tue, 24 Nov 2026" (English) or its
 * Bengali equivalent. Storage always calls this without a language, so the
 * saved `Trip.date` string stays in English; callers pass the active language
 * when displaying it.
 */
export function formatWaybillDate(
  iso: string,
  language: Language = 'en',
): string {
  const date = parseISODate(iso) ?? parseISODate(todayISO())!;

  if (language === 'bn') {
    return new Intl.DateTimeFormat('bn-BD', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  }

  return `${DAYS[date.getUTCDay()]}, ${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/** Short form used on the printed way bill, e.g. "24 Nov 2026". */
export function formatWaybillDateShort(
  iso: string,
  language: Language = 'en',
): string {
  const date = parseISODate(iso) ?? parseISODate(todayISO())!;

  if (language === 'bn') {
    return new Intl.DateTimeFormat('bn-BD', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  }

  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}
