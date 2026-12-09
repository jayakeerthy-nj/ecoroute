"""Trip planning, routing estimates, and saved trip endpoints."""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.models import SavedTrip, User, UserFeedback
from app.schemas import (
    LegEstimateRequest, LegEstimateResponse,
    SavedTripCreate, SavedTripOut, FeedbackCreate, FeedbackOut
)
from app.api.v1.endpoints.auth import get_current_user
from app.providers.routing import RoutingProvider
from app.services.emissions_service import EmissionsService

router = APIRouter()


@router.post("/routes/estimate", response_model=LegEstimateResponse)
async def estimate_route_leg(req: LegEstimateRequest):
    """
    Estimates distance, duration, and carbon emissions for a single journey leg.
    Enforces pkm vs vkm occupancy rules and return trip safeguards.
    """
    route_info = await RoutingProvider.estimate_route(
        origin_lat=req.origin_lat,
        origin_lng=req.origin_lng,
        dest_lat=req.dest_lat,
        dest_lng=req.dest_lng,
        mode=req.mode
    )

    calc_res = EmissionsService.calculate_leg_emissions(
        distance_km=route_info["distance_km"],
        mode=req.mode,
        occupancy=req.occupancy,
        is_return=req.is_return
    )

    return {
        "origin_name": req.origin_name,
        "dest_name": req.dest_name,
        "mode": req.mode,
        "distance_km": route_info["distance_km"] * (2.0 if req.is_return else 1.0),
        "distance_source": route_info["distance_source"],
        "duration_minutes": route_info["duration_minutes"] * (2 if req.is_return else 1),
        "emissions_kg_co2e": calc_res.emissions_kg_co2e,
        "is_emission_available": calc_res.is_available,
        "emission_status_message": calc_res.status_message,
        "factor_used": calc_res.factor_used,
        "factor_type": calc_res.factor_type,
        "occupancy_adjusted": calc_res.occupancy_adjusted,
        "occupancy_used": calc_res.occupancy_used,
        "is_return": req.is_return,
        "uncertainty_percentage": 10.0,
        "assumptions_and_limitations": f"{calc_res.assumptions}. {calc_res.limitations}",
        "is_road_network_route": route_info.get("is_road_network_route", False),
        "route_coordinates": route_info.get("route_coordinates", [])
    }


# Saved Trips CRUD
@router.get("/trips", response_model=List[SavedTripOut])
def get_user_trips(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Returns saved trips belonging to the authenticated user."""
    return db.query(SavedTrip).filter(SavedTrip.user_id == current_user.id).all()


@router.post("/trips", response_model=SavedTripOut, status_code=status.HTTP_201_CREATED)
def save_trip(
    trip_in: SavedTripCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Saves a planned trip or Eco-Twin itinerary for the user."""
    trip = SavedTrip(
        user_id=current_user.id,
        title=trip_in.title,
        trip_data_json=trip_in.trip_data_json,
        notes=trip_in.notes
    )
    db.add(trip)
    db.commit()
    db.refresh(trip)
    return trip


@router.get("/trips/{trip_id}", response_model=SavedTripOut)
def get_trip(
    trip_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    trip = db.query(SavedTrip).filter(SavedTrip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Trip not found.")
    
    # Ownership authorization check
    if trip.user_id != current_user.id and not current_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: You do not have permission to view this trip."
        )
    return trip


@router.put("/trips/{trip_id}", response_model=SavedTripOut)
def update_trip(
    trip_id: int,
    trip_in: SavedTripCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    trip = db.query(SavedTrip).filter(SavedTrip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Trip not found.")
    
    if trip.user_id != current_user.id and not current_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: You cannot edit another user's trip."
        )

    trip.title = trip_in.title
    trip.trip_data_json = trip_in.trip_data_json
    trip.notes = trip_in.notes
    db.commit()
    db.refresh(trip)
    return trip


@router.delete("/trips/{trip_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_trip(
    trip_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    trip = db.query(SavedTrip).filter(SavedTrip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Trip not found.")
    
    if trip.user_id != current_user.id and not current_user.is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    db.delete(trip)
    db.commit()
    return None


@router.post("/feedback", response_model=FeedbackOut, status_code=status.HTTP_201_CREATED)
def submit_feedback(
    fb_in: FeedbackCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Allows travellers to report ratings and consent-based crowd observations."""
    feedback = UserFeedback(
        user_id=current_user.id,
        destination_id=fb_in.destination_id,
        rating=fb_in.rating,
        comment=fb_in.comment,
        crowd_observation_level=fb_in.crowd_observation_level
    )
    db.add(feedback)
    db.commit()
    db.refresh(feedback)
    return feedback
