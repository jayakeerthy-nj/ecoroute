"""Destination discovery, environmental guard, and weather endpoints."""
import asyncio
from typing import List, Optional, Dict, Any
import httpx
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.models import Destination
from app.schemas import DestinationSummary, DestinationDetail
from app.services.biodiversity_service import BiodiversityService
from app.services.seasonal_service import SeasonalService
from app.services.ai_copilot_service import INDIAN_ORIGIN_HUBS
from app.providers.open_meteo import OpenMeteoProvider

router = APIRouter()

_PLACE_SEARCH_CACHE: Dict[str, List[Dict[str, Any]]] = {}

INDIA_FALLBACK_PLACES = [
    ("Yelahanka", "Karnataka", 13.1007, 77.5963),
    ("Yeshwantpur", "Karnataka", 13.0285, 77.5409),
    ("Whitefield", "Karnataka", 12.9698, 77.7500),
    ("Electronic City", "Karnataka", 12.8399, 77.6770),
    ("Kempegowda International Airport", "Karnataka", 13.1986, 77.7066),
    ("Madikeri", "Karnataka", 12.4244, 75.7382),
    ("Kushalnagar", "Karnataka", 12.4602, 75.9598),
    ("Virajpet", "Karnataka", 12.1945, 75.8037),
    ("Mangaluru", "Karnataka", 12.9141, 74.8560),
    ("Udupi", "Karnataka", 13.3409, 74.7421),
    ("Manipal", "Karnataka", 13.3525, 74.7868),
    ("Mysuru", "Karnataka", 12.2958, 76.6394),
    ("Ramanagara", "Karnataka", 12.7150, 77.2812),
    ("Channapatna", "Karnataka", 12.6518, 77.2067),
    ("Maddur", "Karnataka", 12.5844, 77.0439),
    ("Mandya", "Karnataka", 12.5218, 76.8951),
    ("Srirangapatna", "Karnataka", 12.4181, 76.6947),
    ("Hassan", "Karnataka", 13.0033, 76.1004),
    ("Sakleshpur", "Karnataka", 12.9442, 75.7866),
    ("Chikkamagaluru", "Karnataka", 13.3161, 75.7720),
    ("Shivamogga", "Karnataka", 13.9299, 75.5681),
    ("Tumakuru", "Karnataka", 13.3379, 77.1173),
    ("Chitradurga", "Karnataka", 14.2251, 76.3980),
    ("Davanagere", "Karnataka", 14.4644, 75.9218),
    ("Hubballi", "Karnataka", 15.3647, 75.1240),
    ("Belagavi", "Karnataka", 15.8497, 74.4977),
    ("Hosapete", "Karnataka", 15.2689, 76.3909),
    ("Karwar", "Karnataka", 14.8136, 74.1297),
    ("Dandeli", "Karnataka", 15.2361, 74.6173),
    ("Nandi Hills", "Karnataka", 13.3702, 77.6835),
    ("Panaji", "Goa", 15.4909, 73.8278),
    ("Madgaon", "Goa", 15.2832, 73.9862),
    ("Munnar", "Kerala", 10.0889, 77.0595),
    ("Thekkady", "Kerala", 9.6031, 77.1615),
    ("Kochi", "Kerala", 9.9816, 76.2999),
    ("Kozhikode", "Kerala", 11.2588, 75.7804),
    ("Thiruvananthapuram", "Kerala", 8.5241, 76.9366),
    ("Varkala", "Kerala", 8.7379, 76.7163),
    ("Kodaikanal", "Tamil Nadu", 10.2381, 77.4892),
    ("Coimbatore", "Tamil Nadu", 11.0168, 76.9558),
    ("Madurai", "Tamil Nadu", 9.9252, 78.1198),
    ("Puducherry", "Puducherry", 11.9416, 79.8083),
    ("Rameswaram", "Tamil Nadu", 9.2876, 79.3129),
    ("Kanyakumari", "Tamil Nadu", 8.0883, 77.5385),
    ("Lonavala", "Maharashtra", 18.7557, 73.4091),
    ("Mahabaleshwar", "Maharashtra", 17.9307, 73.6477),
    ("Satara", "Maharashtra", 17.6805, 74.0183),
    ("Nashik", "Maharashtra", 19.9975, 73.7898),
    ("Nagpur", "Maharashtra", 21.1458, 79.0882),
    ("Thane", "Maharashtra", 19.2183, 72.9781),
    ("Navi Mumbai", "Maharashtra", 19.0330, 73.0297),
    ("Udaipur", "Rajasthan", 24.5854, 73.7125),
    ("Jodhpur", "Rajasthan", 26.2389, 73.0243),
    ("Jaisalmer", "Rajasthan", 26.9157, 70.9083),
    ("Mount Abu", "Rajasthan", 24.5926, 72.7156),
    ("Shimla", "Himachal Pradesh", 31.1048, 77.1734),
    ("Manali", "Himachal Pradesh", 32.2432, 77.1892),
    ("Dharamshala", "Himachal Pradesh", 32.2190, 76.3234),
    ("Kasol", "Himachal Pradesh", 32.0100, 77.3150),
    ("Leh", "Ladakh", 34.1526, 77.5771),
    ("Srinagar", "Jammu & Kashmir", 34.0837, 74.7973),
    ("Rishikesh", "Uttarakhand", 30.0869, 78.2676),
    ("Haridwar", "Uttarakhand", 29.9457, 78.1642),
    ("Nainital", "Uttarakhand", 29.3919, 79.4542),
    ("Dehradun", "Uttarakhand", 30.3165, 78.0322),
    ("Mussoorie", "Uttarakhand", 30.4598, 78.0644),
    ("Varanasi", "Uttar Pradesh", 25.3176, 82.9739),
    ("Agra", "Uttar Pradesh", 27.1767, 78.0081),
    ("Lucknow", "Uttar Pradesh", 26.8467, 80.9462),
    ("Noida", "Uttar Pradesh", 28.5355, 77.3910),
    ("Gurugram", "Haryana", 28.4595, 77.0266),
    ("Darjeeling", "West Bengal", 27.0410, 88.2663),
    ("Siliguri", "West Bengal", 26.7271, 88.3953),
    ("Gangtok", "Sikkim", 27.3389, 88.6065),
    ("Bhubaneswar", "Odisha", 20.2961, 85.8245),
    ("Puri", "Odisha", 19.8135, 85.8312),
    ("Shillong", "Meghalaya", 25.5788, 91.8933),
    ("Cherrapunji", "Meghalaya", 25.2702, 91.7323),
    ("Tawang", "Arunachal Pradesh", 27.5861, 91.8594),
    ("Ziro", "Arunachal Pradesh", 27.5449, 93.8197),
    ("Port Blair", "Andaman & Nicobar Islands", 11.6234, 92.7265),
]


