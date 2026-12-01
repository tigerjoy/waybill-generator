# Component Breakdown — Waybill Generator (React 19 + TypeScript)

_Rebuilt from the current Stitch prototypes in `docs/stitch_way_bill_generator/`.
This replaces the old Lit analysis. Treat it as a requirements inventory, not source code._

---

## 1. Current source files

| File | Step | Title | Lines |
| --- | --- | --- | --- |
| `step_1_bus_trip_details/code.html` | 1/5 | Bus & Trip Details | 418 |
| `step_2_morning_opening/code.html` | 2/5 | Morning Opening — Var 2: Accordion | 860 |
| `step_3_evening_closing/code.html` | 3/5 | Daily Way Bill — Evening Closing | 843 |
| `step_4_daily_expenses_staff_pay/code.html` | 4/5 | Daily Expenses & Staff Pay | 409 |
| `step_5_final_way_bill/code.html` | 5/5 | Final Way Bill | 519 |

### What changed since the previous version

- **Design language replaced.** No more "soft neo-brutalism" (yellow/pink/black hard shadows).
  Now a quiet Material-3-like token system: `light-surface`, `light-primary`, `success`,
  `light-outline-variant`, `rounded-md`, thin borders, `shadow-sm`.
- **Elements are labelled.** Every meaningful block carries
  `data-component-id`, `data-component-type`, `data-component-variant`, and text carries
  `data-design-text-token`. These attribute values identify the UI pieces below — use them.
- **Step 2 was redesigned.** No per-bundle Full/Chhit toggle. Full bundles are a *count*;
  Chhit bundles are a separate list with ticket ranges. Price and tickets-per-bundle are
  inline editors toggled by buttons.
- **Step 3 uses an aggregate return model.** Returns are tracked per rate
  (`returnedFullCount` + `returnedChhits[]`), not per bundle. A validation banner appears
  when returned > issued.
- **Totals:** sample sale ₹4,735, expenses ₹1,670, cash in hand ₹3,065.
- **Bilingual UI:** every visible string now comes from `src/lib/i18n/`; English and Bengali
  share one key set.

---

## 2. Design tokens / visual system

From the Tailwind config + `data-design-text-token` attributes:

| Token | Meaning |
| --- | --- |
| `light-primary` `#00236F` | Primary buttons, active stepper, links |
| `light-surface` `#FAF7F2` | Page background |
| `light-surface-container-lowest` `#FFFFFF` | Card/input backgrounds |
| `light-surface-container-low` `#F3EFE6` | Nested panels |
| `light-surface-container` `#EBE6DC` | Segmented control track, chips |
| `light-surface-container-high` `#E3DDD2` | Inactive stepper segments |
| `light-on-surface` / `light-on-surface-variant` | Primary / secondary text |
| `light-outline-variant` `#D5CFC4` | Borders |
| `success` `#15803D`, `success-container` | Money-positive values, complete steps |
| `light-secondary` `#AC3400`, `light-secondary-container` | Expenses, stage badges |
| `light-error` `#BA1A1A`, `light-error-container` | Delete actions, validation warning |

Fonts: **Plus Jakarta Sans** (headline/title), **Open Sans** (body/label),
**Source Code Pro** (mono/numbers), Material Symbols Outlined for icons. Bengali glyphs come
from a self-hosted Noto Sans Bengali subset (`@fontsource/noto-sans-bengali`) appended to each
Tailwind font stack, so Latin text keeps the original typeface.

Tokens live in `tailwind.config.js` and CSS variables in `src/app.css`. **Do not use the Tailwind
CDN script** from the prototypes — it is a browser-side CSS compiler and is expensive on old phones
and slow networks.

---

## 3. Data model

Source of truth: `src/lib/types.ts`.

```ts
type Step = 'trip' | 'opening' | 'closing' | 'expenses' | 'final';

type Trip = {
  dateISO: string;        // canonical date, e.g. "2026-11-24"
  date: string;           // canonical English display string; never localised in storage
  busNo: string;
  driverName: string;
  driverLicense: string;
  conductorName: string;
  bagMoney: string;
};

type Bundle = {
  mode: 'full' | 'chhit';
  qty: number;
  perBundle: number;
  first: number | '';
  last: number | '';
  firstReturned?: 'all_sold' | 'all_returned' | number | '';
  lastReturned?: number | '';
  _autoLast?: boolean;    // auto-fill `last` from `first`
};

type ChhitReturn = { first: number | ''; last: number | '' };

type Rate = {
  id: string;
  price: number;
  perBundle?: number;
  bundles: Bundle[];
  returnedFullCount: number;   // aggregate model
  returnedChhits: ChhitReturn[];
};

type ExpensesInput = {
  tripNo: string;
  driverPct: number; conductorPct: number;
  diesel: number; pujo: number; petty: number; syndicate: number;
  toll: number; lateFine: number; tyreWork: number; mobil: number;
  bata: number; others: number;
};

type WaybillState = { trip: Trip; rates: Rate[]; expenses: ExpensesInput };
```

