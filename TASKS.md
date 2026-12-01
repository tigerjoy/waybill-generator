> **Historical document.** This was the two-developer build plan for the screen phase.
> The work it describes is complete in the current **React 19 + TypeScript + Vite** app.
> Paths and APIs below have been updated from Svelte to React, but for the current state of
> the project read `README.md`, `docs/component-breakdown.md` and `docs/PROGRESS.md` instead.

---

# TASKS — Two-Developer, Conflict-Free Work Plan

**Scope:** build the five screens only. The data model is provisional; use the new aggregate
model (`returnedFullCount` + `returnedChhits[]`). **No legacy migration, no dual-format support,
no state wiring, no calculations, no persistence yet.**

Requirements reference: `docs/component-breakdown.md`. Teaching contract: `AGENTS.md`.

---

## 1. The one rule that prevents merge conflicts

> **One file has exactly one owner. Never edit a file you don't own.**

If you need a change in someone else's file, **say so in your PR description** and let that
file's owner make the change in their own task. Do not "just fix it quickly" — that is exactly
how conflicts happen.

Additional rules:

- One task = one branch = one PR. Branch names: `task/A1-tokens`, `task/B2-step4`, etc.
- Rebase onto `main` before opening a PR. Never force-push `main`.
- Run `npm run check` before PR; paste the result in the PR description.
- Never reformat, reorder imports in, or "tidy" a file you don't own.
- **No barrel files** (`index.ts`). Import components by direct path. Barrels are conflict magnets.
- If you need a preview, temporarily point `App.tsx` at your screen locally, but
  `git checkout -- src/App.tsx` before you stage anything. Only Dev A commits `App.tsx`.

### Frozen files (nobody edits during the screen phase)

`package.json`, `vite.config.ts`, `tsconfig*.json`, `AGENTS.md`, `docs/*`, `src/main.tsx`.
If a change here is genuinely needed, open a note in your PR and Dev A handles it.

---

## 2. Ownership map

| Area | Owner | Files (all created/edited only by this owner) |
| --- | --- | --- |
| Design tokens + global CSS | **Dev A** | `src/app.css`, `src/lib/styles/tokens.css` |
| Provisional types | **Dev A** | `src/lib/types.ts` |
| Shared UI primitives | **Dev A** | `src/lib/components/ui/*.tsx` |
| Shell primitives | **Dev A** | `src/lib/components/shell/*.tsx` |
| Step 1 screen | **Dev A** | `src/lib/components/steps/trip/*.tsx` |
| Step 2 screen | **Dev A** | `src/lib/components/steps/opening/*.tsx` |
| Integration | **Dev A** | `src/App.tsx` |
| Step 3 screen | **Dev B** | `src/lib/components/steps/closing/*.tsx` |
| Step 4 screen | **Dev B** | `src/lib/components/steps/expenses/*.tsx` |
| Step 5 screen | **Dev B** | `src/lib/components/steps/final/*.tsx` |

The two developers' file sets do not overlap. `App.tsx` is touched by exactly one person,
and only in the final integration task.

---

## 3. Frozen contract (so nobody has to wait for anyone)

### CSS token names — Dev A defines these in `tokens.css`; Dev B may use them immediately

```
--wb-primary, --wb-on-primary
--wb-surface, --wb-surface-container-lowest, --wb-surface-container-low
--wb-surface-container, --wb-surface-container-high
--wb-on-surface, --wb-on-surface-variant, --wb-outline-variant
--wb-success, --wb-success-container, --wb-on-success-container
--wb-secondary, --wb-secondary-container
--wb-error, --wb-error-container
--wb-font-headline, --wb-font-body, --wb-font-mono
```

Rule for all screens: **no hard-coded hex colours**. Use `var(--wb-*)`.

### Provisional type names — Dev A owns the file; screens may define local sample data

`Step`, `Trip`, `Bundle`, `BundleMode`, `ChhitReturn`, `Rate`, `Expenses`, `WaybillState`.
If a screen needs a field that isn't there, use a local type in your own file and describe the
needed change in your PR. Do not edit `types.ts`.

### Screen component contract — every step screen accepts no props during this phase

Each step screen renders from its own local sample data and has **no callbacks, no stores,
no `useState` for domain data** yet. That keeps screens independent. Wiring happens in A7.

---

## 4. Task list

### Dev A tasks

#### A1 — Design tokens and global CSS
- **Files:** `src/app.css`, `src/lib/styles/tokens.css` (new)
- Define every `--wb-*` variable above from `docs/component-breakdown.md` §2.
- Set the body font, background, and a `.wb-mono` / `.wb-heading` utility.
- **Done when:** a scratch element using `var(--wb-primary)` renders the right blue; no Tailwind CDN link anywhere; `npm run check` clean.

#### A2 — Provisional types
- **Files:** `src/lib/types.ts` (new)
- Write the types listed in §3 using the new model only. Include `returnedFullCount` and
  `returnedChhits` on `Rate`. Do **not** add legacy fields or migration helpers.
- **Done when:** file compiles; no `any`; PR lists the final field names so Dev B can align.

#### A3 — Shared UI primitives
- **Files:** one `.tsx` per component in `src/lib/components/ui/`: `Card`, `Button`,
  `TextField`, `NumberStepper`, `SummaryRow`, `TotalRow`, `Banner`, `Icon`.
- Props: use the names in `docs/component-breakdown.md` §4. Callback props, not events from a dispatcher.
- **Done when:** each renders a tiny sample in isolation; `npm run check` clean.

