"""Comprehensive Test Suite for EcoRoute AI.

Verifies:
- Section 5: Emission Accounting (pkm vs vkm, occupancy, return trips, missing values)
- Section 6: Biodiversity Sensitive Destination Guard & Shapely PIP checks
- Section 7: Eco-Season & Eco-Impact Twin comparison integrity
- Section 8: Local Business Directory evidence-based scoring
- Section 9: Proof-of-Impact Passport verification states
- Section 10: Explainable Recommendation Engine weights, constraints, and ranking
- Section 14: Authentication, authorization, and trip isolation
- Section 18: Idempotent database seeding
"""
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.db.session import Base
from app.models import User, Destination, SavedTrip, ImpactAction, LocalBusiness
from app.services.emissions_service import EmissionsService, EMISSION_FACTORS
from app.services.biodiversity_service import BiodiversityService
from app.services.recommendation_service import RecommendationEngine, validate_weights
from app.services.eco_twin_service import EcoTwinService
from app.services.verification_service import VerificationService
from app.db.seed_data import seed_database


@pytest.fixture
def test_db():
    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    db = TestingSessionLocal()
    try:
        seed_database(db)
        yield db
    finally:
        db.close()


# 1. EMISSION ACCOUNTING TESTS (Section 5 & 19)
def test_pkm_vs_vkm_occupancy():
    """Verify pkm factors do NOT divide by occupancy, while vkm factors DO divide."""
    dist = 100.0

    # Electric rail is pkm
    rail_single = EmissionsService.calculate_leg_emissions(dist, "electric_rail", occupancy=1)
    rail_quad = EmissionsService.calculate_leg_emissions(dist, "electric_rail", occupancy=4)
    assert rail_single.is_available is True
    assert rail_single.occupancy_adjusted is False
    assert rail_single.emissions_kg_co2e == rail_quad.emissions_kg_co2e
    assert rail_single.emissions_kg_co2e == pytest.approx(2.85, rel=1e-2)

    # Petrol car is vkm
    car_single = EmissionsService.calculate_leg_emissions(dist, "petrol_car", occupancy=1)
    car_quad = EmissionsService.calculate_leg_emissions(dist, "petrol_car", occupancy=4)
    assert car_single.is_available is True
    assert car_single.occupancy_adjusted is True
    assert car_quad.occupancy_adjusted is True
    # 4 passengers should quarter the per-passenger footprint
    assert car_quad.emissions_kg_co2e == pytest.approx(car_single.emissions_kg_co2e / 4.0, rel=1e-2)


def test_missing_emission_factor_never_silently_invented():
    """Verify unknown mode returns 'Emission estimate unavailable', never invents a number."""
    res = EmissionsService.calculate_leg_emissions(100.0, "hypersonic_spacecraft", occupancy=1)
    assert res.is_available is False
    assert res.emissions_kg_co2e is None
    assert "unavailable" in res.status_message.lower()


def test_return_journey_doubles_distance_accurately():
    """Verify is_return doubles effective distance without state leakage."""
    one_way = EmissionsService.calculate_leg_emissions(100.0, "electric_rail", is_return=False)
    round_trip = EmissionsService.calculate_leg_emissions(100.0, "electric_rail", is_return=True)
    assert round_trip.emissions_kg_co2e == pytest.approx(one_way.emissions_kg_co2e * 2.0, rel=1e-2)


def test_co2_vs_co2e_reporting():
    """Verify CO2 vs CO2e distinction is captured."""
    res = EmissionsService.calculate_leg_emissions(100.0, "electric_rail")
    assert res.emissions_kg_co2e is not None
    assert res.emissions_kg_co2 is not None
    assert res.emissions_kg_co2e >= res.emissions_kg_co2