`ExpensesComputed`, `RateCalcResult` and `ClosingSummary` are derived types returned by pure
functions in `calculations.ts`. Dates are stored in English and formatted per-language at render
time (`formatWaybillDate` / `formatWaybillDateShort`).

`localStorage` keys: `joymaa_waybill_v1` (trip), `joymaa_waybill_v2` (rates/closing/expenses),
`joymaa_saved_buses` (combobox options), `joymaa_language` (UI language).

---

## 4. Component inventory (React)

The prototypes suggest a much finer split than the app currently uses. The table below lists what
**exists**; section 5 describes the pieces each screen composes, which are candidates for future
extraction into smaller components.

| Component (`.tsx`) | Prototype marker | Props / behaviour |
| --- | --- | --- |
| `AppShell` | outer `max-w-md min-h-screen` div | `children` |
| `StepHeader` | sticky header | `title`, `currentStep`, `onNavigate`, `badges?`, `children?`; also hosts the EN/বাংলা toggle |
| `Stepper` | `nav.grid-cols-5` | `currentStep`, `onNavigate`; `aria-label` describes progress |
| `StatusPill` | `Step n of 5`, Opening/Closing, Auto | `variant: 'surface' \| 'secondary' \| 'success'`, `icon?`, `children` |
| `DateRow` | `card-interactive-2` | `dateDisplay`, `editable?`, `dateISO?`, `onDateChange?`, `trailing?`; uses `showPicker()` |
| `StageTabs` | `tabs-with-icon` | `active: 'opening' \| 'closing'`, `onSelect` |
| `Icon` | `.material-symbols-outlined` | `name`, `className` |
| `BusCombobox` | bus number field + listbox | `value`, `savedBuses`, `onChange`, `onSaveBus`; filtering, outside-click close, save option |
| `TripDetailsStep` | step 1 | `trip`, `dateDisplay`, `savedBuses`, `onChangeTrip`, `onSaveBus`, `onNavigate` |
| `OpeningStep` | step 2 | `dateDisplay`, `rates`, `onChangeRates`, `onNavigate` |
| `ClosingStep` | step 3 | `dateDisplay`, `rates`, `onChangeRates`, `onNavigate` |
| `ExpensesStep` | step 4 | `totalSale`, `expenses`, `onChangeExpenses`, `onNavigate` |
| `FinalWaybillStep` | step 5 | `trip`, `rates`, `expenses`, `onNavigate` |

Props flow parent → child; communication back up uses callback props (`onNavigate`, `onChange…`).
No component owns a copy of `rates` or `expenses` — state stays in `App.tsx`.

---

## 5. What each step screen composes

### Step 1 — `TripDetailsStep.tsx`

- `StepHeader` with title "Bus & Trip Details".
- Trip Info card: `DateRow` (editable date picker) + `BusCombobox`.
- Staff on Duty card: driver name, licence, conductor, bag money with ₹ prefix and the
  "for reference only" hint.
- Footer: "Next: Issue Tickets".

### Step 2 — `OpeningStep.tsx`

- `StepHeader` with date row and `StageTabs`; a pill showing rate count and tickets issued.
- "Add New Ticket Rate" button.
- Per rate: collapsed row with price, `+N Chhit` pill, composed subtitle
  (`formatRateSubtitle`) and an inline full-bundle stepper.
- Expanded rate card: title, edit-price pencil, issued pill, delete, collapse; tickets-per-bundle
  editor; Chhit bundle list with first/last ticket numbers and `suggestNextHundred` auto-fill;
  "Add Chhit Bundle" button.
- Footer: total tickets issued, Back, "Save Opening".

### Step 3 — `ClosingStep.tsx`

- `StepHeader` with date row, "Opening Saved" pill and `StageTabs`.
- Info banner; Daily Collection Summary with Grand Total Collection.
- Per rate: collapsed row with sold count and amount; expanded card with Issued/Returned/Sold
  stats strip, full-bundles-returned stepper (disabled at 0 and at issued count), returned-Chhit
  list, validation banner when raw returned > issued, and rate-total footer.
