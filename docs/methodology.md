# EcoRoute AI: Environmental Calculation & Recommendation Methodology

## 1. Principles of Environmental Data Integrity

EcoRoute AI is founded on scientific defensibility, transparent uncertainty disclosure, and anti-greenwashing safeguards. We adhere strictly to the following calculation tenets:

1. **Defensible Scope**: We calculate and report travel transit emissions where empirical distances and standardized mode-specific factors exist. We do **not** claim to calculate a traveller's "total lifetime footprint" or total trip footprint unless all lifecycle components (e.g. detailed hospitality, dining, waste) are explicitly modelled with verified data. Unmodelled components are clearly disclosed as omitted.
2. **No Fabricated Factors**: If no verified emission factor exists for a mode, route, or region, the system explicitly returns `"Emission estimate unavailable"`. No default or arbitrary dummy constants are substituted.
3. **Pkm vs. Vkm Clarity**: Emission factors are classified as either:
   - **Passenger-Kilometre (`pkm`)**: Emissions already apportioned per individual passenger (e.g., standard train, scheduled passenger coach, intercity bus, aviation). Vehicle occupancy adjustment must **never** be applied to a `pkm` factor, as doing so would artificially deflate the reported footprint.
   - **Vehicle-Kilometre (`vkm`)**: Total emissions produced by the vehicle itself per kilometre travelled (e.g., private petrol sedan, electric car, diesel taxi, private charter). For `vkm` factors, emissions are divided by the verified passenger occupancy:
     $$\text{Emissions}_{\text{passenger}} = \frac{\text{Distance} \times \text{Factor}_{\text{vkm}}}{\text{Occupancy}}$$
     Where occupancy is clamped to minimum 1 passenger and maximum verified physical vehicle seating capacity.
4. **Distinction between $\text{CO}_2$ and $\text{CO}_2\text{e}$**: 
   - We report values in $\text{kg CO}_2\text{e}$ (Carbon Dioxide Equivalent) which accounts for global warming potentials of methane ($\text{CH}_4$), nitrous oxide ($\text{N}_2\text{O}$), and aviation high-altitude radiative forcing index (RF = 1.9x per UK DEFRA / IPCC recommendations).
   - Base $\text{CO}_2$ is logged alongside $\text{CO}_2\text{e}$ where provider split-factors are accessible.
5. **Leg Deduplication & Return Journeys**:
   - Legs are explicitly tracked with `is_return: bool` flags and unique origin-destination pairs.
   - Shared multi-passenger legs only apportion the traveller's individual share.
   - Return legs must be explicitly requested and calculated, never accidentally multiplied or doubled without configuration.
6. **Uncertainty Quantification**:
   - Distance uncertainty: OpenRouteService road routing has an estimated $\pm 5\%$ distance uncertainty; Haversine straight-line fallback carries an explicit $\pm 25\%$ distance uncertainty and is labeled `"Approximate straight-line estimate"`.
   - Emission factor variation: We apply an uncertainty window based on regional fleet age and grid carbon intensity (e.g. Central Electricity Authority of India for electrified rail vs. DEFRA 2023 international baselines).

---

## 2. Standardized Emission Factors Repository (Demonstration Baseline)

| Mode | Factor ($\text{kg CO}_2\text{e}$ per unit) | Unit | Factor Type | Source & Dataset | Verification Date | Uncertainty Range |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Electric Rail (Intercity / Vande Bharat / IR)** | 0.028 | $\text{kg CO}_2\text{e} / \text{pkm}$ | Passenger-km | Indian Railways / CEA CO2 Baseline Database v19 (2023) | 2024-01-15 | $\pm 10\%$ |
| **Diesel Rail (Suburban / Secondary)** | 0.038 | $\text{kg CO}_2\text{e} / \text{pkm}$ | Passenger-km | Indian Railways Energy Directorate (2023) | 2024-01-15 | $\pm 12\%$ |
| **Electric Bus (KSRTC EV Power Plus)** | 0.032 | $\text{kg CO}_2\text{e} / \text{pkm}$ | Passenger-km | KSRTC Clean Mobility Assessment / ARAI (2023) | 2024-02-01 | $\pm 15\%$ |
| **Standard Intercity Bus (Diesel Coach)** | 0.068 | $\text{kg CO}_2\text{e} / \text{pkm}$ | Passenger-km | UK DEFRA / BEIS 2023 GHG Conversion Factors (Bus) | 2023-11-20 | $\pm 12\%$ |
| **Carpool / Shared EV (4-wheeler)** | 0.075 | $\text{kg CO}_2\text{e} / \text{vkm}$ | Vehicle-km | ARAI / CEA Grid Emission Factor (divided by occupancy) | 2024-02-10 | $\pm 10\%$ |
| **Average Petrol Hatchback / Sedan** | 0.171 | $\text{kg CO}_2\text{e} / \text{vkm}$ | Vehicle-km | UK DEFRA / BEE India Average Fleet 2023 | 2023-11-20 | $\pm 8\%$ |
| **Diesel SUV / Large 4WD** | 0.224 | $\text{kg CO}_2\text{e} / \text{vkm}$ | Vehicle-km | UK DEFRA 2023 Large Car Diesel | 2023-11-20 | $\pm 8\%$ |
| **Domestic Aviation (Short haul < 500km)** | 0.246 | $\text{kg CO}_2\text{e} / \text{pkm}$ | Passenger-km | DEFRA 2023 Short-haul with Radiative Forcing (RF 1.9x) | 2023-11-20 | $\pm 15\%$ |
| **Bicycle / Walking** | 0.000 | $\text{kg CO}_2\text{e} / \text{pkm}$ | Passenger-km | Empirical Direct Operating Scope 1/2 | 2024-01-01 | $0\%$ |

