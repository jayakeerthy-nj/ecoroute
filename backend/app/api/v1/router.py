"""Consolidated API v1 Router."""
from fastapi import APIRouter
from app.api.v1.endpoints import (
    config, auth, destinations, recommendations, trips, businesses, passport, admin
)

api_router = APIRouter()

api_router.include_router(config.router, tags=["Health & Configuration"])
api_router.include_router(auth.router, prefix="/auth", tags=["Authentication & User"])
api_router.include_router(destinations.router, prefix="/destinations", tags=["Destinations & Environment"])
api_router.include_router(recommendations.router, prefix="/recommendations", tags=["Recommendation Engine & Eco-Twin"])
api_router.include_router(trips.router, tags=["Trips, Routes & Feedback"])
api_router.include_router(businesses.router, prefix="/local-businesses", tags=["Local Business Directory"])
api_router.include_router(passport.router, prefix="/impact", tags=["Proof-of-Impact Passport"])
api_router.include_router(admin.router, prefix="/admin", tags=["Administration & Review"])
