# AGENTS.md

## Commands

- Install: `npm ci`
- Dev server: `npm run dev` (Vite, port 12000, `host: true`, `allowedHosts: true` for the proxied preview URL)
- Typecheck: `npm run typecheck`
- Lint: `npm run lint`
- Production build: `npm run build` (outputs `dist/`)

## Architecture

- `src/App.tsx` — page shell, forecast fetching, chart, settings modal, poster modals, theme + install state.
- `src/i18n.ts` — every user-facing string for both `ar` and `en`; the `Translation` type makes missing keys a compile error. Arabic is the default and the layout is RTL.
- `src/utils/solarEngine.ts` — Open-Meteo fetch validation, hourly energy/derating math, day summaries, smart load recommendations, alerts, localStorage helpers.
- `src/utils/loadPlanner.ts` — editable load schedule: presets (`smart`, `noon`, `morning`, `evening`, `max`), per-appliance placement evaluation, human-readable reasons, plan summary.
- `src/utils/infographic.ts` — 1080×1920 daily poster (canvas). `src/utils/loadInfographic.ts` — 1080×1920 household load-schedule poster. Shared canvas helpers live in `src/utils/canvasUtils.ts`.
- `src/utils/chartColors.ts` — value→color palette used by the production/irradiance chart segments.
- `src/components/SmartLoadAdvisor.tsx` — preset chips, day timeline, per-appliance time select + auto-pick, reasons, share button.
- `src/index.css` — all styling (Tailwind is available but the design system is hand-written CSS).

## Conventions & gotchas

- Dark mode is driven by `document.documentElement.dataset.theme`; base tokens live in `:root`, overrides in the `[data-theme='dark']` block at the end of `index.css`. New components need an entry there when they hardcode light colors.
- Import modules with the `@/` alias (`@/utils/foo`).
- Icons only from `lucide-react`.
- PWA: `public/manifest.webmanifest`, `public/sw.js`, generated PNG icons. The install button relies on `beforeinstallprompt` (desktop/Android) and falls back to a Safari hint on iOS.
- The service worker is network-first for navigations and skips `/src/`, `/@vite`, `/@react-refresh`, `/node_modules/` so dev HMR is never cached.
- Canvas posters need `document.fonts.ready` and explicit `ctx.direction` for Arabic text; both poster generators do this.