@router.get("", response_model=List[DestinationSummary])
def list_destinations(
    query: Optional[str] = Query(None, description="Search by name, state, region, or description"),
    category: Optional[str] = Query(None, description="Category filter (Nature, Trekking, Wildlife, etc.)"),
    region: Optional[str] = Query(None, description="Region filter"),
    accessible_only: bool = Query(False, description="Filter for gentle gradient / wheelchair accessibility"),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db)
):
    q = db.query(Destination)

    if query:
        search_pattern = f"%{query}%"
        q = q.filter(
            (Destination.name.ilike(search_pattern)) |
            (Destination.state.ilike(search_pattern)) |
            (Destination.region.ilike(search_pattern)) |
            (Destination.primary_category.ilike(search_pattern)) |
            (Destination.short_description.ilike(search_pattern))
        )

    if category:
        q = q.filter(Destination.primary_category.ilike(f"%{category}%"))

    if region:
        q = q.filter(Destination.region.ilike(f"%{region}%"))

    if accessible_only:
        q = q.filter(Destination.is_accessible == True)

    destinations = q.offset(skip).limit(limit).all()
    return destinations


@router.get("/places/search")
async def search_places(
    q: str = Query(..., min_length=2, description="Search Indian cities, hubs, or eco-destinations"),
    db: Session = Depends(get_db)
):
    """
    Unified Indian place autocomplete across:
    1. Major Indian transit hubs
    2. Verified EcoRoute destinations in the database
    3. Curated pan-India cities/towns gazetteer
    4. Live Open-Meteo Geocoding + Komoot Photon (OSM) + Nominatim India fallback
    """
    q_clean = q.strip()
    q_lower = q_clean.lower()
    results = []
    seen_names = set()

    def add_result(item: Dict[str, Any]):
        key = item["name"].strip().lower()
        if key not in seen_names:
            seen_names.add(key)
            results.append(item)

    # 1. Local Indian transit hubs
    for hub in INDIAN_ORIGIN_HUBS.values():
        if q_lower in hub["name"].lower() or q_lower in hub["state"].lower():
            add_result({
                "name": hub["name"],
                "subtitle": f"{hub['state']} · Transit Hub",
                "lat": hub["lat"],
                "lng": hub["lng"],
                "source": "hub",
                "destination_id": None
            })

    # 2. Local EcoRoute destinations
    pattern = f"%{q_clean}%"
    db_matches = db.query(Destination).filter(
        (Destination.name.ilike(pattern)) |
        (Destination.state.ilike(pattern)) |
        (Destination.region.ilike(pattern))
    ).limit(8).all()
    for d in db_matches:
        add_result({
            "name": d.name,
            "subtitle": f"{d.state} · {d.primary_category}",
            "lat": d.latitude,
            "lng": d.longitude,
            "source": "destination",
            "destination_id": d.id
        })

    # 3. Curated Pan-India Gazetteer
    for name, state, lat, lng in INDIA_FALLBACK_PLACES:
        if q_lower in name.lower() or q_lower in state.lower():
            add_result({
                "name": name,
                "subtitle": f"{state} · India",
                "lat": lat,
                "lng": lng,
                "source": "osm",
                "destination_id": None
            })

    # 4. Live Multi-Provider Geocoding (Open-Meteo + Photon + Nominatim fallback)
    if q_lower in _PLACE_SEARCH_CACHE:
        for cached_item in _PLACE_SEARCH_CACHE[q_lower]:
            add_result(cached_item)
        return results[:12]

    remote_hits: List[Dict[str, Any]] = []
    if len(results) < 10:
        async with httpx.AsyncClient(timeout=3.5) as client:
            om_task = client.get(
                "https://geocoding-api.open-meteo.com/v1/search",
                params={"name": q_clean, "count": 8, "language": "en", "format": "json", "countryCode": "IN"},
            )
            photon_task = client.get(
                "https://photon.komoot.io/api/",
                params={"q": q_clean, "lat": 21.8, "lon": 78.9, "limit": 8, "lang": "en"},
            )
            om_resp, photon_resp = await asyncio.gather(om_task, photon_task, return_exceptions=True)

            if isinstance(om_resp, httpx.Response) and om_resp.status_code == 200:
                for item in om_resp.json().get("results") or []:
                    if item.get("country_code") and item["country_code"] != "IN":
                        continue
                    state = item.get("admin1") or item.get("admin2") or "India"
                    name = item.get("name", "").strip()
                    if name:
                        hit = {
                            "name": name,
                            "subtitle": f"{item['admin2']}, {state}" if item.get("admin2") and item["admin2"] != name else f"{state} · India",
                            "lat": float(item["latitude"]),
                            "lng": float(item["longitude"]),
                            "source": "osm",
                            "destination_id": None
                        }
                        remote_hits.append(hit)
                        add_result(hit)

            if isinstance(photon_resp, httpx.Response) and photon_resp.status_code == 200:
                for feat in photon_resp.json().get("features") or []:
                    props = feat.get("properties") or {}
                    coords = (feat.get("geometry") or {}).get("coordinates") or []
                    if props.get("countrycode") and props["countrycode"] != "IN":
                        continue
                    if len(coords) < 2:
                        continue
                    name = (props.get("name") or props.get("city") or props.get("town") or props.get("village") or "").strip()
                    if not name:
                        continue
                    state = props.get("state") or props.get("county") or "India"
                    hit = {
                        "name": name,
                        "subtitle": f"{props['city']}, {state}" if props.get("city") and props["city"] != name else f"{state} · India",
                        "lat": float(coords[1]),
                        "lng": float(coords[0]),
                        "source": "osm",
                        "destination_id": None
                    }
                    remote_hits.append(hit)
                    add_result(hit)

            if len(results) < 6:
                try:
                    nom_resp = await client.get(
                        "https://nominatim.openstreetmap.org/search",
                        params={"q": q_clean, "countrycodes": "in", "format": "json", "limit": 6, "addressdetails": 1},
                        headers={"User-Agent": "EcoRouteAI/1.0"}
                    )
                    if nom_resp.status_code == 200:
                        for item in nom_resp.json():
                            display = item.get("display_name", "")
                            short_name = display.split(",")[0].strip() if display else q_clean
                            addr = item.get("address", {})
                            state = addr.get("state") or addr.get("country", "India")
                            hit = {
                                "name": short_name,
                                "subtitle": f"{state} · India",
                                "lat": float(item["lat"]),
                                "lng": float(item["lon"]),
                                "source": "osm",
                                "destination_id": None
                            }
                            remote_hits.append(hit)
                            add_result(hit)
                except Exception:
                    pass

        if remote_hits:
            _PLACE_SEARCH_CACHE[q_lower] = remote_hits

    return results[:12]


