# Project Instructions — Waybill Generator

## Project context & conventions

- **Stack:** **React 19 + TypeScript + Vite**, SPA, targeting GitHub Pages. Components are
  `.tsx` function components with typed props; pure logic lives in `.ts` files under `src/lib/`.
  `strict`, `noUnusedLocals` and `noUnusedParameters` are on.
- **Commands:** `npm run dev`, `npm run check`, `npm run build`, `npm run preview`.
- **Routing:** hash-based (`#/opening`) in `src/App.tsx` — `parseStepFromHash`, a `hashchange`
  listener, and `STEP_KEYS`. No server rewrite needed.
- **State:** independent `useState` hooks in `src/App.tsx` for `step`, `trip`, `rates`, `expenses`
  and `savedBuses`; pure functions in `src/lib/calculations.ts` and `src/lib/format.ts`;
  `localStorage` as a persistence mirror in `src/lib/storage.ts`. Keys: `joymaa_waybill_v1` (trip),
  `joymaa_waybill_v2` (rates/closing/expenses), `joymaa_saved_buses`, `joymaa_language`.
  No Redux. No router library.
- **i18n:** `i18next` + `react-i18next`, configured in `src/lib/i18n/`. `en.ts` is the source of
  truth for key shape; `bn.ts` is typed to match it. The language choice is saved to
  `localStorage`, falls back to `navigator.language`, then to English. Dates are **stored in
  English** and formatted for display in the selected language; ticket/number digits stay Latin.
- **Styling:** Tailwind CSS compiled by PostCSS (`tailwind.config.js`, `postcss.config.js`,
  `src/app.css`) — **never the Tailwind CDN script** from the Stitch prototypes. Fonts are
  declared in `index.html` (Plus Jakarta Sans, Open Sans, Source Code Pro) with a self-hosted
  Noto Sans Bengali subset via `@fontsource`. Keep fonts minimal and self-hosted where possible.
- **Constraints:** older mobile devices, poor connectivity → small bundles, no heavy dependencies,
  optional hand-written service worker to cache the app shell.
- **Design spec:** `docs/component-breakdown.md` is the requirements/component inventory,
  rebuilt from the updated Stitch prototypes. `docs/lit-components-analysis.md` is superseded.
- **React conventions:** function components + hooks only. No class components, no Redux, no
  state-management library. Props flow parent → child; callbacks flow child → parent.
