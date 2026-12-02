import { isEmptyRate, rateIssued } from './calculations.ts';
import { formatWaybillDate, todayISO } from './format.ts';
import type {
  Bundle,
  ChhitReturn,
  ExpensesInput,
  Rate,
  SavedDriver,
  SavedShares,
  Step,
  Trip,
  WaybillRecord,
} from './types.ts';
import { STEP_KEYS } from './types.ts';

/*
 * CAUTION — storage version bumps
 * --------------------------------
 * v3 (2026-12-01): clean slate. No sample buses, people, rates or expenses.
 * v4 (2026-12-02): multi-waybill store (`waybills`, `activeWaybillId`) plus
 *   global remembered lists and staff shares. Migrates any valid non-empty v3
 *   waybill and remembered lists on load, then removes `joymaa_waybill_v3`.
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
const STORAGE_PREFIX =
  import.meta.env.VITE_APP_ENV === 'staging' ? 'staging_' : '';
const STORAGE_VERSION = 4;
const STATE_KEY = `${STORAGE_PREFIX}joymaa_waybill_v${STORAGE_VERSION}`;
const V3_KEY = `${STORAGE_PREFIX}joymaa_waybill_v3`;
const LEGACY_KEYS = [
  'joymaa_waybill_v1',
  'joymaa_waybill_v2',
  'joymaa_saved_buses',
] as const;

export type PersistedStore = {
  waybills: WaybillRecord[];
  activeWaybillId: string | null;
  savedBuses: string[];
  savedDrivers: SavedDriver[];
  savedConductors: string[];
  savedRates: number[];
  shares: SavedShares;
};

type LegacyV3Payload = {
  trip?: Partial<Trip>;
  rates?: Rate[];
  expenses?: Partial<ExpensesInput>;
  savedBuses?: unknown;
  savedDrivers?: unknown;
  savedConductors?: unknown;
  savedRates?: unknown;
  shares?: Partial<SavedShares>;
};

export function createEmptyTrip(): Trip {
  const iso = todayISO();
  return {
    dateISO: iso,
    date: formatWaybillDate(iso),
    busNo: '',
    driverName: '',
    driverLicense: '',
    conductorName: '',
    bagMoney: '500',
  };
}

export function createEmptyExpenses(shares?: SavedShares): ExpensesInput {
  return {
    tripNo: '',
    driverPct: shares?.driverPct ?? 0,
    conductorPct: shares?.conductorPct ?? 0,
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
  };
}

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

export function createWaybillRecord(
  shares: SavedShares,
  savedRates: number[] = [],
): WaybillRecord {
  const rand = Math.random().toString(36).slice(2, 6);
  return {
    id: `wb_${Date.now()}_${rand}`,
    status: 'incomplete',
    currentStep: 'trip',
    updatedAt: Date.now(),
    trip: createEmptyTrip(),
    rates: createRatesFromSaved(savedRates),
    expenses: createEmptyExpenses(shares),
  };
}

export function createEmptyStore(): PersistedStore {
  return {
    waybills: [],
    activeWaybillId: null,
    savedBuses: [],
    savedDrivers: [],
    savedConductors: [],
    savedRates: [],
    shares: { driverPct: 0, conductorPct: 0 },
  };
}

/** True when a draft has no user-entered trip, ticket, or expense values. */
export function isWaybillBlank(w: WaybillRecord): boolean {
  const tripBlank =
    w.trip.busNo.trim() === '' &&
    w.trip.driverName.trim() === '' &&
    w.trip.driverLicense.trim() === '' &&
    w.trip.conductorName.trim() === '' &&
    (w.trip.bagMoney.trim() === '' || w.trip.bagMoney.trim() === '500');

  const ratesBlank = w.rates.every(
    (r) =>
      isEmptyRate(r) ||
      (rateIssued(r) === 0 &&
        (r.returnedFullCount || 0) === 0 &&
        (r.returnedChhits || []).length === 0 &&
        (r.directReturned === undefined || r.directReturned === '' || r.directReturned === 0)),
  );

  const e = w.expenses;
  const expensesBlank =
    e.tripNo.trim() === '' &&
    e.diesel === 0 &&
    e.pujo === 0 &&
    e.petty === 0 &&
    e.syndicate === 0 &&
    e.toll === 0 &&
    e.lateFine === 0 &&
    e.tyreWork === 0 &&
    e.mobil === 0 &&
    e.bata === 0 &&
    e.others === 0;

  return tripBlank && ratesBlank && expensesBlank && w.currentStep === 'trip';
}

