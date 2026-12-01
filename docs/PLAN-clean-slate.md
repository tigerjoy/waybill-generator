# Plan — Clean Slate, Empty New Rate, and Growing Suggestion Lists

**Status: IMPLEMENTED (2026-12-01) — you took over the build; `npm run check` and
`npm run build` both pass. Browser walkthrough still to be confirmed.**
Date: 2026-12-01
Teaching contract: `AGENTS.md` (I guide, you write the application code).
Stack per pulled docs: React 19 + TypeScript + Vite, hash routing, `i18next` (EN + BN).

---

## 1. Goal

On a fresh install the app is an empty waybill. The user supplies every value; the app never
ships sample people, buses, rates or expenses. Anything the user explicitly saves can be offered
back next time. A new ticket rate appears **at the top**, completely empty, and blocks all forward
movement until it has a price.

---

## 2. Locked decisions

| # | Decision | Consequence |
| --- | --- | --- |
| 1 | Bus, driver name, licence, conductor, trip number, driver/conductor %, all road expenses start blank | `loadWaybillState()` starts from empty strings/numbers, not `DEFAULT_*` objects |
| 2 | Empty price is stored as `''`, not `0` | `Rate.price` must allow empty; UI shows a placeholder, never "₹0" |
| 3 | A missing price blocks **every forward move**, including when there are **zero rates** | Modal; user must add a rate and give it a price, or fill an existing rate. Back stays allowed |
| 4 | Today's date is auto-filled on first run; clearing the picker snaps back to today | No hardcoded 24 Nov 2026 anywhere |
| 5 | New rates are prepended like a stack; closing and final always display rates **ascending by ticket price ₹** | Storage order = newest first; display order = price ascending |
| 6 | A new rate has `price: ''` and **no bundles**; chhit first/last start empty | No seeded 601–700, no seeded chhits, no focus stolen by sample data |
| 7 | After adding, focus the price input | Add handler sets editing state and focuses the field |
| 8 | Growing lists: driver name + licence as one unit, bus number, conductor name, ticket price | Saved-list keys, combobox/suggestion UI, explicit save only |
| 8b | Driver % and conductor % are single remembered values, not lists | Persist automatically; prefill from last saved waybill |
| 8c | Bag money is an **editable field prefilled with 500** | A starting value only — the one exception in trip fields |
| 9 | Lists save **only on explicit tap**, never on typing | Same rule for buses, drivers, conductors and rates |
| 10 | Bump storage to v3, delete old keys, caution comment on every bump | Delete v1, v2 and old buses key; **keep `joymaa_language`** |
| 11 | Keep convenience helpers (`getPerBundle`, `rateCalc`, `suggestNextHundred`) | Fallback of 100 and next-hundred suggestion stay |
| 11b | When a full bundle is added, its tickets/bundle starts at **100** (a number), unless the user changes it | Carve-out from "no defaults": 100 only at creation of a full bundle |
| 12 | Docs pull complete | `AGENTS.md`, `docs/component-breakdown.md`, `docs/PROGRESS.md` re-read; React 19 confirmed |

### The four intentional exceptions to "no defaults"

1. Today's date auto-filled.
2. Bag money editable, prefilled with 500.
3. Full bundles start at 100 tickets/bundle when created.
4. The existing calculation/auto-suggest fallbacks stay.

Everything else starts empty. If any of these four should go too, say so now.

### Assumptions resolved — you corrected both

- **Zero rates are blocked.** Forward movement requires at least one rate with a price.
- **Bag money is editable**, starting at 500.

---

## 3. Files likely involved (no code written yet)

