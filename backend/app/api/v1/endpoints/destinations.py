"""Destination discovery, environmental guard, and weather endpoints."""
from typing import List, Optional
import httpx
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.models import Destination
from app.schemas import DestinationSummary, DestinationDetail
from app.services.biodiversity_service import BiodiversityService
from app.services.ai_copilot_service import INDIAN_ORIGIN_HUBS
from app.providers.open_meteo import OpenMeteoProvider

router = APIRouter()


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
    Google Maps / MakeMyTrip-style unified place autocomplete across:
    1. Major Indian transit hubs
    2. Verified EcoRoute destinations in the database
    3. Live OpenStreetMap Nominatim geocoding (India)
    """
    q_clean = q.strip()
    q_lower = q_clean.lower()
    results = []
    seen_names = set()

    # 1. Local Indian transit hubs
    for hub in INDIAN_ORIGIN_HUBS.values():
        if q_lower in hub["name"].lower() or q_lower in hub["state"].lower():
            results.append({
                "name": hub["name"],
                "subtitle": f"{hub['state']} · Transit Hub",
                "lat": hub["lat"],
                "lng": hub["lng"],
                "source": "hub",
                "destination_id": None
            })
            seen_names.add(hub["name"].lower())

    # 2. Local EcoRoute destinations
    pattern = f"%{q_clean}%"
    db_matches = db.query(Destination).filter(
        (Destination.name.ilike(pattern)) |
        (Destination.state.ilike(pattern)) |
        (Destination.region.ilike(pattern))
    ).limit(8).all()
    for d in db_matches:
        results.append({
            "name": d.name,
            "subtitle": f"{d.state} · {d.primary_category}",
            "lat": d.latitude,
            "lng": d.longitude,
            "source": "destination",
            "destination_id": d.id
        })
        seen_names.add(d.name.lower())

    # 3. Live OSM Nominatim India geocoding for any city/town/landmark
    if len(results) < 8:
        try:
            async with httpx.AsyncClient(timeout=3.5) as client:
                resp = await client.get(
                    "https://nominatim.openstreetmap.org/search",
                    params={
                        "q": q_clean,
                        "countrycodes": "in",
                        "format": "json",
                        "limit": 6,
                        "addressdetails": 1
                    },
                    headers={"User-Agent": "EcoRouteAI/1.0 (https://ecoroute.in)"}
                )
                if resp.status_code == 200:
                    for item in resp.json():
                        display = item.get("display_name", "")
                        short_name = display.split(",")[0].strip() if display else q_clean
                        if short_name.lower() in seen_names:
                            continue
                        addr = item.get("address", {})
                        state = addr.get("state") or addr.get("country", "India")
                        results.append({
                            "name": short_name,
                            "subtitle": f"{state} · India",
                            "lat": float(item["lat"]),
                            "lng": float(item["lon"]),
                            "source": "osm",
                            "destination_id": None
                        })
                        seen_names.add(short_name.lower())
        except Exception:
            pass

    return results[:10]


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
    Retrieves real-time weather forecasts and air quality from Open-Meteo.
    """
    dest = db.query(Destination).filter(Destination.id == destination_id).first()
    if not dest:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Destination not found.")

    weather_report = await OpenMeteoProvider.get_forecast_and_air_quality(
        latitude=dest.latitude,
        longitude=dest.longitude
    )
    weather_report["destination_name"] = dest.name
    return weather_report
