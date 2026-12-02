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
 * Adjust the number of full bundles on a rate while preserving chhit bundles.
 */
export function setFullBundleCountOnRate(rate: Rate, nextCount: number): Rate {
  const clamped = Math.max(0, nextCount);
  const per = getPerBundle(rate);
  let fulls = getFullBundles(rate);
  const chhits = getChhitBundles(rate);

  if (clamped > fulls.length) {
    const added: Bundle[] = [];
    for (let i = fulls.length; i < clamped; i++) {
      added.push({
        mode: 'full',
        qty: 1,
        perBundle: per,
        first: '',
        last: '',
        firstReturned: 'all_sold',
      });
    }
    fulls = [...fulls, ...added];
  } else if (clamped < fulls.length) {
    fulls = fulls.slice(0, clamped);
  }

  return {
    ...rate,
    perBundle: per,
    bundles: [...fulls, ...chhits],
  };
}

/**
 * Total tickets issued for a rate.
 */
export function rateIssued(rate: Rate): number {
  if (rate.issuedInputMode === 'direct') {
    return Math.max(0, toInt(rate.directIssued));
  }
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

/** True when a rate row has neither a price nor any ticket data. */
export function isEmptyRate(rate: Rate): boolean {
  const hasPrice = rate.price !== '' && Number.isFinite(rate.price) && rate.price > 0;
  const hasDirectIssued = rate.directIssued !== '' && rate.directIssued !== undefined && rate.directIssued > 0;
  const hasDirectReturned = rate.directReturned !== '' && rate.directReturned !== undefined && rate.directReturned > 0;
  return (
    !hasPrice &&
    !hasDirectIssued &&
    !hasDirectReturned &&
    (rate.bundles || []).length === 0 &&
    (rate.returnedFullCount || 0) === 0 &&
    (rate.returnedChhits || []).length === 0
  );
}

/** True when there is no usable ticket rate to move forward with. */
export function hasMissingPrice(rates: Rate[]): boolean {
  const nonEmpty = rates.filter((r) => !isEmptyRate(r));
  return (
    nonEmpty.length === 0 ||
    nonEmpty.some((r) => r.price === '' || !Number.isFinite(r.price) || r.price <= 0)
  );
}

/**
 * Compute aggregate closing figures for a single rate.
 */
export function rateCalc(rate: Rate): RateCalcResult {
  const fullBundles = getFullBundles(rate);
  const fullIssuedCount = fullBundles.length;
  const perBundle =
    fullIssuedCount > 0
      ? fullBundles[0].perBundle || 100
      : rate.perBundle || 100;

  const issued = rateIssued(rate);
  const retFull =
    rate.returnedInputMode === 'direct'
      ? 0
      : Math.max(0, Math.min(fullIssuedCount, rate.returnedFullCount || 0));
  const rawReturned =
    rate.returnedInputMode === 'direct'
      ? Math.max(0, toInt(rate.directReturned))
      : retFull * perBundle +
        (rate.returnedChhits || []).reduce(
          (sum, c) => sum + chhitItemCount(c),
          0,
        );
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
    input.mobil;
  const cashInHand = totalSale - totalExpenses;

  return {
    ...input,
    driverPay,
    conductorPay,
    totalExpenses,
    cashInHand,
  };
}
