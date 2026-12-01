import type {
  Bundle,
  ChhitReturn,
  ClosingSummary,
  ExpensesComputed,
  ExpensesInput,
  Rate,
  RateCalcResult,
} from './types.ts';

function toInt(val: number | '' | undefined): number {
  if (val === '' || val === undefined) return 0;
  return typeof val === 'number' ? Math.trunc(val) : parseInt(String(val), 10) || 0;
}

/**
 * Number of tickets issued by a single bundle (full or chhit).
 */
export function bundleIssued(bundle: Bundle): number {
  if (bundle.mode === 'full') {
    return bundle.perBundle || 0;
  }
  const f = toInt(bundle.first);
  const l = toInt(bundle.last);
  return l >= f && f > 0 ? l - f + 1 : 0;
}

/**
 * Number of tickets in a returned chhit range.
 */
export function chhitItemCount(chhit: ChhitReturn): number {
  const f = toInt(chhit.first);
  const l = toInt(chhit.last);
  return l >= f && f > 0 ? l - f + 1 : 0;
}

export function getFullBundles(rate: Rate): Bundle[] {
  return rate.bundles.filter((b) => b.mode === 'full');
}

export function getChhitBundles(rate: Rate): Bundle[] {
  return rate.bundles.filter((b) => b.mode === 'chhit');
}

export function getPerBundle(rate: Rate): number {
  const fulls = getFullBundles(rate);
  if (fulls.length > 0 && fulls[0].perBundle !== undefined) {
    return fulls[0].perBundle || 100;
  }
  return rate.perBundle || 100;
}

/**
 * Total tickets issued for a rate.
 */
export function rateIssued(rate: Rate): number {
  return rate.bundles.reduce((sum, b) => sum + bundleIssued(b), 0);
}

/**
 * Suggest the end of the 100-block containing `first` (e.g. 651 -> 700).
 */
export function suggestNextHundred(first: number | ''): number | '' {
  if (!first || first <= 0) return '';
  return Math.ceil(first / 100) * 100;
}

/**
 * Display order for closing and the final way bill: cheapest rate first.
 * An unfilled price goes last so a half-finished rate never leads the list.
 */
export function sortRatesByPrice(rates: Rate[]): Rate[] {
  const priceValue = (price: number | ''): number =>
    price === '' || !Number.isFinite(price) ? Number.POSITIVE_INFINITY : price;

  return [...rates].sort((a, b) => priceValue(a.price) - priceValue(b.price));
}

/** True when there is no usable ticket rate to move forward with. */
export function hasMissingPrice(rates: Rate[]): boolean {
  return (
    rates.length === 0 ||
    rates.some(
      (r) => r.price === '' || !Number.isFinite(r.price) || r.price <= 0,
    )
  );
}

/** True when another rate in `rates` already uses `price`. */
export function isDuplicateRatePrice(
  rates: Rate[],
  rateId: string,
  price: number | '',
): boolean {
  if (price === '' || !Number.isFinite(price)) return false;
  return rates.some((r) => r.id !== rateId && r.price === price);
}

/** True when any two rates in `rates` share the same numeric price. */
export function hasDuplicatePrice(rates: Rate[]): boolean {
  const seen = new Set<number>();
  for (const r of rates) {
    if (r.price === '' || !Number.isFinite(r.price)) continue;
    if (seen.has(r.price)) return true;
    seen.add(r.price);
  }
  return false;
}

/**
 * Compute aggregate closing figures for a single rate.
 */
export function rateCalc(rate: Rate): RateCalcResult {
  const bundles = rate.bundles || [];
  const fullBundles = getFullBundles(rate);
  const fullIssuedCount = fullBundles.length;
  const perBundle =
    fullIssuedCount > 0
      ? fullBundles[0].perBundle || 100
      : rate.perBundle || 100;

  const issued = bundles.reduce((sum, b) => sum + bundleIssued(b), 0);
  const fullBundlesAllowed = issued >= 100 && fullIssuedCount > 0;
  const retFull = fullBundlesAllowed
    ? Math.max(0, Math.min(fullIssuedCount, rate.returnedFullCount || 0))
    : 0;
  const retChhit = (rate.returnedChhits || []).reduce(
    (sum, c) => sum + chhitItemCount(c),
    0,
  );
  const rawReturned = retFull * perBundle + retChhit;
  const exceeded = rawReturned > issued;
  const returned = Math.min(issued, rawReturned);
  const sold = Math.max(0, issued - returned);

  return {
    issued,
    fullIssuedCount,
    perBundle,
    retFull,
    rawReturned,
    returned,
    sold,
    exceeded,
    amount: sold * (rate.price || 0),
  };
}

/** True when any rate has more returned tickets than issued tickets. */
export function hasExceededReturns(rates: Rate[]): boolean {
  return rates.some((r) => rateCalc(r).exceeded);
}

/**
 * Compute closing totals across all rates.
 */
export function computeClosingSummary(rates: Rate[]): ClosingSummary {
  return rates.reduce<ClosingSummary>(
    (acc, r) => {
      const rc = rateCalc(r);
      acc.totalSold += rc.sold;
      acc.grandTotal += rc.amount;
      return acc;
    },
    { totalSold: 0, grandTotal: 0 },
  );
}

type StaffPercentKey = 'driverPct' | 'conductorPct';

function clampPercent(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.min(100, Math.max(0, n));
}

/**
 * Apply an edited staff percentage. If driver + conductor would exceed 100,
 * reduce the other percentage by just enough to bring the sum back to 100.
 */
export function applyStaffPercent(
  input: ExpensesInput,
  changed: StaffPercentKey,
  value: number,
): Pick<ExpensesInput, StaffPercentKey> {
  const edited = clampPercent(value);
  const other: StaffPercentKey =
    changed === 'driverPct' ? 'conductorPct' : 'driverPct';
  const otherValue = clampPercent(input[other]);
  const overflow = edited + otherValue - 100;
  const adjustedOther =
    overflow > 0 ? Math.max(0, otherValue - overflow) : otherValue;

  if (changed === 'driverPct') {
    return { driverPct: edited, conductorPct: adjustedOther };
  }
  return { driverPct: adjustedOther, conductorPct: edited };
}

/**
 * Compute staff pay, total expenses, and cash in hand from total sale and expense inputs.
 */
export function computeExpenses(
  totalSale: number,
  input: ExpensesInput,
): ExpensesComputed {
  const driverPay = Math.round((totalSale * input.driverPct) / 100);
  const conductorPay = Math.round((totalSale * input.conductorPct) / 100);
  const totalExpenses =
    driverPay +
    conductorPay +
    input.diesel +
    input.pujo +
    input.petty +
    input.syndicate +
    input.toll +
    input.lateFine +
    input.tyreWork +
    input.mobil +
    input.bata +
    input.others;
  const cashInHand = totalSale - totalExpenses;

  return {
    ...input,
    driverPay,
    conductorPay,
    totalExpenses,
    cashInHand,
  };
}