- Footer: grand total, Back, "Submit Closing".

### Step 4 — `ExpensesStep.tsx`

- `StepHeader` with the Total Ticket Sale banner.
- Trip No. (Cycles) card: `−0.5 / input / +0.5`, step 0.5, min 0.
- Staff Pay card: driver and conductor percentage inputs with auto-calculated amounts.
- Fuel & Road Expenses card: eight numeric fields — Diesel, Pujo, Petty (Starter), Syndicate
  Fund, Toll Tax, Late Fine, Tyre Work, Mobil.
- Footer: Total Expenses, Cash in Hand (Malik), Back, "Generate Way Bill".

### Step 5 — `FinalWaybillStep.tsx`

- Read-only waybill: brand/record heading, date (short, localised), bus, driver, conductor,
  trips, bag money.
- Ticket Sales 4-column grid (Rate / Iss / Ret / Amount) + TOTAL SALE.
- Expenses list + TOTAL EXPENSES.
- Settlement: Total Sale − Total Expenses = Cash in Hand (Malik).
- Action bar: Edit, Share (Web Share API with clipboard fallback and "Copied!" feedback), Done.

---

## 6. Pure logic (no components)

| Module | Contents |
| --- | --- |
| `src/lib/types.ts` | `Step`, `Trip`, `Bundle`, `Rate`, `ExpensesInput`, `ExpensesComputed`, `WaybillState` … |
| `src/lib/calculations.ts` | `bundleIssued`, `chhitItemCount`, `getFullBundles`, `getChhitBundles`, `getPerBundle`, `rateIssued`, `rateCalc`, `suggestNextHundred`, `computeClosingSummary`, `computeExpenses` |
| `src/lib/format.ts` | `fmtINR`, `parseNum`, `parseIntDigits`, `formatWaybillDate`, `formatWaybillDateShort` |
| `src/lib/storage.ts` | defaults, `loadWaybillState`, `persistTrip`, `persistV2`, saved-bus helpers |
| `src/lib/i18n/` | catalogues, detection, typed hook, `formatRateSubtitle` |

`rateCalc` returns `{ issued, fullIssuedCount, perBundle, retFull, rawReturned, returned, sold,
exceeded, amount }`. `returned` is capped at `issued`; `exceeded` drives the warning.

---

## 7. Current file layout

```
src/
  main.tsx                       React root, i18n init, app.css
  App.tsx                        step routing, root state, persistence effects
  app.css                        Tailwind entry + CSS variables + Bengali font import
  lib/
    types.ts
    calculations.ts
    format.ts
    storage.ts
    i18n/
      index.ts, languages.ts, en.ts, bn.ts, useLanguage.ts, labels.ts, i18next.d.ts
    components/
      shell/   AppShell.tsx, StepHeader.tsx, Stepper.tsx, StageTabs.tsx, DateRow.tsx, StatusPill.tsx
      ui/      Icon.tsx, StatusPill.tsx
      steps/
        trip/     TripDetailsStep.tsx, BusCombobox.tsx
        opening/  OpeningStep.tsx
        closing/  ClosingStep.tsx
        expenses/ ExpensesStep.tsx
        final/    FinalWaybillStep.tsx
```

---

## 8. Implementation status

Completed:

1. Hash routing in `App.tsx` (seed from hash, write back, `hashchange` listener).
2. Shell components listed in section 4.
3. `types.ts`, `format.ts`, `calculations.ts`, `storage.ts`.
4. All five step screens, wired to shared state.
5. `localStorage` persistence for trip, rates/expenses, saved buses and language.
6. English/Bengali translations with typed keys, language switcher, localised dates, Bengali font.

Still to do:

1. Vite `base` + GitHub Actions deploy for a project-pages subpath.
2. Optional service worker for offline app shell caching.
3. Accessibility pass (keyboard behaviour for combobox and switcher).
4. Decide on Bengali numerals for currency/counts (currently Latin by design).

---

## 9. Things to verify as you go

- Sample data still sums correctly: Sale ₹4,735 − expenses ₹1,670 = cash ₹3,065.
- Step 3 caps returned tickets at issued and shows the warning when exceeded.
- Step 5 renders from the current model; no legacy branch is needed.
- No component owns its own copy of `rates` or `expenses` — state stays in `App.tsx`.
- Every number on screen comes from a pure function, not a stored derived value.
- Translating a screen means adding keys to **both** catalogues, never hard-coding text in JSX.