| File | Change (plain language) |
| --- | --- |
| `src/lib/storage.ts` | Delete the four `DEFAULT_*` constants; empty initial state; v3 keys; purge old keys; caution comment; load saved lists and last-used shares |
| `src/lib/types.ts` | Allow an empty price; add shapes for saved lists and shares (you choose the names) |
| `src/lib/calculations.ts` | Keep the agreed fallbacks; add a pure price-ascending sort helper for downstream display; tolerate empty values |
| `src/lib/format.ts` | Replace `FALLBACK_ISO = '2026-11-24'` with today's date; keep EN/BN formatting |
| `src/App.tsx` | State for lists/shares; single forward-navigation guard; persistence effects; pass price-sorted rates to closing/final |
| `src/lib/components/steps/opening/OpeningStep.tsx` | Empty rate, prepend, focus, validation modal |
| `src/lib/components/steps/trip/TripDetailsStep.tsx` | Blank fields, today's date constant bag money, driver/conductor suggestion fields |
| `src/lib/components/steps/trip/BusCombobox.tsx` | Pattern reused for the other saved-list fields; save row only |
| `src/lib/components/steps/closing/ClosingStep.tsx` | Render rates ascending by ₹ |
| `src/lib/components/steps/final/FinalWaybillStep.tsx` | Remove sample-bus fallback; render rates ascending by ₹ |
| `src/lib/components/steps/expenses/ExpensesStep.tsx` | Blank initial values; shares prefilled from saved values |
| `src/lib/i18n/en.ts` and `bn.ts` | New placeholders, modal text and list labels in both languages (typed key parity) |

This is a map, not permission for me to write these files. You implement; I give hints.

---

## 4. Work order (small steps — one concept at a time)

1. **Review gate.** You read this file and approve the corrected rules.
2. **Storage foundation.** Empty shapes, v3 keys, purge old keys, caution comment, preserve
   language, verify a fresh load is empty. *First thing we implement.*
3. **Types and pure helpers.** You define empty-capable types; `npm run check` teaches us every
   place that assumed `number`.
4. **Opening flow.** Empty rate at top, focus, forward guard + modal.
5. **Downstream ordering.** Price-ascending sort in closing/final; remove sample fallbacks.
6. **Remembering values.** Bus / driver+licence / conductor / price lists (explicit tap only),
   last-used shares, EN + BN labels.
7. **Verification pass.** Checklist below.

Each step ends with you reporting what you wrote and a teach-back before we move on.

---

## 5. Caution-comment rule (storage version bumps)

Every time the storage version constant changes, the comment immediately above it must state:

- the new version and why it changed;
- exactly which old keys are deleted;
- which keys are deliberately preserved (`joymaa_language`).

A version bump without an updated caution comment is not done.

---

## 6. Verification checklist

- Clearing `localStorage` gives: blank trip fields, today's date, editable bag money prefilled
  with 500, zero rates, blank trip number/percentages/road expenses.
- Add New Ticket Rate → new card is **first**, expanded, price focused and empty, no bundles.
- Adding a full bundle sets 100 tickets/bundle; editing it changes the value for that rate only.
- Any forward move from opening (Save, stage tab, stepper, direct hash) is blocked with zero
  rates or while any rate has no price; Back still works; adding a priced rate or filling an
  existing one clears the block.
- Prices entered out of order appear ascending by ₹ in closing and final.
- Final waybill never falls back to a sample bus number.
- Saved lists start empty and grow **only** when the Save row is tapped; typing alone saves nothing.
- Driver name + licence are saved/filled as one unit.
- Driver and conductor percentages prefill from the last saved waybill; language preference
  survives the v3 purge.
- Clearing the date picker restores today's date.
- Reload on any step preserves the step and language; v1/v2/old-bus keys are gone.
- `npm run check` and `npm run build` pass.

---

## 7. Teach-back (before we write code)

In your own words:

1. What is the rule for "empty" now — which fields are `''`, which are numbers, which are
   prefilled, and what are the four exceptions?
2. Why do we prepend in storage but sort at display time, and where does that sort live?
3. What does the caution comment promise to future us?

Reply with approval or corrections, then we take step 2 together.
