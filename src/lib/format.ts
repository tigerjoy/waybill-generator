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

/**
 * Format ISO date (YYYY-MM-DD) into "Tue, 24 Nov 2026".
 */
export function formatWaybillDate(iso: string): string {
  if (!iso) return 'Tue, 24 Nov 2026';
  const parts = iso.split('-');
  if (parts.length !== 3) return 'Tue, 24 Nov 2026';
  const d = new Date(
    parseInt(parts[0], 10),
    parseInt(parts[1], 10) - 1,
    parseInt(parts[2], 10),
  );
  if (Number.isNaN(d.getTime())) return 'Tue, 24 Nov 2026';
  return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