@router.get("/weather/by-coords")
async def get_weather_by_coords(
    latitude: float = Query(..., ge=-90, le=90),
    longitude: float = Query(..., ge=-180, le=180),
    name: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    region: Optional[str] = Query(None),
    state: Optional[str] = Query(None),
):
    """
    Retrieves real-time weather forecasts, air quality, and best-time-to-visit
    seasonal guidance for any coordinate pair (including custom geocoded places).
    """
    weather_report = await OpenMeteoProvider.get_forecast_and_air_quality(
        latitude=latitude,
        longitude=longitude
    )
    place_name = name or "Selected Destination"
    weather_report["destination_name"] = place_name
    weather_report["best_time_to_visit"] = SeasonalService.get_best_time_to_visit(
        name=place_name,
        slug="",
        state=state or "",
        region=region or "",
        primary_category=category or "",
        latitude=latitude,
        longitude=longitude,
        weather_report=weather_report,
    )
    return weather_report


@router.get("/search", response_model=List[DestinationSummary])
def search_destinations(
    q: str = Query(..., min_length=2),
    db: Session = Depends(get_db)
):
    pattern = f"%{q}%"
    results = db.query(Destination).filter(
        (Destination.name.ilike(pattern)) |
        (Destination.region.ilike(pattern)) |
        (Destination.short_description.ilike(pattern))
    ).limit(10).all()
    return results


