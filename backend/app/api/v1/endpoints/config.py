"""Public configuration and health status endpoints."""
from fastapi import APIRouter
from app.core.config import settings
from app.services.emissions_service import EmissionsService

router = APIRouter()


@router.get("/health", summary="Service Health Check")
def health_check():
    return {
        "status": "healthy",
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "environment": settings.APP_ENV
    }


@router.get("/config/public", summary="Public Configuration & Methodology")
def public_config():
    """
    Returns public application parameters, active provider adapters,
    and verified emission factors registry without leaking private keys.
    """
    cfg = settings.get_public_config()
    cfg["verified_emission_factors"] = EmissionsService.list_factors()
    return cfg