function purgeLegacyKeys(): void {
  if (STORAGE_PREFIX) return;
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

function normalizeTrip(rawTrip: Partial<Trip> | undefined): Trip {
  const empty = createEmptyTrip();
  const dateISO = rawTrip?.dateISO || empty.dateISO;
  return {
    ...empty,
    ...rawTrip,
    dateISO,
    date: formatWaybillDate(dateISO),
  };
}

function normalizeExpenses(
  rawExpenses: Partial<ExpensesInput> | undefined,
  fallbackShares: SavedShares,
): ExpensesInput {
  const empty = createEmptyExpenses(fallbackShares);
  return {
    ...empty,
    ...rawExpenses,
    tripNo:
      rawExpenses?.tripNo !== undefined
        ? String(rawExpenses.tripNo)
        : empty.tripNo,
  };
}

function normalizeStep(rawStep: unknown): Step {
  return (STEP_KEYS as readonly string[]).includes(String(rawStep))
    ? (rawStep as Step)
    : 'trip';
}

function normalizeDrivers(raw: unknown): SavedDriver[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (d): d is SavedDriver =>
      Boolean(d) && typeof d.name === 'string' && typeof d.license === 'string',
  );
}

function normalizeSavedRates(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (p): p is number => typeof p === 'number' && Number.isFinite(p),
  );
}

function normalizeShares(raw: Partial<SavedShares> | undefined): SavedShares {
  return {
    driverPct: typeof raw?.driverPct === 'number' ? raw.driverPct : 0,
    conductorPct: typeof raw?.conductorPct === 'number' ? raw.conductorPct : 0,
  };
}

function migrateFromV3(): PersistedStore | null {
  try {
    const rawStr = localStorage.getItem(V3_KEY);
    if (!rawStr) return null;
    const raw = JSON.parse(rawStr) as LegacyV3Payload | null;
    localStorage.removeItem(V3_KEY);
    if (!raw) return null;

    const shares = normalizeShares(raw.shares);
    const trip = normalizeTrip(raw.trip);
    const rates = Array.isArray(raw.rates) ? normalizeRates(raw.rates) : [];
    const expenses = normalizeExpenses(raw.expenses, shares);
    expenses.driverPct = shares.driverPct;
    expenses.conductorPct = shares.conductorPct;

    const candidate: WaybillRecord = {
      id: `wb_${Date.now()}_migrated`,
      status: 'incomplete',
      currentStep: 'trip',
      updatedAt: Date.now(),
      trip,
      rates,
      expenses,
    };

    const waybills = isWaybillBlank(candidate) ? [] : [candidate];

    return {
      waybills,
      activeWaybillId: null,
      savedBuses: stringList(raw.savedBuses),
      savedDrivers: normalizeDrivers(raw.savedDrivers),
      savedConductors: stringList(raw.savedConductors),
      savedRates: normalizeSavedRates(raw.savedRates),
      shares,
    };
  } catch {
    try {
      localStorage.removeItem(V3_KEY);
    } catch {
      // ignore
    }
    return null;
  }
}

/** Load the v4 multi-waybill store, migrating v3 if present. */
export function loadStore(): PersistedStore {
  const empty = createEmptyStore();
  purgeLegacyKeys();

  try {
    const raw = JSON.parse(
      localStorage.getItem(STATE_KEY) || 'null',
    ) as Partial<PersistedStore> | null;

    if (!raw) {
      return migrateFromV3() ?? empty;
    }

    const shares = normalizeShares(raw.shares);
    const waybills: WaybillRecord[] = Array.isArray(raw.waybills)
      ? raw.waybills
          .filter((w): w is WaybillRecord => Boolean(w) && typeof w.id === 'string')
          .map((w) => ({
            id: w.id,
            status: w.status === 'completed' ? 'completed' : 'incomplete',
            currentStep: normalizeStep(w.currentStep),
            updatedAt: typeof w.updatedAt === 'number' ? w.updatedAt : Date.now(),
            completedAt:
              typeof w.completedAt === 'number' ? w.completedAt : undefined,
            trip: normalizeTrip(w.trip),
            rates: Array.isArray(w.rates) ? normalizeRates(w.rates) : [],
            expenses: normalizeExpenses(w.expenses, shares),
          }))
      : [];

    const activeWaybillId =
      typeof raw.activeWaybillId === 'string' &&
      waybills.some((w) => w.id === raw.activeWaybillId)
        ? raw.activeWaybillId
        : null;

    return {
      waybills,
      activeWaybillId,
      savedBuses: stringList(raw.savedBuses),
      savedDrivers: normalizeDrivers(raw.savedDrivers),
      savedConductors: stringList(raw.savedConductors),
      savedRates: normalizeSavedRates(raw.savedRates),
      shares,
    };
  } catch {
    return empty;
  }
}

/** Mirror the multi-waybill store and remembered lists to localStorage. */
export function persistStore(store: PersistedStore): void {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage errors
  }
}