---

## 3. Biodiversity & Conservation Sensitive Destination Guard

### Scientific Guardrails
- **Presence $\neq$ Endangerment**: Observation records from GBIF or iNaturalist verify species distribution; they do **not** imply the location is in danger or closed.
- **Absence $\neq$ Barren**: A sparse observation count merely indicates low sampling density, not lack of ecological importance.
- **Sensitivity Classification**:
  - `Low`: General urban or highly modified agricultural geography outside protected zones.
  - `Moderate`: Proximity (< 10km) to wildlife corridors or ecologically sensitive zones (ESZs) of the Western Ghats.
  - `High`: Immediate buffer (< 2km) of tiger reserves, national parks, or designated UNESCO biodiversity hotspots (e.g. Agumbe, Kudremukh).
  - `Critical / Restricted`: Core Tiger Reserve or restricted sanctuary where legal forest orders enforce total tourism bans or permit-only access.
- **Protected Area Spatial Verification**:
  - We execute Point-in-Polygon (PIP) intersection queries using GIS geometric boundaries (Shapely / GeoPandas) against verified official records (Karnataka Forest Department, Wildlife Institute of India, Protected Planet WDPA).
  - Explicit distinction between **Legal Mandatory Restrictions** (e.g. night travel ban on NH 766 through Bandipur Tiger Reserve) and **Seasonal Cautionary Recommendations** (e.g. high leech / monsoon landslides in Agumbe).
- **Species Location Masking**:
  - IUCN Critically Endangered and CITES Appendix I coordinates are generalized to 0.1° (~11 km) grid precision to prevent poaching threats.

---

## 4. Transparent Recommendation Pipeline

Our weighted multi-attribute utility ranking algorithm operates as follows:

$$\text{Final Score} = \sum_{i=1}^{n} w_i \times s_i$$

Subject to the mandatory constraint:
$$\sum_{i=1}^{n} w_i = 1.00 \quad (100\%)$$

### Weight Configuration
| Dimension | Default Weight | Description |
| :--- | :--- | :--- |
| **Environmental Impact** | **30%** | Inverse normalized carbon intensity ($1 - \frac{\text{Emissions}}{\text{MaxBaseline}}$). Lower is better. |
| **Preference Match** | **25%** | Cosine similarity between user interest tags (e.g. trekking, wildlife, waterfalls) and destination metadata. |
| **Biodiversity Sensitivity Care** | **15%** | Favors destinations with resilient carrying capacity or eco-certified buffer management over stressed habitats. |
| **Weather Suitability** | **10%** | Activity-specific comfort index based on real-time Open-Meteo forecasts (e.g. low precipitation for trekking). |
| **Local Community Benefit** | **10%** | Score derived from verified locally owned stays, certified community guides, and fair-trade cooperatives. |
| **Affordability** | **5%** | Budget compliance based on documented transit & entry fares. |
| **Travel-Time Convenience** | **5%** | Reasonable journey duration without incentivizing hyper-speed high-emission transport. |

### Hard Constraint Enforcement (Non-Negotiable)
Before computing weighted scores, the candidate list is filtered against hard constraints:
1. **Legal Closures & Bans**: If a sanctuary has an active authoritative closure order, it is excluded with a transparent advisory reason.
2. **Hard Budget Ceilings**: If the user specifies a strict budget, candidates with known costs exceeding the ceiling are excluded. If costs are unknown, they are retained with an explicit `"Cost unknown"` caveat rather than fabricated as zero.
3. **Accessibility Criteria**: If wheelchair accessibility or gentle gradient is mandatory, physically steep/restricted trails (e.g. Kudremukh peak climb) are disqualified.

---

## 5. Eco-Impact Twin Engine

The Eco-Impact Twin constructs a concrete, viable lower-impact alternative for every planned itinerary:
1. Replaces high-emission vehicle options (e.g. private petrol SUV) with electric train or scheduled express bus where schedules exist.
2. Identifies geographic and activity twins (e.g., substituting overcrowded Mullayanagiri with nearby community-managed coffee trail, or substituting high-impact safari with community conservation reserve).
3. Compares distance, transit time, carbon footprint, and local economic retention.
4. **Falsification Guard**: If the proposed alternative actually generates higher emissions or fails logistical feasibility, the engine will **never** falsely badge it as "greener". It will honestly state: *"No lower-emission alternative identified for this route."*

---

## 6. Responsible Business Directory & Impact Passport Verifications

### Business Verification Hierarchy
1. `Unverified submission`: User or crowdsourced submission without documentation.
2. `Evidence submitted`: Owner provided GST/registration, proof of local origin, or sustainability self-declaration.
3. `Partner verified`: On-site visit or cooperative agreement confirmed by EcoRoute partner NGO.
4. `Official certification verified`: Certified by recognized bodies (GSTC, Rainforest Alliance, Ecotourism Society of India, Green Key).

### Proof-of-Impact Passport
- Actions recorded: Train travel, refill station usage, conservation volunteering, homestay booking.
- Cryptographic Verification: Single-use time-limited tokens generated by backend for partner check-ins.
- Participation points: Pure gamification index; **never** equated to fictional claims like "trees planted" or exact grams of carbon offset unless physically verified by an accredited carbon registry.
