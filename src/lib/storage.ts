import { formatWaybillDate, todayISO } from './format.ts';
import type {
  Bundle,
  ChhitReturn,
  ExpensesInput,
  Rate,
  SavedDriver,
  SavedShares,
  Trip,
} from './types.ts';

/*
 * CAUTION — storage version bumps
 * --------------------------------
 * v3 (2026-12-01): clean slate. No sample buses, people, rates or expenses.
 * On every load we DELETE these legacy keys so demo data can never reappear:
 *   - joymaa_waybill_v1     (old trip)
 *   - joymaa_waybill_v2     (old rates/closing/expenses)
 *   - joymaa_saved_buses    (old sample bus list)
 * We DELIBERATELY KEEP joymaa_language and joymaa_ui_mode: they are real user
 * preferences, not data.
 *
 * Any future bump of STORAGE_VERSION must update this comment with the new
 * version, the exact keys removed, and the exact keys preserved.
 */
const STORAGE_VERSION = 3;
const STATE_KEY = `joymaa_waybill_v${STORAGE_VERSION}`;
const LEGACY_KEYS = [
  'joymaa_waybill_v1',
  'joymaa_waybill_v2',
  'joymaa_saved_buses',
] as const;

export type PersistedWaybill = {
  trip: Trip;
  rates: Rate[];
  expenses: ExpensesInput;
  savedBuses: string[];
  savedDrivers: SavedDriver[];
  savedConductors: string[];
  savedRates: number[];
  shares: SavedShares;
};

export function createRatesFromSaved(savedRates: number[]): Rate[] {
  const uniqueSorted = [...new Set(savedRates)]
    .filter((p) => Number.isFinite(p) && p > 0)
    .sort((a, b) => a - b);
  const stamp = Date.now();
  return uniqueSorted.map((price, idx) => ({
    id: `r${stamp}-${idx}`,
    price,
    bundles: [],
    returnedFullCount: 0,
    returnedChhits: [],
  }));
}

/** Everything on a brand-new device. The only seeded values are today's date
 * and the editable bag-money starting value of 500. */
export function createEmptyWaybill(): PersistedWaybill {
  const iso = todayISO();
  return {
    trip: {
      dateISO: iso,
      date: formatWaybillDate(iso),
      busNo: '',
      driverName: '',
      driverLicense: '',
      conductorName: '',
      bagMoney: '500',
    },
    rates: [],
    expenses: {
      tripNo: '',
      driverPct: 0,
      conductorPct: 0,
      diesel: 0,
      pujo: 0,
      petty: 0,
      syndicate: 0,
      toll: 0,
      lateFine: 0,
      tyreWork: 0,
      mobil: 0,
      bata: 0,
      others: 0,
    },
    savedBuses: [],
    savedDrivers: [],
    savedConductors: [],
    savedRates: [],
    shares: { driverPct: 0, conductorPct: 0 },
  };
}

function purgeLegacyKeys(): void {
  try {
    for (const key of LEGACY_KEYS) localStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
}

function normalizeRates(rawRates: Rate[]): Rate[] {
  return rawRates.map((r) => {
    const nextBundles: Bundle[] = [];
    for (const b of r.bundles || []) {
      const qty = parseInt(String(b.qty ?? 1), 10) || 1;
      if (b.mode === 'full' && qty > 1) {
        // Expand old multi-quantity full bundles without inventing ticket ranges.
        for (let i = 0; i < qty; i++) {
          nextBundles.push({
            mode: 'full',
            qty: 1,
            perBundle: parseInt(String(b.perBundle ?? 100), 10) || 100,
            first: '',
            last: '',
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
      issuedInputMode:
        r.issuedInputMode === 'direct' || r.issuedInputMode === 'bundles'
          ? r.issuedInputMode
          : undefined,
      directIssued:
        typeof r.directIssued === 'number' || r.directIssued === ''
          ? r.directIssued
          : undefined,
      returnedInputMode:
        r.returnedInputMode === 'direct' || r.returnedInputMode === 'bundles'
          ? r.returnedInputMode
          : undefined,
      directReturned:
        typeof r.directReturned === 'number' || r.directReturned === ''
          ? r.directReturned
          : undefined,
    };
  });
}

function stringList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is string => typeof item === 'string')
    .filter((item) => item.trim().length > 0);
}

/** Read the v3 state (or an empty waybill), then forget the demo-era keys. */
export function loadWaybill(): PersistedWaybill {
  const empty = createEmptyWaybill();
  purgeLegacyKeys();

  try {
    const raw = JSON.parse(
      localStorage.getItem(STATE_KEY) || 'null',
    ) as Partial<PersistedWaybill> | null;
    if (!raw) return empty;

    const dateISO = raw.trip?.dateISO || empty.trip.dateISO;
    const trip: Trip = {
      ...empty.trip,
      ...raw.trip,
      dateISO,
      date: formatWaybillDate(dateISO),
    };

    const expenses: ExpensesInput = {
      ...empty.expenses,
      ...raw.expenses,
      tripNo:
        raw.expenses?.tripNo !== undefined
          ? String(raw.expenses.tripNo)
          : empty.expenses.tripNo,
    };

    const shares: SavedShares = {
      driverPct:
        typeof raw.shares?.driverPct === 'number'
          ? raw.shares.driverPct
          : empty.shares.driverPct,
      conductorPct:
        typeof raw.shares?.conductorPct === 'number'
          ? raw.shares.conductorPct
          : empty.shares.conductorPct,
    };

    // Remembered staff shares are prefilled into this waybill.
    expenses.driverPct = shares.driverPct;
    expenses.conductorPct = shares.conductorPct;

    const savedDrivers: SavedDriver[] = Array.isArray(raw.savedDrivers)
      ? raw.savedDrivers.filter(
          (d): d is SavedDriver =>
            Boolean(d) && typeof d.name === 'string' && typeof d.license === 'string',
        )
      : [];

    const savedRates = Array.isArray(raw.savedRates)
      ? raw.savedRates.filter(
          (p): p is number => typeof p === 'number' && Number.isFinite(p),
        )
      : [];

    const loadedRates = Array.isArray(raw.rates) ? normalizeRates(raw.rates) : [];

    return {
      trip,
      rates:
        loadedRates.length > 0
          ? loadedRates
          : createRatesFromSaved(savedRates),
      expenses,
      savedBuses: stringList(raw.savedBuses),
      savedDrivers,
      savedConductors: stringList(raw.savedConductors),
      savedRates,
      shares,
    };
  } catch {
    return empty;
  }
}

/** Mirror the whole waybill, including remembered lists and shares. */
export function persistWaybill(state: PersistedWaybill): void {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}
