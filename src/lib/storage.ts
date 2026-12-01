import { computeClosingSummary, computeExpenses } from './calculations.ts';
import { formatWaybillDate } from './format.ts';
import type {
  Bundle,
  ChhitReturn,
  ExpensesInput,
  Rate,
  Trip,
  WaybillState,
} from './types.ts';

const V1_KEY = 'joymaa_waybill_v1';
const V2_KEY = 'joymaa_waybill_v2';
const BUSES_KEY = 'joymaa_saved_buses';

export const DEFAULT_BUSES: string[] = [
  'WB 07 J 4625',
  'WB 07 K 1190',
  'WB 19 H 8834',
  'WB 04 G 3021',
];

export const DEFAULT_TRIP: Trip = {
  dateISO: '2026-11-24',
  date: formatWaybillDate('2026-11-24'),
  busNo: 'WB 07 J 4625',
  driverName: 'Ramesh Mondal',
  driverLicense: 'WB07 20180045192',
  conductorName: 'Suman Das',
  bagMoney: '500',
};

export const DEFAULT_RATES: Rate[] = [
  {
    id: 'r1',
    price: 8,
    perBundle: 100,
    bundles: [{ mode: 'full', qty: 1, perBundle: 100, first: 601, last: 700 }],
    returnedFullCount: 0,
    returnedChhits: [],
  },
  {
    id: 'r2',
    price: 10,
    perBundle: 100,
    bundles: [
      { mode: 'full', qty: 1, perBundle: 100, first: 601, last: 700 },
      { mode: 'full', qty: 1, perBundle: 100, first: 601, last: 700 },
      { mode: 'chhit', qty: 1, perBundle: 50, first: 651, last: 700 },
    ],
    returnedFullCount: 0,
    returnedChhits: [
      { first: 689, last: 700 },
      { first: 651, last: 700 },
    ],
  },
  {
    id: 'r3',
    price: 12,
    perBundle: 100,
    bundles: [{ mode: 'full', qty: 1, perBundle: 100, first: 601, last: 700 }],
    returnedFullCount: 0,
    returnedChhits: [],
  },
  {
    id: 'r4',
    price: 15,
    perBundle: 100,
    bundles: [{ mode: 'chhit', qty: 1, perBundle: 50, first: 650, last: 700 }],
    returnedFullCount: 0,
    returnedChhits: [{ first: 679, last: 700 }],
  },
  {
    id: 'r5',
    price: 20,
    perBundle: 100,
    bundles: [{ mode: 'chhit', qty: 1, perBundle: 50, first: 650, last: 700 }],
    returnedFullCount: 0,
    returnedChhits: [{ first: 671, last: 700 }],
  },
];

export const DEFAULT_EXPENSES: ExpensesInput = {
  tripNo: '3.5',
  driverPct: 13,
  conductorPct: 10,
  diesel: 450,
  pujo: 0,
  petty: 40,
  syndicate: 30,
  toll: 60,
  lateFine: 0,
  tyreWork: 0,
  mobil: 0,
  bata: 0,
  others: 0,
};

function cloneDefaults<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function normalizeRates(rawRates: Rate[]): Rate[] {
  return rawRates.map((r) => {
    const nextBundles: Bundle[] = [];
    for (const b of r.bundles || []) {
      const qty = parseInt(String(b.qty ?? 1), 10) || 1;
      if (b.mode === 'full' && qty > 1) {
        for (let i = 0; i < qty; i++) {
          nextBundles.push({
            mode: 'full',
            qty: 1,
            perBundle: parseInt(String(b.perBundle ?? 100), 10) || 100,
            first: 601,
            last: 700,
            firstReturned:
              i === qty - 1 ? b.firstReturned || 'all_sold' : 'all_sold',
            lastReturned: i === qty - 1 ? b.lastReturned : undefined,
          });
        }
      } else {
        nextBundles.push({ ...b });
      }
    }

    let returnedFullCount = r.returnedFullCount;
    let returnedChhits: ChhitReturn[] = Array.isArray(r.returnedChhits)
      ? r.returnedChhits
      : [];

    if (typeof returnedFullCount !== 'number') {
      let legacyFullRet = 0;
      const legacyChhits: ChhitReturn[] = [];
      for (const b of nextBundles) {
        if (b.firstReturned === 'all_returned') {
          if (b.mode === 'full') legacyFullRet += 1;
          else if (b.first && b.last) {
            legacyChhits.push({ first: b.first, last: b.last });
          }
        } else if (b.firstReturned && b.firstReturned !== 'all_sold') {
          const fr = parseInt(String(b.firstReturned), 10);
          const lr = parseInt(String(b.lastReturned || b.last), 10);
          if (!Number.isNaN(fr) && !Number.isNaN(lr)) {
            legacyChhits.push({ first: fr, last: lr });
          }
        }
      }
      returnedFullCount = legacyFullRet;
      if (!Array.isArray(r.returnedChhits)) {
        returnedChhits = legacyChhits;
      }
    }

    return {
      ...r,
      bundles: nextBundles,
      returnedFullCount,
      returnedChhits,
    };
  });
}

export function loadSavedBuses(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(BUSES_KEY) || 'null');
    if (Array.isArray(raw) && raw.length > 0) return raw;
  } catch {
    // ignore storage errors
  }
  return [...DEFAULT_BUSES];
}

export function persistSavedBuses(buses: string[]): void {
  try {
    localStorage.setItem(BUSES_KEY, JSON.stringify(buses));
  } catch {
    // ignore storage errors
  }
}

export function loadWaybillState(): WaybillState {
  let trip = cloneDefaults(DEFAULT_TRIP);
  let rates = cloneDefaults(DEFAULT_RATES);
  let expenses = cloneDefaults(DEFAULT_EXPENSES);

  try {
    const v1 = JSON.parse(localStorage.getItem(V1_KEY) || '{}') as {
      trip?: Partial<Trip>;
    };
    if (v1?.trip) {
      trip = {
        ...trip,
        ...v1.trip,
        date: formatWaybillDate(v1.trip.dateISO || trip.dateISO),
      };
    }
  } catch {
    // ignore storage errors
  }

  try {
    const v2 = JSON.parse(localStorage.getItem(V2_KEY) || '{}') as {
      rates?: Rate[];
      expenses?: Partial<ExpensesInput>;
    };
    if (Array.isArray(v2?.rates) && v2.rates.length > 0) {
      rates = normalizeRates(v2.rates);
    }
    if (v2?.expenses) {
      expenses = {
        ...expenses,
        ...v2.expenses,
        tripNo:
          v2.expenses.tripNo !== undefined
            ? String(v2.expenses.tripNo)
            : expenses.tripNo,
      };
    }
  } catch {
    // ignore storage errors
  }

  return { trip, rates, expenses };
}

export function persistTrip(trip: Trip): void {
  try {
    const cur = JSON.parse(localStorage.getItem(V1_KEY) || '{}') as Record<
      string,
      unknown
    >;
    cur.trip = trip;
    localStorage.setItem(V1_KEY, JSON.stringify(cur));
  } catch {
    // ignore storage errors
  }
}

export function persistV2(rates: Rate[], expenses: ExpensesInput): void {
  try {
    const closing = computeClosingSummary(rates);
    const computedExpenses = computeExpenses(closing.grandTotal, expenses);
    const cur = JSON.parse(localStorage.getItem(V2_KEY) || '{}') as Record<
      string,
      unknown
    >;
    cur.rates = rates;
    cur.closing = closing;
    cur.expenses = computedExpenses;
    localStorage.setItem(V2_KEY, JSON.stringify(cur));
  } catch {
    // ignore storage errors
  }
}
