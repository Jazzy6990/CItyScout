# CityScout: Civic Emergency Dashboard (Bhubaneswar)

A simulation-driven civic dashboard built with **vanilla JavaScript, HTML and CSS**. It turns a standard directory of city services into a "living city" interface: an interactive map, a simulated SOS dispatch flow with ETA tracking, a background engine that keeps hospital beds and fire-station load changing, and a rotating civic-alert ticker.

> **Demo project.** All data is mock data served from `mock-api/`. The SOS button is a simulation and does not contact any real service. In a real emergency, call 112.

*2nd place, Xensis project fair / ideathon.*

<!-- Add screenshots to docs/ and uncomment:
![Dashboard](docs/dashboard.png)
-->

## Features
- Interactive Leaflet map (OpenStreetMap tiles, no API key needed) with category markers
- Filter by hospitals, police, fire stations, municipality and courts (multi-select), plus text search
- Service cards with distance, status, hospital bed availability, patrols, trucks and case counts
- Simulated SOS flow: choose emergency type, confirm, get an assigned unit, live ETA countdown and progress steps
- Simulation engine (every 15 s): fluctuating bed counts, fire-station calls, police patrols and random civic alerts
- Alert ticker, toasts, detail panel / mobile bottom sheet, filter and SOS state saved in `localStorage`

## Architecture
```
index.html
js/
  app.js       entry point, filter + search wiring
  api.js       mock API layer (fetch from mock-api/ with simulated latency)
  services.js  data loading, distance (haversine), card rendering
  map.js       Leaflet map, markers, detail panel
  engine.js    city-state simulation
  sos.js       SOS flow and ETA tracking
  alerts.js    alert ticker
  ui.js / storage.js   helpers
mock-api/      hospitals, police, firestations, municipality, courts, alerts (JSON)
```
Swapping the mock layer for a real backend means changing the paths in `js/api.js`.

## Run locally
The app uses ES modules and `fetch`, so it must be served over HTTP (opening `index.html` directly will not work):
```
py -m http.server 8000      # or: python3 -m http.server 8000
```
Then open http://localhost:8000.

## Limitations
- Mock data only; "your location" is a fixed point (Bhubaneswar city center), not GPS
- No backend or authentication
- Simulated updates are random, not real-time data

## Possible improvements
- Use the browser Geolocation API for real distances
- Real data source or backend behind `api.js`
- Keyboard accessibility for the service cards