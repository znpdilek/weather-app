# Rotahava (Weather App)

**English** | [Türkçe](README.tr.md)

[![CI](https://github.com/znpdilek/weather-app/actions/workflows/ci.yml/badge.svg)](https://github.com/znpdilek/weather-app/actions/workflows/ci.yml)

A full-stack weather app that answers a question ordinary forecasts don't: **what will the weather be at each point of my drive, at the time I get there, and would leaving at another hour be better?**

**[Live demo](https://weather-app-iota-eight-56.vercel.app)** · **[Try a sample trip](https://weather-app-iota-eight-56.vercel.app/yol?nereden=41.00,39.72,Trabzon&nereye=39.90,41.27,Erzurum)** · no account needed

> *Rotahava* combines the Turkish words *rota* (route) and *hava* (weather). The project was previously called **Modern Weather App**; the repository keeps the name `weather-app`. The interface is in Turkish.

| Trip weather | City weather |
|---|---|
| ![Trip from Trabzon to Erzurum: departure times compared, with weather at each stop](docs/screenshots/trip.jpg) | ![Current weather, trip shortcut and 24-hour chart for Istanbul](docs/screenshots/home.jpg) |

## Features

- **Trip weather:** splits a driving route into stops about 45 minutes apart, shows the forecast for each arrival time, and compares nearby departure times by fog, ice, snow, rain and wind
- **City weather:** current conditions, 24-hour chart, 7-day forecast, air quality and UV
- **World map:** click anywhere for local weather
- **Accounts:** email sign-up and favourite cities saved per user
- **Location and units:** optional geolocation (rounded to about 1 km before it is sent), °C / °F

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui, React Router, Leaflet |
| Backend | Vercel Functions (TypeScript) |
| Database and auth | Supabase: PostgreSQL with Row Level Security, email authentication |
| Quality | Vitest, ESLint, GitHub Actions |
| Data | Open-Meteo, CAMS, OSRM, Photon and Nominatim (OpenStreetMap) |

## Architecture

```mermaid
flowchart LR
  UI[React app] -->|/api/*| CDN[Vercel CDN cache]
  CDN --> FN[Vercel Functions]
  FN --> OM[Open-Meteo<br/>weather, air quality, city search]
  FN --> OSRM[OSRM<br/>driving routes]
  FN --> GEO[Photon, then Nominatim<br/>place names]
  UI -->|user session| DB[(Supabase<br/>Auth + PostgreSQL)]
```

The browser requests forecasts, routes and place names through the app's own API. The functions validate input, call the providers, convert their responses to [shared types](shared/weather.ts), and set how long the CDN may cache each result.

## Engineering decisions

- **Departure times are compared in the browser.** The API returns the route and hourly weather for every stop once, so changing the departure time needs no new request. The rules are pure functions in [`src/lib/trip.ts`](src/lib/trip.ts), covered by [unit tests](src/lib/trip.test.ts).
- **Stops are spaced by time, not distance.** A mountain road and a motorway get the detail they need. See [`server/route-stops.ts`](server/route-stops.ts).
- **The database enforces privacy.** Row Level Security lets users read, add and delete only their own favourites, and guests have no access. See the [migration](supabase/migrations/20261229000000_create_favorites.sql) and its [SQL test](supabase/tests/favorites_rls.sql).
- **Free services can fail.** Place names fall back to a second provider, forecast or air quality errors don't hide the current weather, and caching keeps usage low (10 minutes for current weather, 1 day for routes).
- **Provider results are checked.** OSRM can report success for an unreachable destination by moving it to the nearest road. The API rejects such routes instead of showing a wrong one. See [`server/route.ts`](server/route.ts).

## Known limits

- Travel times exclude traffic and breaks. Trips are limited to 1,500 km and departures within three days.
- The risk thresholds are my own simplified rules, not official road warnings.
- Automated tests cover the trip logic. There are no end-to-end UI tests yet.

## Run locally

Requires Node.js 24.

```bash
git clone https://github.com/znpdilek/weather-app.git
cd weather-app
npm install
npm run dev
```

Open `http://localhost:5173`. No API keys are needed. To enable accounts and favourites, copy `.env.example` to `.env`, add your Supabase project values, and run the SQL in `supabase/migrations`.

| Command | Purpose |
|---|---|
| `npm run dev` | Development server, including the API |
| `npm test` | Unit tests |
| `npm run lint` | ESLint |
| `npm run build` | Type check and production build |

## Project structure

```
api/        HTTP endpoints (Vercel Functions)
server/     Validation, provider clients, route sampling
shared/     Types shared by the API and the UI
src/        React app: pages, components, hooks, lib
supabase/   Database migration and security test
```

## Credits

Weather by [Open-Meteo](https://open-meteo.com) (CC BY 4.0), city search data by [GeoNames](https://www.geonames.org), air quality by [CAMS](https://atmosphere.copernicus.eu), routes by [OSRM](https://project-osrm.org) on the [FOSSGIS server](https://routing.openstreetmap.de/about.html), map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), place images from [Wikipedia](https://www.wikipedia.org). Background images were generated with AI.

Built by [@znpdilek](https://github.com/znpdilek).
