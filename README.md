# EcoRoute AI

> **Biodiversity-Sensitive Travel Planner & Eco-Impact Twin Engine**  
> Scientifically defensible emission accounting, pan-India protected-area guardrails, AI trip synthesis, explainable multi-attribute recommendations, and a verified community directory.

---

## 1. Project Overview

EcoRoute AI is a low-carbon travel planning platform built for journeys across India. It pairs empirical road and rail geometries with verified emission factors, spatial protected-area checks, and community-verified stays to reduce transport emissions and overtourism without greenwashing.

### Key Modules
1. **Environmental Calculation Service** ([`emissions_service.py`](backend/app/services/emissions_service.py)): Strictly distinguishes passenger-kilometre (`pkm`) factors from vehicle-kilometre (`vkm`) factors, applies occupancy division only to `vkm` modes, prevents double-counting return legs, reports CO₂ vs CO₂e with `±%` uncertainty ranges, and returns `"Emission estimate unavailable"` rather than inventing factors.
2. **Biodiversity-Sensitive Destination Guard** ([`biodiversity_service.py`](backend/app/services/biodiversity_service.py)): Executes Shapely Point-in-Polygon (PIP) spatial checks across `INDIA_PROTECTED_AREAS` (Bandipur, Nagarhole, Kudremukh, Agumbe, Jim Corbett, Valley of Flowers, Kaziranga, Sundarbans, Ranthambore, Periyar, Hemis, Kaas Plateau, Kanha), distinguishes mandatory legal restrictions from cautionary advisories, and generalizes sensitive species coordinates to a `0.1°` (~11 km) grid.
3. **AI Trip Copilot & Weather Telemetry** ([`ai_copilot_service.py`](backend/app/services/ai_copilot_service.py), [`gemini_provider.py`](backend/app/providers/gemini_provider.py), [`open_meteo.py`](backend/app/providers/open_meteo.py)): Parses natural-language trip requests into multi-day low-carbon itineraries with optional Google Gemini narrative enrichment, OpenRouteService road routing (with Haversine detour fallback), and Open-Meteo weather/air-quality telemetry.
4. **Explainable Recommendation Engine** ([`recommendation_service.py`](backend/app/services/recommendation_service.py)): Evaluates hard constraints (closures, accessibility, strict budget ceilings) before scoring across 7 weighted dimensions summing to `1.0` (`environmental_impact` 30%, `preference_match` 25%, `biodiversity_sensitivity` 15%, `weather_suitability` 10%, `local_community_benefit` 10%, `affordability` 5%, `travel_time_convenience` 5%) with scikit-learn TF-IDF interest matching.
5. **Eco-Impact Twin** ([`eco_twin_service.py`](backend/app/services/eco_twin_service.py)): Compares baseline itineraries against lower-emission rail/bus/EV alternatives and less-crowded ecological twins, enforcing a strict anti-greenwashing rule that never advertises an equal- or higher-emission option as greener.
6. **Local Benefit Directory & Proof-of-Impact Passport** ([`verification_service.py`](backend/app/services/verification_service.py)): Tracks local businesses across four verification tiers (`Unverified submission`, `Evidence submitted`, `Partner verified`, `Official certification verified`) and logs traveler impact actions with single-use QR verification tokens.

---

## 2. Technology Stack

- **Backend**: Python 3.11+, FastAPI, SQLAlchemy, SQLite (with `PRAGMA foreign_keys=ON`), Shapely, scikit-learn, Pydantic v2 (`pydantic[email]`), Passlib/bcrypt, python-jose (JWT), httpx, pytest.
- **Frontend**: React 19, TypeScript, Vite 8, custom CSS design tokens (warm ivory paper & deep forest light theme + nocturnal dark mode), 3D interactive hero stage (`Hero3DStage`), interactive SVG corridor showcase (`NearbyWalk`), Leaflet maps, Lucide icons, `oxlint`.
- **External Providers**: Open-Meteo (Weather & Air Quality), OpenStreetMap Overpass API, OpenRouteService (optional key), Google Gemini API (optional key), GBIF & iNaturalist provenance.

---

## 3. Project Structure

