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
- `src/utils/solarEngine.ts` — Open-Meteo fetch validation, hourly energy math (NOCT cell temperature → derating), day summaries, smart load recommendations, alerts, `sanitizeSettings` range clamping, localStorage helpers (including the settings migration that backfills `systemType`/battery/appliance fields).
- `src/utils/energyFlow.ts` — per-hour energy-flow simulation for the three system types (`offgrid`, `gridtied`, `hybrid`): battery SOC, export/import, curtailment, unmet load, self-consumption and self-sufficiency.
- `src/utils/appliances.ts` — resolves appliance display name/description from the optional custom label + localized kind.
- `src/utils/loadPlanner.ts` — editable load schedule over the user's appliance list: presets (`smart`, `noon`, `morning`, `evening`, `max`), per-appliance placement evaluation, human-readable reasons, plan summary.
- `src/utils/infographic.ts` — 1080×1920 daily poster (canvas). `src/utils/loadInfographic.ts` — 1080×1920 household load-schedule poster. Shared canvas helpers live in `src/utils/canvasUtils.ts`.
- `src/utils/chartColors.ts` — value→color palette used by the production/irradiance chart segments.
- `src/components/SmartLoadAdvisor.tsx` — preset chips, day timeline, per-appliance time select + auto-pick, reasons, share button, "manage appliances" entry point.
- `src/components/EnergyFlowCard.tsx` — stacked coverage/destination bars, KPIs and SOC note fed by `simulateEnergyFlow`.
- `src/components/EmergencySimulator.tsx` — load-shedding demo driven by the user's own `settings.appliances`; `essential` devices are never shed, the rest are shed heaviest-first.
- `src/index.css` — all styling (Tailwind is available but the design system is hand-written CSS).

## Docs

- `docs/formulas.md` — Arabic reference for every equation in the app (hourly energy, temperature derating, error margin, battery SOC, self-consumption/sufficiency, planner scoring, alert thresholds) plus a section on the model's simplifications. Update it when a formula changes.
- `README.md` — user-facing overview (features, diagrams, quick start, documentation index, model limits, English summary). Keep the version badge and the diagram in sync with `src/version.ts` and the code.
- `docs/flowcharts.md` — Mermaid flowcharts and sequence diagrams for boot, forecast fetch/validation, the data pipeline, settings save, load planning, energy flow, the emergency simulator, poster export, and the service worker.
- `docs/algorithms.md` — Arabic pseudocode for every algorithm with inputs, outputs, edge cases and complexity (`normalizeAppliances`, `sanitizeSettings`, `buildSummaries`, `simulateEnergyFlow`, planner scoring, alerts, simulator, chart mapping, cache strategy).

## Conventions & gotchas

- Dark mode is driven by `document.documentElement.dataset.theme`; base tokens live in `:root`, overrides in the `[data-theme='dark']` block at the end of `index.css`. New components need an entry there when they hardcode light colors.
- Import modules with the `@/` alias (`@/utils/foo`).
- Icons only from `lucide-react`.
- PWA: `public/manifest.webmanifest`, `public/sw.js`, generated PNG icons. The install button relies on `beforeinstallprompt` (desktop/Android) and falls back to a Safari hint on iOS.
- The service worker is network-first for navigations and skips `/src/`, `/@vite`, `/@react-refresh`, `/node_modules/` so dev HMR is never cached.
- Canvas posters need `document.fonts.ready` and explicit `ctx.direction` for Arabic text; both poster generators do this.
- The load-schedule poster has a fixed 1080×1920 layout that fits four appliance rows; extra appliances are cut and summarised as `+N` next to the section title.
- `Appliance.essential` marks loads the emergency simulator must keep powered; it is optional and normalized away when false.
- Appliances are user data (`settings.appliances: Appliance[]`, max 12, power ≤20 kW, duration ≤12 h). They are normalized with `normalizeAppliances` on load/save, so never index `APPLIANCE_SPECS`-style constants — everything is keyed by `appliance.id`.
