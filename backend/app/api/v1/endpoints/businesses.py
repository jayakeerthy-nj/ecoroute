"""Local Benefit and Responsible Business Directory endpoints."""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.models import LocalBusiness
from app.schemas import LocalBusinessOut
from app.providers.osm_overpass import OverpassProvider

router = APIRouter()


@router.get("", response_model=List[LocalBusinessOut])
def list_businesses(
    destination_id: Optional[int] = Query(None),
    category: Optional[str] = Query(None),
    verified_only: bool = Query(False),
    db: Session = Depends(get_db)
):
    q = db.query(LocalBusiness)
    if destination_id:
        q = q.filter(LocalBusiness.destination_id == destination_id)
    if category:
        q = q.filter(LocalBusiness.category == category)
    if verified_only:
        q = q.filter(LocalBusiness.verification_status.in_(["Partner verified", "Official certification verified"]))
    return q.all()


@router.get("/{business_id}", response_model=LocalBusinessOut)
def get_business(business_id: int, db: Session = Depends(get_db)):
    biz = db.query(LocalBusiness).filter(LocalBusiness.id == business_id).first()
    if not biz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Business not found.")
    return biz


@router.get("/amenities/osm")
async def get_osm_sustainable_amenities(
    latitude: float = Query(...),
    longitude: float = Query(...),
    radius_meters: int = Query(15000, ge=1000, le=50000)
):
    """Retrieves verified public drinking water refills, bicycle rentals, and viewpoints from OSM."""
    amenities = await OverpassProvider.find_sustainable_amenities(
        lat=latitude,
        lng=longitude,
        radius_meters=radius_meters
    )
    return {
        "latitude": latitude,
        "longitude": longitude,
        "radius_meters": radius_meters,
        "amenities_count": len(amenities),
        "amenities": amenities
    }