#### A4 — Shell primitives
- **Files:** one `.tsx` per component in `src/lib/components/shell/`: `AppShell`,
  `StepHeader`, `Stepper`, `StatusPill`, `DateRow`, `StageTabs`, `StepFooter`.
- **Done when:** all render with static sample props; no routing or state.

#### A5 — Step 1 screen: Bus & Trip Details
- **Files:** `src/lib/components/steps/trip/TripDetailsStep.tsx`, `BusCombobox.tsx`
- Render: stepper header, Trip Info card (date row, bus combobox), Staff on Duty card
  (driver, license, conductor, bag money with ₹ prefix and hint), Next footer.
- Static listbox sample for saved buses; **no localStorage, no filtering logic yet**.
- **Done when:** visually matches `step_1_bus_trip_details/code.html`; `npm run check` clean.

#### A6 — Step 2 screen: Morning Opening
- **Files:** `src/lib/components/steps/opening/*.tsx` only
  (`OpeningStep`, `RateList`, `RateRow`, `RateCard`, `PriceEditor`, `FullBundlesSection`,
  `ChhitBundle`, plus add-button components if useful).
- Render: Add New Ticket Rate button, collapsed rows with inline full-bundle stepper and
  `+N Chhit` pill, expanded ₹10 card with edit-price, full-bundle count + tickets/bundle
  editor, Chhit bundles with first/last numbers, Add Chhit Bundle, totals footer.
- Static sample data; interactions can toggle local UI only. **No persistence.**
- **Done when:** matches `step_2_morning_opening/code.html`; `npm run check` clean.

#### A7 — Integration (do this LAST, after B1–B3 are merged)
- **Files:** `src/App.tsx` only (plus hash routing here)
- Import all five step screens, render the current one from `step`, wire `StepNavigation`,
  add hash routing (seed from `location.hash`, sync with `useEffect`, then `hashchange`).
- **Done when:** clicking Back/Next walks all five screens; reload preserves the step;
  `npm run check` clean.

### Dev B tasks (pick up in any order)

#### B1 — Step 3 screen: Evening Closing
- **Files:** `src/lib/components/steps/closing/*.tsx` only
  (`ClosingStep`, `CollectionSummary`, `ClosingRateCard`, `StatsStrip`,
  `FullReturnedStepper`, `ReturnedChhit`, `ValidationBanner`, `ClosingRateFooter`).
- Render: info banner, Daily Collection Summary with Grand Total Collection
  (₹5,235 sample), collapsed rate rows, expanded ₹10 card with stats strip, full bundles
  returned stepper, returned-chhit list, validation warning (show it in its warning state
  with sample numbers), rate total footer, submit footer.
- Use the **aggregate model only**. **No legacy branch, no calculations, no persistence.**
- **Done when:** matches `step_3_evening_closing/code.html`; `npm run check` clean.

#### B2 — Step 4 screen: Daily Expenses & Staff Pay
- **Files:** `src/lib/components/steps/expenses/*.tsx` only
  (`ExpensesStep`, `TripNumberField`, `StaffPayRow`, `ExpenseField`, `ExpenseFooter`).
- Render: Total Ticket Sale banner (₹4,735), trip number ±0.5, driver 13% → ₹616,
  conductor 10% → ₹474, eight expense fields, footer total ₹1,670 and cash ₹3,065.
- Numbers are static sample values. **No recalculation yet.**
- **Done when:** matches `step_4_daily_expenses_staff_pay/code.html`; `npm run check` clean.

#### B3 — Step 5 screen: Final Way Bill
- **Files:** `src/lib/components/steps/final/*.tsx` only
  (`FinalWaybillStep`, `WaybillInfoCard`, `TicketSalesTable`, `ExpensesTable`,
  `SettlementCard`, `ShareButton`).
- Render: paper-style info card, Ticket Sales 4-column table (Rate/Iss/Ret/Amount) with
  438 sold and ₹4,735 total, expenses list with ₹1,670 total, settlement ₹3,065,
  Edit/Share/Done action bar.
- Share button may show a static "Copied!" on click; **no real Web Share API yet**.
- **Done when:** matches `step_5_final_waybill/code.html`; `npm run check` clean.

---

## 5. Definition of done (every task)

- Only files in your ownership column were changed.
- Screen uses `var(--wb-*)` tokens; no hard-coded colours, no Tailwind CDN.
- Screen is self-contained: no imports from the other developer's folders.
- No domain state, calculations, localStorage, or legacy handling.
- `npm run check` reports 0 errors.
- PR description says what you rendered and any request for a file you don't own.

## 6. Backlog — after all screens are merged

These come later, each as its own single-owner task:

1. `src/lib/format.ts` — `fmtINR`, `parseNum`, `formatWaybillDate` (Dev A)
2. `src/lib/calculations.ts` — `rateCalc`, totals, `suggestNextHundred` (Dev A)
3. Replace static sample data with state passed from `App.tsx` (Dev A, with input from Dev B)
4. Validation behaviour for returned > issued (Dev B, after state wiring)
5. Real Share button (Dev B)
6. Compiled CSS polish, minimal fonts, service worker (Dev A)
7. GitHub Actions + Vite `base: '/<repo>/'` (Dev A only)

---

## 7. Quick conflict checklist before you commit

- Did I edit `App.tsx` and I am not Dev A on task A7? → revert it.
- Did I edit another developer's step folder? → revert it.
- Did I edit `app.css`, `types.ts`, or a shared component and I am not Dev A? → revert it.
- Am I committing a barrel file or a reformat of someone else's code? → don't.
- Did I run `npm run check`? → if not, do it now.
