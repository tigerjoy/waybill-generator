# Waybill Generator

A small offline-friendly SPA for preparing daily way bills (opening, closing, expenses and a
final printable record) for a bus travel business. Built with **React 19 + TypeScript + Vite**,
deployed as a static site to GitHub Pages using hash routing.

The UI is available in **English** and **Bengali**.

## Getting started

```bash
npm install
npm run dev        # local dev server
npm run check      # tsc for app + config (run this before every commit)
npm run build      # production build into dist/
npm run preview    # serve the production build locally
```

Recommended IDE setup: VS Code with the ESLint/TypeScript tooling. There is no framework-specific
extension requirement — this is a plain Vite React template.

## How the app is put together

```
src/
  main.tsx                       React root; imports i18n init and app.css
  App.tsx                        step routing + all root state + localStorage effects
  app.css                        Tailwind entry, CSS variables, font imports
  lib/
    types.ts                     Step, Trip, Rate, Bundle, ExpensesInput, WaybillState…
    calculations.ts              pure rate/expense maths
    format.ts                    INR, number parsing, EN/BN date formatting
    storage.ts                   defaults + load/persist helpers
    i18n/
      index.ts                   i18next setup
      languages.ts               detection, supported codes, localStorage key
      en.ts                      English catalogue (source of truth for keys)
      bn.ts                      Bengali catalogue (typed to match en.ts)
      useLanguage.ts             typed hook + language setter
      labels.ts                  composed, translated labels
      i18next.d.ts               typed key/options augmentation
    components/
      shell/                     AppShell, StepHeader, Stepper, StageTabs, DateRow, StatusPill
      ui/                        Icon, StatusPill helpers
      steps/                     trip / opening / closing / expenses / final screens
```

See `docs/component-breakdown.md` for the UI requirements inventory and `docs/PROGRESS.md` for
the learning log. `AGENTS.md` holds the teaching contract for this repo.

## Routing and persistence

Routing is hash-based (`#/trip`, `#/opening`, …), so GitHub Pages needs no rewrite rule. State
lives in `App.tsx` and is mirrored to `localStorage` by effects in `App.tsx` / `storage.ts`:

| Key | Contents |
| --- | --- |
| `joymaa_waybill_v1` | trip details |
| `joymaa_waybill_v2` | rates, closing summary, expenses |
| `joymaa_saved_buses` | saved bus numbers for the combobox |
| `joymaa_language` | chosen UI language (`en` or `bn`) |

## Internationalisation

- `react-i18next` provides `t()` and re-renders on language change.
- `en.ts` is `as const`; `bn.ts` uses a mapped type so TypeScript rejects a missing or extra key.
- Initial language: saved choice → `navigator.language` (`bn`, `bn-BD`, `bn-IN`) → `en`.
- The toggle in the header writes the choice to `localStorage` and updates `<html lang>` and the
  document title.
- Dates are always stored in English (`Trip.date` / `Trip.dateISO`) and formatted for display
  with `Intl.DateTimeFormat` in the active language. Currency/number grouping stays in Latin
  digits so ticket ranges remain unambiguous.
- Bengali glyphs are served from a self-hosted `@fontsource/noto-sans-bengali` subset.

## Styling

Tailwind CSS is compiled at build time from `tailwind.config.js` and `src/app.css`. The design
tokens are Tailwind theme colours plus CSS variables in `app.css`. Do not add a Tailwind CDN
`<script>` — the app must work on older phones and slow connections.

## Deployment

Build with `npm run build`, then publish `dist/`. Configure Vite's `base` for a project-pages
subpath if the repository is not served from the domain root (hash routing itself needs no server
rewrite).