@router.get("/{destination_id}", response_model=DestinationDetail)
def get_destination(destination_id: int, db: Session = Depends(get_db)):
    dest = db.query(Destination).filter(Destination.id == destination_id).first()
    if not dest:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Destination not found.")
    return dest


@router.get("/{destination_id}/environment")
def get_destination_environment(destination_id: int, db: Session = Depends(get_db)):
    """
    Returns the comprehensive environmental context panel:
    - Protected area Point-in-Polygon overlap
    - Sensitivity levels
    - Legal restrictions vs cautionary advisories
    - Masked/fuzzed biodiversity observation records
    """
    dest = db.query(Destination).filter(Destination.id == destination_id).first()
    if not dest:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Destination not found.")

    bio_records = [
        {
            "provider": b.provider,
            "species_common_name": b.species_common_name,
            "scientific_name": b.scientific_name,
            "taxonomic_group": b.taxonomic_group,
            "iucn_category": b.iucn_category,
            "is_sensitive": b.is_sensitive,
            "observation_date": b.observation_date.isoformat() if b.observation_date else None,
            "license": b.license,
            "confidence_rating": b.confidence_rating
        }
        for b in dest.biodiversity_records
    ]

    panel = BiodiversityService.get_destination_context_panel(
        destination_name=dest.name,
        lat=dest.latitude,
        lng=dest.longitude,
        primary_category=dest.primary_category,
        known_biodiversity_records=bio_records
    )
    return panel


@router.get("/{destination_id}/weather")
async def get_destination_weather(destination_id: int, db: Session = Depends(get_db)):
    """
    Retrieves real-time weather forecasts, air quality, and best-time-to-visit guidance.
    """
    dest = db.query(Destination).filter(Destination.id == destination_id).first()
    if not dest:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Destination not found.")

    weather_report = await OpenMeteoProvider.get_forecast_and_air_quality(
        latitude=dest.latitude,
        longitude=dest.longitude
    )
    weather_report["destination_name"] = dest.name
    weather_report["best_time_to_visit"] = SeasonalService.get_best_time_to_visit(
        name=dest.name,
        slug=dest.slug,
        state=dest.state,
        region=dest.region,
        primary_category=dest.primary_category,
        latitude=dest.latitude,
        longitude=dest.longitude,
        weather_report=weather_report,
    )
    return weather_report
