export const STEP_KEYS = [
  'trip',
  'opening',
  'closing',
  'expenses',
  'final',
] as const;

export type Step = (typeof STEP_KEYS)[number];

export const TOP_ROUTES = ['home', 'past', 'settings'] as const;
export type TopRoute = (typeof TOP_ROUTES)[number];
export type AppRoute = TopRoute | Step;

export type WaybillStatus = 'incomplete' | 'completed';

export type WaybillRecord = {
  id: string;
  status: WaybillStatus;
  currentStep: Step;
  updatedAt: number;
  completedAt?: number;
  trip: Trip;
  rates: Rate[];
  expenses: ExpensesInput;
};

export type Trip = {
  dateISO: string;
  date: string;
  busNo: string;
  driverName: string;
  driverLicense: string;
  conductorName: string;
  bagMoney: string;
};

export type BundleMode = 'full' | 'chhit';

export type Bundle = {
  mode: BundleMode;
  qty: number;
  perBundle: number;
  first: number | '';
  last: number | '';
  firstReturned?: 'all_sold' | 'all_returned' | number | '';
  lastReturned?: number | '';
  _autoLast?: boolean;
};

export type ChhitReturn = {
  first: number | '';
  last: number | '';
};

export type TicketInputMode = 'bundles' | 'direct';

export type Rate = {
  id: string;
  price: number | '';
  perBundle?: number;
  bundles: Bundle[];
  returnedFullCount: number;
  returnedChhits: ChhitReturn[];
  issuedInputMode?: TicketInputMode;
  directIssued?: number | '';
  returnedInputMode?: TicketInputMode;
  directReturned?: number | '';
};

/** A driver name and licence are saved and recalled as one unit. */
export type SavedDriver = {
  name: string;
  license: string;
};

/** Last-used staff pay percentages, remembered across waybills. */
export type SavedShares = {
  driverPct: number;
  conductorPct: number;
};

export type RateCalcResult = {
  issued: number;
  fullIssuedCount: number;
  perBundle: number;
  retFull: number;
  rawReturned: number;
  returned: number;
  sold: number;
  exceeded: boolean;
  amount: number;
};

export type ExpenseRoadKey =
  | 'diesel'
  | 'pujo'
  | 'petty'
  | 'syndicate'
  | 'toll'
  | 'lateFine'
  | 'tyreWork'
  | 'mobil'
  | 'bata'
  | 'others';

export type ExpensesInput = {
  tripNo: string;
  driverPct: number;
  conductorPct: number;
  diesel: number;
  pujo: number;
  petty: number;
  syndicate: number;
  toll: number;
  lateFine: number;
  tyreWork: number;
  mobil: number;
  bata: number;
  others: number;
};

export type ExpensesComputed = ExpensesInput & {
  driverPay: number;
  conductorPay: number;
  totalExpenses: number;
  cashInHand: number;
};

export type ClosingSummary = {
  totalSold: number;
  grandTotal: number;
};

export type WaybillState = {
  trip: Trip;
  rates: Rate[];
  expenses: ExpensesInput;
};
