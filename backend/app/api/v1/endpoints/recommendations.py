"""Recommendation engine and Eco-Impact Twin endpoints."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.models import Destination
from app.schemas import (
    TripPreferenceInput, RecommendationResponse,
    ItineraryComparisonRequest, ItineraryTwinComparison,
    CopilotQueryRequest
)
from app.services.recommendation_service import RecommendationEngine
from app.services.eco_twin_service import EcoTwinService

router = APIRouter()


@router.post("", response_model=RecommendationResponse)
def get_recommendations(
    prefs: TripPreferenceInput,
    db: Session = Depends(get_db)
):
    """
    Evaluates destinations against hard constraints and weighted scoring attributes:
    - Environmental Impact (30%)
    - Preference Match (25%)
    - Biodiversity Care (15%)
    - Weather Suitability (10%)
    - Local Community Benefit (10%)
    - Affordability (5%)
    - Travel Convenience (5%)
    """
    destinations = db.query(Destination).all()
    if not destinations:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No destinations found in registry. Please seed the database."
        )

    # Convert SQLAlchemy models to dictionaries
    dest_dicts = []
    for d in destinations:
        # Get indicator score if present
        sens_score = 0.40
        sens_level = "Moderate"
        for ind in d.indicators:
            if "Biodiversity" in ind.indicator_category:
                sens_score = ind.sensitivity_score
                sens_level = ind.sensitivity_level
                break

        # Get local benefit score from businesses
        local_benefit_score = 0.70
        if d.businesses:
            valid_scores = [b.local_benefit_score for b in d.businesses if b.local_benefit_score is not None]
            if valid_scores:
                local_benefit_score = sum(valid_scores) / len(valid_scores)

        dest_dicts.append({
            "id": d.id,
            "name": d.name,
            "slug": d.slug,
            "state": d.state,
            "region": d.region,
            "latitude": d.latitude,
            "longitude": d.longitude,
            "short_description": d.short_description,
            "description": d.description,
            "primary_category": d.primary_category,
            "estimated_entry_cost_inr": d.estimated_entry_cost_inr,
            "accessibility_features": d.accessibility_features,
            "is_accessible": d.is_accessible,
            "is_closed": d.is_closed,
            "closure_reason": d.closure_reason,
            "image_url": d.image_url,
            "image_attribution": d.image_attribution,
            "verification_status": d.verification_status,
            "sensitivity_level": sens_level,
            "sensitivity_score": sens_score,
            "local_benefit_score": local_benefit_score,
            "protected_area_overlap": "Buffer" in sens_level or "Core" in sens_level,
            "protected_area_name": "Verified Protected Sanctuary Buffer" if "Buffer" in sens_level else None
        })

    try:
        results = RecommendationEngine.rank_destinations(
            destinations=dest_dicts,
            origin_lat=prefs.origin_lat,
            origin_lng=prefs.origin_lng,
            user_interests=prefs.interests,
            preferred_modes=prefs.preferred_transport_modes,
            max_budget_inr=prefs.max_budget_inr,
            accessibility_required=prefs.accessibility_required,
            custom_weights=prefs.custom_weights
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    return results


@router.post("/compare")
def compare_eco_twin(
    req: ItineraryComparisonRequest,
    db: Session = Depends(get_db)
):
    """
    Constructs and compares an Eco-Impact Twin alternative for the chosen destination.
    """
    if req.custom_dest_name and req.custom_dest_lat is not None and req.custom_dest_lng is not None:
        dest_name = req.custom_dest_name
        dest_slug = req.custom_dest_name.lower().replace(" ", "-")
        dest_lat = req.custom_dest_lat
        dest_lng = req.custom_dest_lng
    elif req.baseline_destination_id is not None:
        dest = db.query(Destination).filter(Destination.id == req.baseline_destination_id).first()
        if not dest:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Baseline destination not found.")
        dest_name = dest.name
        dest_slug = dest.slug
        dest_lat = dest.latitude
        dest_lng = dest.longitude
    else:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Destination ID or custom destination coordinates required.")

    comparison = EcoTwinService.generate_twin_comparison(
        baseline_dest_name=dest_name,
        baseline_slug=dest_slug,
        baseline_lat=dest_lat,
        baseline_lng=dest_lng,
        origin_lat=req.origin_lat,
        origin_lng=req.origin_lng,
        baseline_mode=req.baseline_mode,
        baseline_occupancy=req.baseline_occupancy,
        verified_distance_km=req.verified_distance_km,
        verified_duration_minutes=req.verified_duration_minutes
    )
    return comparison


@router.post("/copilot")
async def copilot_synthesize_trip(
    req: CopilotQueryRequest,
    db: Session = Depends(get_db)
):
    """
    Synthesizes an intelligent low-carbon journey plan from free-form natural language
    or structured parameters using multi-objective environmental AI, live OpenRouteService,
    and Open-Meteo telemetry.
    """
    destinations = db.query(Destination).all()
    if not destinations:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No destinations found in registry."
        )

    dest_dicts = []
    for d in destinations:
        dest_dicts.append({
            "id": d.id,
            "name": d.name,
            "slug": d.slug,
            "state": d.state,
            "region": d.region,
            "latitude": d.latitude,
            "longitude": d.longitude,
            "short_description": d.short_description,
            "description": d.description,
            "primary_category": d.primary_category,
            "activities": [{"name": a.name, "type": a.activity_type} for a in d.activities]
        })

    from app.services.ai_copilot_service import AICopilotService
    plan = await AICopilotService.synthesize_plan(
        prompt=req.prompt,
        destinations_pool=dest_dicts,
        origin_city_override=req.origin_city,
        preferred_mode_override=req.preferred_mode,
        duration_days_override=req.duration_days
    )
    return plan

