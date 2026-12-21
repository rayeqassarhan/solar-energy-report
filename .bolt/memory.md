# Project memory

## Product intent & audience

- Solar energy forecast app (Vite + React): fetches 7-day hourly weather, `global_tilted_irradiance`, and temperature from Open-Meteo Forecast API (free, no API key).
- Computes expected production (kWh) hourly and daily, derating panel efficiency as temperature rises.
- Displays summary cards (temperature, wind, rain), interactive irradiance/production chart, day selector, detailed hourly table, system settings (e.g., capacity/tilt), manual forecast refresh.
- Primary UI language is Arabic (RTL); default location is Al-Mafraq, Jordan. Audience: solar system owners in Arabic-speaking regions.

## Brand personality & voice

- Data-utility dashboard tone: precise, informative, trustworthy; Arabic labels throughout.
- Emphasis on "live/real data" credibility via explicit refresh control.

## Visual design & UX direction

- Full RTL Arabic layout resembling a reference dashboard screenshot provided by the user; must not look generic/cookie-cutter (per `.bolt/prompt` aesthetic bar).
- Structure: summary stat cards at top → interactive chart (irradiance + production) with day selection → detailed hourly table → system settings section → manual refresh.
- Responsive on mobile and desktop; Tailwind CSS classes, Lucide React icons only (no extra UI/icon packages unless requested).
- JSX + React hooks; modules imported via `@/` alias.

## Decisions, constraints & rationale

- Open-Meteo chosen because it needs no API key and provides tilted irradiance directly — no key storage required.
- Temperature-based derating applied per hour rather than daily average for accuracy.
- Single-screen dashboard built in one coherent pass since template was empty; no routing needed.
- Refresh is manual (no polling) to limit API calls.
- No auth; all data fetched client-side from public endpoints.

## Open questions & assumptions

- Assumed default system specs (capacity, tilt, azimuth, efficiency/temperature coefficient) — user hasn't provided actual panel details; settings UI exists but persistence of user values is unconfirmed.
- Geolocation is hardcoded to Al-Mafraq; whether users should pick a location is unresolved.
- Exact styling of the reference screenshot is approximated; fidelity to the image not yet validated by the user.
- No persistence layer yet; whether forecast history or system config should be saved (e.g., localStorage) is open.