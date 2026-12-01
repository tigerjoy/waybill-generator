# Learning Progress — Waybill Generator (React 19 + TypeScript)

_Last updated: 2026-12-01. This is a learning log, not source code. The teaching contract lives in `AGENTS.md`._

## Where we are

The Vite + React + TypeScript SPA is a **working five-step waybill app**:

- `trip → opening → closing → expenses → final`, with hash routing (`#/opening`) and browser
  back/forward support.
- Root state (`trip`, `rates`, `expenses`, `savedBuses`) lives in `App.tsx`; pure maths lives in
  `src/lib/calculations.ts` and `src/lib/format.ts`.
- State is mirrored to `localStorage` by effects in `App.tsx` / `storage.ts`.
- The UI translates between **English and Bengali** using `i18next` + `react-i18next`.
- `npm run check` and `npm run build` both pass.

## Concepts learned so far

1. **`useState<T>`** — the type parameter describes the state value. Calling the setter with a new
   value schedules a re-render; React only updates DOM nodes whose values changed.
2. **`useEffect`** — synchronises React state with the outside world (hash, `localStorage`,
   `document.title`, `<html lang>`). The dependency array decides when it re-runs; omitting a
   dependency is a common source of stale values.
3. **Hash routing without a router library** — seed state from `window.location.hash`, write it
   back in an effect, and listen for `hashchange` for browser back/forward.
4. **`as const` + indexed access types** — `STEP_KEYS` with `as const`, then
   `type Step = (typeof STEP_KEYS)[number]`, keeps the five literal values instead of widening to
   `string`.
5. **`reduce<T>`** — the generic types the accumulator, and therefore the result. A starting
   value of `{}` alone infers `{}`, which cannot be indexed by a `Step` key.
6. **Props and callback props** — props flow parent → child (`onNavigate`, `onChangeRates`); the
   child calls a function the parent defined. The child stays ignorant of the wider workflow.
7. **Derived values instead of stored ones** — totals are computed from `rates` on every render
   rather than saved into state, so they can never go stale.
8. **Compiler as teacher** — `npm run check` after every change. `strict`, `noUnusedLocals` and
   `noUnusedParameters` catch mistakes early.
9. **Typed translation keys** — `en.ts` is `as const`; `bn.ts` uses a mapped type so a missing or
   extra Bengali key fails the type check. The type flows from English to Bengali, not the reverse.
10. **Store canonical data, translate at the edge** — dates are always persisted in English and
    formatted with `Intl.DateTimeFormat` for the active language when rendered. Numbers/currency
    stay in Latin digits so ticket ranges remain unambiguous.

## Files now in place

| File | Role |
| --- | --- |
| `src/App.tsx` | Owns `step`, `trip`, `rates`, `expenses`, `savedBuses`; hash routing; persistence effects |
| `src/main.tsx` | React root; imports `app.css` and the i18n initialiser |
| `src/lib/types.ts` | `Step`, `Trip`, `Rate`, `Bundle`, `ExpensesInput`, `WaybillState` … |
| `src/lib/calculations.ts` | Pure rate and expense functions |
| `src/lib/format.ts` | INR, parsing, EN/BN date formatting |
| `src/lib/storage.ts` | Defaults and `localStorage` load/persist helpers |
| `src/lib/i18n/` | Catalogues, language detection, typed hook, composed labels |
| `src/lib/components/shell/` | `AppShell`, `StepHeader`, `Stepper`, `StageTabs`, `DateRow`, `StatusPill` |
| `src/lib/components/steps/` | The five step screens |
| `AGENTS.md` | Standing teaching instructions — I guide, you write all code |
| `docs/component-breakdown.md` | Requirements/component inventory from the Stitch prototypes |
| `TASKS.md` | Historical two-developer build plan (now complete) |

## Current behaviour to verify by hand

- `npm run dev`, then walk all five steps with Back/Next; reload on any step and confirm the hash
  restores it.
- Toggle EN/বাংলা in the header: labels change, `<html lang>` and the tab title change, and the
  choice survives a reload.
- Change the date on step 1, switch language, and confirm the displayed date changes while the
  stored value stays in English.
- Check the final way bill after switching language — labels, share text and the short date should
  all follow the selected language.

## Open items / things to revisit

- **Immutable updates:** `setRates` must be called with a new array. Mutating `rates` in place will
  not re-render because React compares references.
- **Effect dependencies:** every value read inside an effect should be in its dependency array.
- **Teach-back still worth asking:** why does `bn.ts` get its type from `en.ts`, and why is
  `trip.date` still English after a language switch?
- **Deployment:** Vite's `base` still needs setting for GitHub Pages project sites (hash routing
  itself needs no rewrite).

## Next steps, in order

1. Set Vite `base` for the GitHub Pages repo path and add a deploy workflow.
2. Optional service worker to cache the app shell for poor connectivity.
3. Add a small test asserting EN/BN key parity at runtime as well as at compile time.
4. Decide whether currency/counts should use Bengali numerals (currently Latin by design).
5. Accessibility pass: keyboard navigation for the bus combobox and the language switcher.

## How to resume

Say **"resume"** and ask me to re-read `AGENTS.md` and `docs/PROGRESS.md`. Then I'll ask what you
tried last and give the next small hint — I won't write app code for you unless you explicitly ask
me to take over a part.

Optional git checkpoint (you run it):

```bash
git add docs README.md AGENTS.md TASKS.md && git commit -m "Docs: align project docs with React + TS stack"
```
