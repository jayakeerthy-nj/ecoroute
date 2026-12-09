"""Pydantic v2 schemas for EcoRoute AI API."""
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, EmailStr, Field
from datetime import datetime


# User & Auth
class UserBase(BaseModel):
    email: EmailStr
    full_name: str


class UserCreate(UserBase):
    password: str = Field(..., min_length=8)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(UserBase):
    id: int
    is_admin: bool
    created_at: datetime

    class Config:
        from_attributes = True


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# User Preferences
class UserPreferenceUpdate(BaseModel):
    preferred_modes: List[str] = Field(default_factory=lambda: ["train", "bus", "carpool_ev"])
    max_budget_inr: Optional[float] = None
    accessibility_required: bool = False
    low_emissions_priority: float = 0.30
    nature_priority: float = 0.25
    culture_priority: float = 0.20
    trekking_priority: float = 0.15


class UserPreferenceOut(UserPreferenceUpdate):
    id: int
    user_id: int
    updated_at: datetime

    class Config:
        from_attributes = True


# Destination & Environmental
class ActivityOut(BaseModel):
    id: int
    name: str
    activity_type: str
    suitability_weather: Dict[str, Any]
    is_restricted: bool
    restriction_note: Optional[str] = None

    class Config:
        from_attributes = True


class DataSourceOut(BaseModel):
    provider_name: str
    source_url: Optional[str] = None
    record_identifier: Optional[str] = None
    retrieval_date: Optional[datetime] = None
    license_type: str
    notes: Optional[str] = None

    class Config:
        from_attributes = True


class EnvironmentalIndicatorOut(BaseModel):
    indicator_category: str
    sensitivity_level: str
    sensitivity_score: float
    source_dataset: str
    confidence_level: str
    last_verified_date: datetime
    notes: Optional[str] = None

    class Config:
        from_attributes = True


class BiodiversityRecordOut(BaseModel):
    provider: str
    record_id: Optional[str] = None
    species_common_name: str
    scientific_name: str
    taxonomic_group: Optional[str] = None
    iucn_category: str
    is_sensitive: bool
    license: str
    confidence_rating: str
    observation_date: Optional[datetime] = None

    class Config:
        from_attributes = True


class DestinationSummary(BaseModel):
    id: int
    name: str
    slug: str
    state: str
    region: str
    latitude: float
    longitude: float
    short_description: str
    primary_category: str
    estimated_entry_cost_inr: Optional[float] = None
    accessibility_features: str
    is_accessible: bool
    is_closed: bool
    closure_reason: Optional[str] = None
    image_url: Optional[str] = None
    image_attribution: Optional[str] = None
    verification_status: str

    class Config:
        from_attributes = True


class DestinationDetail(DestinationSummary):
    description: str
    coordinates_source: str
    image_author: Optional[str] = None
    image_license: Optional[str] = None
    activities: List[ActivityOut] = []
    data_sources: List[DataSourceOut] = []
    indicators: List[EnvironmentalIndicatorOut] = []
    biodiversity_records: List[BiodiversityRecordOut] = []

    class Config:
        from_attributes = True


# Emission Accounting Schemas
class EmissionFactorOut(BaseModel):
    mode: str
    factor_co2e_kg: float
    unit: str  # "kg CO2e / pkm" or "kg CO2e / vkm"
    factor_type: str  # "pkm" or "vkm"
    source: str
    region: str
    version: str
    last_verified: str
    uncertainty_range: str


class LegEstimateRequest(BaseModel):
    origin_name: str
    dest_name: str
    origin_lat: float
    origin_lng: float
    dest_lat: float
    dest_lng: float
    mode: str  # "train", "bus", "carpool_ev", "petrol_car", "diesel_suv", "bicycle"
    occupancy: int = 1
    is_return: bool = False


class LegEstimateResponse(BaseModel):
    origin_name: str
    dest_name: str
    mode: str
    distance_km: float
    distance_source: str  # "OpenRouteService road route" or "Approximate straight-line (Haversine * 1.3 road factor)"
    duration_minutes: int
    emissions_kg_co2e: Optional[float] = None
    is_emission_available: bool
    emission_status_message: str
    factor_used: Optional[str] = None
    factor_type: Optional[str] = None
    occupancy_adjusted: bool
    occupancy_used: int
    is_return: bool
    uncertainty_percentage: float
    assumptions_and_limitations: str
    is_road_network_route: bool = False
    route_coordinates: Optional[List[List[float]]] = None


# Recommendations
class TripPreferenceInput(BaseModel):
    origin_city: str = "Bengaluru"
    origin_lat: float = 12.9716
    origin_lng: float = 77.5946
    travel_dates: Optional[str] = "Next Weekend"
    interests: List[str] = Field(default_factory=lambda: ["Nature", "Trekking"])
    preferred_transport_modes: List[str] = Field(default_factory=lambda: ["train", "bus", "carpool_ev"])
    max_budget_inr: Optional[float] = None
    accessibility_required: bool = False
    
    # Optional Custom Scoring Weights (must sum to 1.0)
    custom_weights: Optional[Dict[str, float]] = None