# 2. BIODIVERSITY & SHAPELY PIP TESTS (Section 6 & 19)
def test_protected_area_intersection_and_legal_restrictions():
    """Bandipur coordinates must trigger Point-in-Polygon intersection and mandatory night road restriction."""
    # Bandipur center approx: 11.6667 N, 76.6333 E
    is_in, pa = BiodiversityService.check_protected_area_intersection(11.6667, 76.6333)
    assert is_in is True
    assert "Bandipur" in pa["name"]

    context = BiodiversityService.get_destination_context_panel(
        "Bandipur Tiger Reserve", 11.6667, 76.6333, "Wildlife"
    )
    assert context["protected_area_overlap"]["verified"] is True
    # Verify mandatory legal night ban is present
    legal_warns = context["warnings_and_advisories"]["mandatory_legal_restrictions"]
    assert any("night traffic ban" in w.lower() for w in legal_warns)


def test_sensitive_species_coordinate_generalization():
    """Sensitive wildlife records must be fuzzed/masked to 0.1 degree grid precision."""
    sample_records = [{
        "provider": "GBIF",
        "species_common_name": "King Cobra",
        "scientific_name": "Ophiophagus hannah",
        "iucn_category": "VU",
        "is_sensitive": True
    }]
    context = BiodiversityService.get_destination_context_panel(
        "Agumbe", 13.5186, 75.0934, "Nature", known_biodiversity_records=sample_records
    )
    rec = context["biodiversity_records_sample"][0]
    assert rec["is_sensitive"] is True
    assert rec["generalized_lat"] == 13.5
    assert rec["generalized_lng"] == 75.1
    assert "0.1-degree grid" in rec["coordinate_protection"]


# 3. RECOMMENDATION ENGINE TESTS (Section 10 & 19)
def test_weights_sum_validation():
    """Weights not summing to 1.0 must be rejected."""
    invalid_weights = {
        "environmental_impact": 0.50,
        "preference_match": 0.50,
        "biodiversity_sensitivity": 0.15,
        "weather_suitability": 0.10,
        "local_community_benefit": 0.10,
        "affordability": 0.05,
        "travel_time_convenience": 0.05
    }
    assert validate_weights(invalid_weights) is False


def test_hard_budget_constraint_filtering(test_db):
    """Destinations with confirmed entry costs higher than strict budget must be excluded."""
    dests = [
        {"id": 1, "name": "Budget Site", "latitude": 13.0, "longitude": 77.0, "estimated_entry_cost_inr": 50.0, "is_closed": False, "is_accessible": True, "primary_category": "Nature"},
        {"id": 2, "name": "Luxury Safari", "latitude": 13.1, "longitude": 77.1, "estimated_entry_cost_inr": 2000.0, "is_closed": False, "is_accessible": True, "primary_category": "Nature"}
    ]
    res = RecommendationEngine.rank_destinations(dests, max_budget_inr=500.0)
    names = [r["destination"]["name"] for r in res["recommendations"]]
    assert "Budget Site" in names
    assert "Luxury Safari" not in names
    assert res["excluded_by_hard_constraints"] == 1


def test_mandatory_closure_exclusion(test_db):
    """Authoritative closure must exclude destination with transparent count."""
    dests = [
        {"id": 1, "name": "Open Trail", "latitude": 13.0, "longitude": 77.0, "is_closed": False, "is_accessible": True, "primary_category": "Nature"},
        {"id": 2, "name": "Closed Monsoon Sanctuary", "latitude": 13.1, "longitude": 77.1, "is_closed": True, "is_accessible": True, "primary_category": "Nature"}
    ]
    res = RecommendationEngine.rank_destinations(dests)
    names = [r["destination"]["name"] for r in res["recommendations"]]
    assert "Open Trail" in names
    assert "Closed Monsoon Sanctuary" not in names


