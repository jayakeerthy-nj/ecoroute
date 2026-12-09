# EcoRoute AI: System Architecture & Design

## 1. System Overview

EcoRoute AI is an environmental travel-planning web application designed to guide travellers toward lower-impact routes, ecologically mindful destinations, and verified local businesses, while preventing overtourism and greenwashing.

```mermaid
graph TD
    Client["React 19 + TypeScript SPA (Vite)<br/>Responsive Desktop / Tablet / Mobile"] --> |REST /api/v1| API["FastAPI Application Server"]
    
    subgraph Backend Services
        API --> Auth["Auth & RBAC Service (JWT)"]
        API --> RecEngine["Explainable Recommendation Engine<br/>Multi-Attribute Ranking + Feature Vectors"]
        API --> EcoTwin["Eco-Impact Twin Engine<br/>Comparative Transit & Carbon Analysis"]
        API --> EmissionCalc["Emissions Calculation Service<br/>pkm vs vkm, Occupancy, Defra/CEA Factors"]
        API --> BioGuard["Biodiversity Guard & Context<br/>GBIF, iNat, Shapely PIP Geospatial Checks"]
        API --> WeatherCrowd["Eco-Season & Weather Engine<br/>Open-Meteo Forecasts, Activity Rules"]
        API --> Directory["Responsible Business Directory<br/>Evidence-Based Verification"]
        API --> Passport["Proof-of-Impact Passport<br/>Cryptographic Token Check-ins"]
    end
    
    subgraph Data Layer
        API --> DB[(SQLAlchemy SQLite / PostGIS)]
        EmissionCalc --> FactorRepo[(Verified Emission Factor Registry)]
        BioGuard --> ProtectedAreas[(Karnataka WDPA / ESZ Boundaries)]
    end

    subgraph External Provider Adapters
        WeatherCrowd --> OpenMeteo["Open-Meteo (Weather & Air Quality)"]
        BioGuard --> GBIF["GBIF Occurrence API"]
        BioGuard --> iNat["iNaturalist API"]
        EcoTwin --> ORS["OpenRouteService / OSRM"]
        Directory --> OSM["Overpass API / OpenStreetMap"]
    end
```

## 2. Directory Structure

```
ecoroute-ai/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── v1/
│   │   │       ├── endpoints/
│   │   │       │   ├── auth.py
│   │   │       │   ├── destinations.py
│   │   │       │   ├── recommendations.py
│   │   │       │   ├── trips.py
│   │   │       │   ├── businesses.py
│   │   │       │   ├── passport.py
│   │   │       │   ├── config.py
│   │   │       │   └── admin.py
│   │   │       └── router.py
│   │   ├── core/
│   │   │   ├── config.py
│   │   │   ├── security.py
│   │   │   └── exceptions.py
│   │   ├── db/
│   │   │   ├── base.py
│   │   │   ├── session.py
│   │   │   └── seed_data.py
│   │   ├── models/
│   │   │   ├── user.py
│   │   │   ├── destination.py
│   │   │   ├── environmental.py
│   │   │   ├── trip.py
│   │   │   ├── business.py
│   │   │   └── passport.py
│   │   ├── schemas/
│   │   │   ├── destination.py
│   │   │   ├── recommendation.py
│   │   │   ├── trip.py
│   │   │   ├── business.py
│   │   │   └── passport.py
│   │   ├── services/
│   │   │   ├── emissions_service.py
│   │   │   ├── biodiversity_service.py
│   │   │   ├── weather_service.py
│   │   │   ├── recommendation_service.py
│   │   │   ├── eco_twin_service.py
│   │   │   └── verification_service.py
│   │   ├── providers/
│   │   │   ├── base.py
│   │   │   ├── open_meteo.py
│   │   │   ├── osm_overpass.py
│   │   │   ├── routing.py
│   │   │   ├── gbif.py
│   │   │   └── inaturalist.py
│   │   └── main.py
│   ├── tests/
│   │   ├── test_emissions.py
│   │   ├── test_recommendations.py
│   │   ├── test_biodiversity.py
│   │   ├── test_eco_twin.py
│   │   ├── test_auth.py
│   │   └── test_api.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   └── App.tsx
│   │   ├── components/
│   │   │   ├── common/
│   │   │   │   ├── AppShell.tsx
│   │   │   │   ├── TopNavigation.tsx
│   │   │   │   ├── MobileNavigation.tsx
│   │   │   │   ├── EmptyState.tsx
│   │   │   │   ├── LoadingState.tsx
│   │   │   │   ├── ErrorState.tsx
│   │   │   │   └── ToastNotification.tsx
│   │   │   ├── destinations/
│   │   │   │   ├── DestinationCard.tsx
│   │   │   │   ├── DestinationMap.tsx
│   │   │   │   ├── BiodiversityPanel.tsx
│   │   │   │   ├── WeatherPanel.tsx
│   │   │   │   └── EnvironmentalIndicator.tsx
│   │   │   ├── recommendations/
│   │   │   │   ├── TripPreferencesForm.tsx
│   │   │   │   ├── RecommendationList.tsx
│   │   │   │   ├── ScoreBreakdown.tsx
│   │   │   │   └── FilterDrawer.tsx
│   │   │   ├── twin/
│   │   │   │   ├── EcoImpactTwin.tsx
│   │   │   │   ├── RouteSummary.tsx
│   │   │   │   └── CarbonEstimate.tsx
│   │   │   ├── directory/
│   │   │   │   └── LocalBusinessCard.tsx
│   │   │   └── passport/
│   │   │       ├── ImpactPassport.tsx
│   │   │       └── VerificationModal.tsx
│   │   ├── routes/
│   │   ├── styles/
│   │   │   └── index.css
│   │   ├── types/
│   │   └── lib/
│   │       └── api.ts
│   └── package.json
└── docs/
```