class RecommendationScoreComponent(BaseModel):
    category: str
    score: float
    weight: float
    contribution: float
    explanation: str


class RecommendationCandidate(BaseModel):
    destination: DestinationSummary
    overall_score: float
    rank: int
    components: List[RecommendationScoreComponent]
    transit_mode: str
    transit_distance_km: float
    transit_emissions_kg_co2e: Optional[float] = None
    transit_duration_minutes: int
    weather_forecast_summary: Optional[str] = None
    biodiversity_sensitivity_level: str
    protected_area_overlap: bool
    protected_area_name: Optional[str] = None
    local_benefit_status: str
    data_confidence: str
    uncertainty_notes: str
    alternative_suggestion: Optional[str] = None


class RecommendationResponse(BaseModel):
    total_candidates_evaluated: int
    eligible_count: int
    excluded_by_hard_constraints: int
    weights_applied: Dict[str, float]
    recommendations: List[RecommendationCandidate]
    methodology_url: str = "/api/v1/config/public"


# Eco-Impact Twin
class ItineraryLegInput(BaseModel):
    origin_name: str
    origin_lat: float
    origin_lng: float
    dest_name: str
    dest_lat: float
    dest_lng: float
    mode: str
    occupancy: int = 1
    is_return: bool = False


class ItineraryComparisonRequest(BaseModel):
    baseline_destination_id: Optional[int] = None
    custom_dest_name: Optional[str] = None
    custom_dest_lat: Optional[float] = None
    custom_dest_lng: Optional[float] = None
    baseline_mode: str = "diesel_suv"
    baseline_occupancy: int = 1
    origin_lat: float = 12.9716
    origin_lng: float = 77.5946
    origin_city: str = "Bengaluru"
    verified_distance_km: Optional[float] = None
    verified_duration_minutes: Optional[int] = None


class ItineraryTwinComparison(BaseModel):
    baseline_destination_name: str
    baseline_mode: str
    baseline_distance_km: float
    baseline_emissions_kg_co2e: Optional[float] = None
    baseline_duration_minutes: int
    
    twin_destination_name: str
    twin_mode: str
    twin_distance_km: float
    twin_emissions_kg_co2e: Optional[float] = None
    twin_duration_minutes: int
    
    emission_reduction_kg_co2e: Optional[float] = None
    reduction_percentage: Optional[float] = None
    is_twin_truly_greener: bool
    twin_rationale: str
    crowd_dispersal_benefit: str
    protected_area_pressure_reduced: bool


# Local Businesses
class LocalBusinessOut(BaseModel):
    id: int
    destination_id: Optional[int] = None
    name: str
    category: str
    address: str
    latitude: float
    longitude: float
    contact_phone: Optional[str] = None
    website_url: Optional[str] = None
    description: str
    local_ownership_evidence: Optional[str] = None
    sustainability_practices: List[str] = []
    verification_status: str
    local_benefit_score: Optional[float] = None
    score_breakdown_json: Optional[Dict[str, Any]] = None
    source: str
    last_verified_date: datetime

    class Config:
        from_attributes = True


# Impact Passport
class ImpactActionCreate(BaseModel):
    trip_id: Optional[int] = None
    action_type: str
    title: str
    description: Optional[str] = None
    evidence_reference: Optional[str] = None
    verification_token: Optional[str] = None


class ImpactActionOut(BaseModel):
    id: int
    user_id: int
    trip_id: Optional[int] = None
    action_type: str
    title: str
    description: Optional[str] = None
    date: datetime
    verification_status: str
    evidence_reference: Optional[str] = None
    estimated_co2_avoided_kg: Optional[float] = None
    participation_points: int
    source_method: str

    class Config:
        from_attributes = True


class TokenVerifyRequest(BaseModel):
    token: str
    action_type: str
    description: Optional[str] = None


# Saved Trips
class SavedTripCreate(BaseModel):
    title: str
    trip_data_json: Dict[str, Any]
    notes: Optional[str] = None


class SavedTripOut(BaseModel):
    id: int
    user_id: int
    title: str
    trip_data_json: Dict[str, Any]
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# User Feedback
class FeedbackCreate(BaseModel):
    destination_id: int
    rating: int = Field(..., ge=1, le=5)
    comment: Optional[str] = None
    crowd_observation_level: Optional[str] = None  # Low, Moderate, High, Severe


class FeedbackOut(FeedbackCreate):
    id: int
    user_id: int
    created_at: datetime

    class Config:
        from_attributes = True


class CopilotQueryRequest(BaseModel):
    prompt: str
    origin_city: Optional[str] = None
    preferred_mode: Optional[str] = None
    duration_days: Optional[int] = None