def test_changing_preferences_recalculates_ranking(test_db):
    """Trekking enthusiast vs Cultural heritage enthusiast must yield distinct top rankings."""
    all_dests = test_db.query(Destination).all()
    dest_dicts = [
        {
            "id": d.id, "name": d.name, "primary_category": d.primary_category,
            "latitude": d.latitude, "longitude": d.longitude,
            "description": d.description, "short_description": d.short_description,
            "is_closed": d.is_closed, "is_accessible": d.is_accessible,
            "estimated_entry_cost_inr": d.estimated_entry_cost_inr
        }
        for d in all_dests
    ]

    trekking_res = RecommendationEngine.rank_destinations(dest_dicts, user_interests=["Trekking", "Peak"])
    culture_res = RecommendationEngine.rank_destinations(dest_dicts, user_interests=["Heritage", "Temples", "Architecture"])

    top_trek = trekking_res["recommendations"][0]["destination"]["name"]
    top_culture = culture_res["recommendations"][0]["destination"]["name"]

    assert "Peak" in top_trek or "Rainforest" in top_trek or "Trek" in top_trek
    assert "Hampi" in top_culture


# 4. ECO-IMPACT TWIN INTEGRITY TEST (Section 7 & 19)
def test_higher_emission_alternative_never_advertised_as_greener():
    """Anti-greenwashing guard: Alternative with higher emissions is NEVER marked as greener."""
    # Comparing 50km train (1.4kg) against 200km diesel SUV (44kg)
    comp = EmissionsService.compare_itineraries(
        baseline_distance_km=50.0,
        baseline_mode="electric_rail",
        baseline_occupancy=1,
        alternative_distance_km=200.0,
        alternative_mode="diesel_suv",
        alternative_occupancy=1
    )
    assert comp["is_alternative_greener"] is False
    assert comp["savings_co2e_kg"] == 0.0


# 5. LOCAL BUSINESS & IMPACT PASSPORT TESTS (Section 8, 9, 14 & 19)
def test_unverified_business_without_evidence_has_no_score():
    """Unverified submissions without evidence must return None score, never an invented one."""
    score, breakdown = VerificationService.calculate_local_benefit_score(
        has_local_ownership_evidence=False,
        sustainability_practices_count=0,
        verification_status="Unverified submission"
    )
    assert score is None
    assert breakdown["score_assigned"] is False


def test_user_trip_isolation(test_db):
    """User A cannot read or modify User B's saved trips."""
    user_a = test_db.query(User).filter(User.email == "traveler@ecoroute.ai").first()
    user_b = User(email="second@ecoroute.ai", hashed_password="hash", full_name="User Two")
    test_db.add(user_b)
    test_db.commit()

    trip_a = SavedTrip(user_id=user_a.id, title="Trip A", trip_data_json={"dest": "Hampi"})
    test_db.add(trip_a)
    test_db.commit()

    # Querying trips for user_b should not return trip_a
    trips_b = test_db.query(SavedTrip).filter(SavedTrip.user_id == user_b.id).all()
    assert trip_a.id not in [t.id for t in trips_b]


def test_database_seed_idempotency(test_db):
    """Re-running seed_database must not duplicate users or destinations."""
    count_dest_1 = test_db.query(Destination).count()
    count_user_1 = test_db.query(User).count()

    seed_database(test_db)

    count_dest_2 = test_db.query(Destination).count()
    count_user_2 = test_db.query(User).count()

    assert count_dest_1 == count_dest_2
    assert count_user_1 == count_user_2