```text
EcoRoute/
├── api/index.py                  # Vercel serverless FastAPI entrypoint
├── backend/
│   ├── app/
│   │   ├── api/v1/endpoints/     # auth, admin, businesses, config, destinations, passport, recommendations, trips
│   │   ├── core/                 # config.py, security.py
│   │   ├── db/                   # session.py, seed_data.py
│   │   ├── models/               # SQLAlchemy models
│   │   ├── providers/            # gemini_provider.py, open_meteo.py, osm_overpass.py, routing.py
│   │   ├── schemas/              # Pydantic v2 schemas
│   │   └── services/             # emissions, biodiversity, eco_twin, recommendation, verification, ai_copilot
│   ├── tests/test_all_ecoroute.py
│   └── requirements.txt
├── frontend/
│   ├── public/                   # favicon.svg, icons.svg
│   ├── src/
│   │   ├── components/           # auth, copilot, destinations, directory, methodology, passport, trips, twin, ui
│   │   ├── lib/                  # api.ts, routeComparison.ts, useScrollReveal.ts
│   │   ├── styles/index.css
│   │   └── App.tsx
│   └── package.json
├── docs/                         # architecture.md, data-sources.md, methodology.md
├── package.json                  # Root concurrently scripts (dev, build, lint)
└── requirements.txt              # Root Python dependencies
```

---

## 4. Quick Start (Local Development)

### Prerequisites
- Python 3.11+
- Node.js 20+ & npm

### 1. Backend Setup (One-time)

```bash
cd backend
python -m venv venv
source venv/bin/activate   # Windows PowerShell: .\venv\Scripts\Activate.ps1
pip install -r requirements.txt
cd ..
```

### 2. Frontend & Root Setup (One-time)

```bash
npm install
cd frontend && npm install && cd ..
```

### 3. Run Both Backend & Frontend from Root

```bash
npm run dev
```

This runs both servers concurrently via root [`package.json`](package.json):
- **Frontend (Vite)**: `http://localhost:5173`
- **Backend (FastAPI)**: `http://127.0.0.1:8000`
- **OpenAPI Docs**: `http://127.0.0.1:8000/docs`
- **Public Config**: `http://127.0.0.1:8000/api/v1/config/public`

Other root scripts:
- `npm run build` - TypeScript check + Vite production build (`frontend/dist`)
- `npm run lint` - `oxlint` across frontend source files
- `npm run dev:backend` / `npm run dev:frontend` - run either service individually

### Demo Accounts (Local Development)
- **Admin**: `admin@ecoroute.in` / `Admin@EcoRoute2026`
- **Traveler**: `aarav.sharma@gmail.com` / `AaravEco@2026`
- **Demo Default**: `traveler@ecoroute.ai` / `Traveler@2026`

---

## 5. Environment Variables (`.env`)

Backend settings are loaded from `.env` or `../.env` via [`config.py`](backend/app/core/config.py):

```env
APP_ENV=development
API_V1_PREFIX=/api/v1
FRONTEND_ORIGIN=http://localhost:5173
DATABASE_URL=sqlite:///./ecoroute_dev.db
JWT_SECRET_KEY=ecoroute-dev-secret-key-32-bytes-minimum-security-required
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=1440
OPENROUTESERVICE_API_KEY=
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite
WEATHER_CACHE_TTL_SECONDS=3600
ROUTE_CACHE_TTL_SECONDS=86400
```

*The application runs out-of-the-box without paid API keys. When `OPENROUTESERVICE_API_KEY` is omitted, the Haversine + empirical road-factor fallback activates with explicit provenance disclosure.*

---

## 6. Verification & Tests

### Backend Tests
```bash
./backend/venv/bin/pytest backend/tests -v --tb=short
```
Covers 14 tests in [`test_all_ecoroute.py`](backend/tests/test_all_ecoroute.py), including `pkm` vs `vkm` occupancy rules, missing emission factors, return-leg doubling, CO₂ vs CO₂e reporting, protected-area PIP intersections, sensitive-species coordinate generalization, recommendation weight validation, hard budget/closure filtering, anti-greenwashing invariants, unverified business scoring rules, user trip isolation, and seed idempotency.

### Frontend Checks
```bash
npm run lint
npm run build
```

---

## 7. Documentation

- [Methodology & Calculation Rules](docs/methodology.md)
- [System Architecture & Data Flows](docs/architecture.md)
- [Data Sources & Licences](docs/data-sources.md)
