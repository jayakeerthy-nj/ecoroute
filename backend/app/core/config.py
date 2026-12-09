"""Centralized Configuration for EcoRoute AI."""
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "EcoRoute AI"
    APP_VERSION: str = "1.0.0"
    APP_ENV: str = "development"
    API_V1_PREFIX: str = "/api/v1"
    
    # Frontend CORS
    FRONTEND_ORIGIN: str = "http://localhost:5173"
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000"
    ]
    
    # Database
    DATABASE_URL: str = "sqlite:///./ecoroute_dev.db"
    
    # Security & JWT
    JWT_SECRET_KEY: str = "ecoroute-dev-secret-key-32-bytes-minimum-security-required"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    ALGORITHM: str = "HS256"
    
    # External APIs
    OPEN_METEO_BASE_URL: str = "https://api.open-meteo.com/v1"
    OPEN_METEO_AIR_QUALITY_URL: str = "https://air-quality-api.open-meteo.com/v1"
    WEATHER_CACHE_TTL_SECONDS: int = 3600
    
    OPENROUTESERVICE_API_KEY: str = ""
    ROUTE_CACHE_TTL_SECONDS: int = 86400
    
    OVERPASS_API_URL: str = "https://overpass-api.de/api/interpreter"
    OSM_CACHE_TTL_SECONDS: int = 86400
    
    GBIF_BASE_URL: str = "https://api.gbif.org/v1"
    BIODIVERSITY_CACHE_TTL_SECONDS: int = 86400
    
    INATURALIST_BASE_URL: str = "https://api.inaturalist.org/v1"
    
    # Google Gemini AI Integration
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3.5-flash-lite"
    
    CACHE_ENABLED: bool = True

    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        extra="ignore"
    )

    def get_public_config(self) -> dict:
        """Returns safe public configuration without any secrets."""
        return {
            "app_name": self.APP_NAME,
            "version": self.APP_VERSION,
            "environment": self.APP_ENV,
            "api_prefix": self.API_V1_PREFIX,
            "features": {
                "weather_integration": "open-meteo (live free API)",
                "biodiversity_guard": "GBIF + iNaturalist + Karnataka Protected Areas PIP",
                "routing_provider": "OpenRouteService" if self.OPENROUTESERVICE_API_KEY else "Haversine + Empirical Road Distance Fallback",
                "openstreetmap_directory": "Overpass API (free)",
                "eco_twin_engine": "Active",
                "proof_of_impact_passport": "Active"
            },
            "cache_ttl": {
                "weather": self.WEATHER_CACHE_TTL_SECONDS,
                "biodiversity": self.BIODIVERSITY_CACHE_TTL_SECONDS,
                "routing": self.ROUTE_CACHE_TTL_SECONDS
            }
        }


settings = Settings()