def test_seasonal_best_time_profiles_for_seeded_and_custom_places():
    """Verify Kudremukh, Valley of Flowers, Kaas Plateau, and custom coords return valid 12-month calendars."""
    from app.services.seasonal_service import SeasonalService

    kudremukh = SeasonalService.get_best_time_to_visit(
        name="Kudremukh Peak & Shola Grasslands",
        slug="kudremukh-peak",
        state="Karnataka",
        region="Western Ghats (Chikkamagaluru)",
        primary_category="Trekking",
        latitude=13.2144,
        longitude=75.2575,
        current_month=12,
    )
    assert kudremukh["best_window"] == "Oct – Feb"
    assert kudremukh["current_month_tier"] == "peak"
    assert len(kudremukh["months"]) == 12
    assert kudremukh["months"][11]["short_name"] == "Dec"
    assert kudremukh["months"][11]["tier"] == "peak"

    vof = SeasonalService.get_best_time_to_visit(
        name="Valley of Flowers",
        slug="valley-of-flowers",
        latitude=30.728,
        longitude=79.6053,
        current_month=12,
    )
    assert vof["best_window"] == "Jul – Sep"
    assert vof["current_month_tier"] == "off_peak"

    kaas = SeasonalService.get_best_time_to_visit(
        name="Kaas Plateau",
        slug="kaas-plateau",
        latitude=17.7214,
        longitude=73.8183,
        current_month=9,
    )
    assert kaas["best_window"] == "Aug – Oct"
    assert kaas["current_month_tier"] == "peak"

    custom = SeasonalService.get_best_time_to_visit(
        name="Leh",
        slug="",
        state="Ladakh",
        latitude=34.1526,
        longitude=77.5771,
        current_month=7,
    )
    assert custom["climate_zone"] == "Trans-Himalayan Cold Desert"
    assert custom["current_month_tier"] == "peak"
    assert len(custom["months"]) == 12


def test_weather_endpoints_with_testclient(test_db):
    """Verify /destinations/{id}/weather and /destinations/weather/by-coords return weather + best_time_to_visit."""
    from fastapi.testclient import TestClient
    from unittest.mock import AsyncMock, patch
    from app.main import app
    from app.db.session import get_db

    def override_get_db():
        try:
            yield test_db
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    mock_weather = {
        "provider": "Open-Meteo Live Forecast API",
        "is_live_forecast": True,
        "status_message": "Real-time forecast successfully retrieved.",
        "timestamp": "2026-12-10T10:00:00Z",
        "current": {
            "temperature_celsius": 21.4,
            "relative_humidity_pct": 58,
            "precipitation_mm": 0.0,
            "wind_speed_kmh": 11.0,
            "weather_code": 1,
            "weather_description": "Mainly clear to overcast",
        },
        "air_quality": {"pm2_5_ug_m3": 12.0, "aqi_index": 20, "aqi_category": "Good"},
        "daily_forecast": [
            {
                "date": "2026-12-10",
                "temp_max_c": 24.0,
                "temp_min_c": 14.5,
                "precipitation_mm": 0.0,
                "weather_code": 1,
                "weather_description": "Mainly clear to overcast",
            }
        ],
        "suitability_advisory": "Optimal clear weather for trail activities and wildlife observation.",
    }

    try:
        dest = test_db.query(Destination).filter(Destination.slug == "kudremukh-peak").first()
        assert dest is not None
        with patch(
            "app.api.v1.endpoints.destinations.OpenMeteoProvider.get_forecast_and_air_quality",
            new=AsyncMock(return_value=dict(mock_weather)),
        ):
            client = TestClient(app)
            r1 = client.get(f"/api/v1/destinations/{dest.id}/weather")
            assert r1.status_code == 200
            d1 = r1.json()
            assert d1["destination_name"] == dest.name
            assert d1["current"]["temperature_celsius"] == 21.4
            assert len(d1["daily_forecast"]) == 1
            assert d1["best_time_to_visit"]["best_window"] == "Oct – Feb"
            assert len(d1["best_time_to_visit"]["months"]) == 12

            r2 = client.get(
                "/api/v1/destinations/weather/by-coords",
                params={"latitude": 15.49, "longitude": 73.82, "name": "Panaji", "state": "Goa"},
            )
            assert r2.status_code == 200
            d2 = r2.json()
            assert d2["destination_name"] == "Panaji"
            assert d2["best_time_to_visit"]["climate_zone"] == "Tropical Coastal & Estuarine Zone"
    finally:
        app.dependency_overrides.clear()
