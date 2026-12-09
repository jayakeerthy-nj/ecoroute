"""SQLAlchemy Database Models for EcoRoute AI."""
from app.db.session import Base
from sqlalchemy import (
    Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text, JSON
)
from sqlalchemy.orm import relationship
from datetime import datetime, timezone


def utc_now():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    is_admin = Column(Boolean, default=False)
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

    preferences = relationship("UserPreference", back_populates="user", uselist=False, cascade="all, delete-orphan")
    saved_trips = relationship("SavedTrip", back_populates="user", cascade="all, delete-orphan")
    impact_actions = relationship("ImpactAction", back_populates="user", cascade="all, delete-orphan")
    feedback = relationship("UserFeedback", back_populates="user", cascade="all, delete-orphan")


class UserPreference(Base):
    __tablename__ = "user_preferences"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    preferred_modes = Column(JSON, default=list)  # ["train", "bus", "carpool_ev"]
    max_budget_inr = Column(Float, nullable=True)
    accessibility_required = Column(Boolean, default=False)
    low_emissions_priority = Column(Float, default=0.30)
    nature_priority = Column(Float, default=0.25)
    culture_priority = Column(Float, default=0.20)
    trekking_priority = Column(Float, default=0.15)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

    user = relationship("User", back_populates="preferences")


class Destination(Base):
    __tablename__ = "destinations"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), unique=True, index=True, nullable=False)
    slug = Column(String(255), unique=True, index=True, nullable=False)
    state = Column(String(100), default="Karnataka", index=True)
    region = Column(String(100), index=True)  # Western Ghats, Coastal Karnataka, Malnad, Deccan
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    description = Column(Text, nullable=False)
    short_description = Column(String(500), nullable=False)
    primary_category = Column(String(100), index=True)  # Nature, Trekking, Wildlife, Cultural heritage, Waterfalls
    estimated_entry_cost_inr = Column(Float, nullable=True)  # Can be None if unknown
    accessibility_features = Column(String(255), default="Standard natural trails")
    is_accessible = Column(Boolean, default=False)
    is_closed = Column(Boolean, default=False)
    closure_reason = Column(String(500), nullable=True)
    coordinates_source = Column(String(255), default="Curated Karnataka Official Manifest / OpenStreetMap")
    verification_status = Column(String(50), default="Curated & Verified")
    
    # Image Attribution
    image_url = Column(String(500), nullable=True)
    image_author = Column(String(255), nullable=True)
    image_license = Column(String(100), nullable=True)
    image_attribution = Column(String(500), nullable=True)

    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

    activities = relationship("Activity", back_populates="destination", cascade="all, delete-orphan")
    data_sources = relationship("DestinationDataSource", back_populates="destination", cascade="all, delete-orphan")
    indicators = relationship("EnvironmentalIndicator", back_populates="destination", cascade="all, delete-orphan")
    biodiversity_records = relationship("BiodiversityRecord", back_populates="destination", cascade="all, delete-orphan")
    businesses = relationship("LocalBusiness", back_populates="destination", cascade="all, delete-orphan")


class Activity(Base):
    __tablename__ = "activities"

    id = Column(Integer, primary_key=True, index=True)
    destination_id = Column(Integer, ForeignKey("destinations.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False)
    activity_type = Column(String(100), index=True)  # trekking, wildlife_safari, photography, heritage_tour, swimming
    suitability_weather = Column(JSON, default=dict)  # e.g., {"max_precip_mm": 5, "max_wind_kmh": 35}
    is_restricted = Column(Boolean, default=False)
    restriction_note = Column(String(255), nullable=True)

    destination = relationship("Destination", back_populates="activities")


class DestinationDataSource(Base):
    __tablename__ = "destination_data_sources"

    id = Column(Integer, primary_key=True, index=True)
    destination_id = Column(Integer, ForeignKey("destinations.id", ondelete="CASCADE"), nullable=False)
    provider_name = Column(String(100), nullable=False)  # GBIF, iNaturalist, Open-Meteo, KFD
    source_url = Column(String(500), nullable=True)
    record_identifier = Column(String(255), nullable=True)
    retrieval_date = Column(DateTime, default=utc_now)
    license_type = Column(String(100), default="CC BY 4.0")
    notes = Column(Text, nullable=True)

    destination = relationship("Destination", back_populates="data_sources")


class EnvironmentalIndicator(Base):
    __tablename__ = "environmental_indicators"

    id = Column(Integer, primary_key=True, index=True)
    destination_id = Column(Integer, ForeignKey("destinations.id", ondelete="CASCADE"), nullable=False)
    indicator_category = Column(String(100), nullable=False)  # Biodiversity Sensitivity, Eco-Corridor, Forest Density
    sensitivity_level = Column(String(50), nullable=False)  # Low, Moderate, High, Critical
    sensitivity_score = Column(Float, nullable=False)  # 0.0 to 1.0 (1.0 = highly sensitive)
    source_dataset = Column(String(255), nullable=False)
    last_verified_date = Column(DateTime, default=utc_now)
    confidence_level = Column(String(50), default="Verified")  # High, Medium, Low
    notes = Column(Text, nullable=True)

    destination = relationship("Destination", back_populates="indicators")


class BiodiversityRecord(Base):
    __tablename__ = "biodiversity_records"

    id = Column(Integer, primary_key=True, index=True)
    destination_id = Column(Integer, ForeignKey("destinations.id", ondelete="CASCADE"), nullable=False)
    provider = Column(String(100), nullable=False)  # GBIF, iNaturalist
    record_id = Column(String(255), nullable=True)
    species_common_name = Column(String(255), nullable=False)
    scientific_name = Column(String(255), nullable=False)
    taxonomic_group = Column(String(100), nullable=True)  # Aves, Mammalia, Amphibia, Plantae
    iucn_category = Column(String(50), default="LC")  # CR, EN, VU, NT, LC
    is_sensitive = Column(Boolean, default=False)
    observation_date = Column(DateTime, nullable=True)
    license = Column(String(100), default="CC BY 4.0")
    confidence_rating = Column(String(50), default="Research Grade")
    generalized_lat = Column(Float, nullable=True)
    generalized_lng = Column(Float, nullable=True)

    destination = relationship("Destination", back_populates="biodiversity_records")


class ProtectedArea(Base):
    __tablename__ = "protected_areas"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), unique=True, nullable=False)
    designation = Column(String(100), nullable=False)  # National Park, Tiger Reserve, Wildlife Sanctuary
    iucn_category = Column(String(50), default="II")
    state = Column(String(100), default="Karnataka")
    polygon_geojson = Column(Text, nullable=False)  # GeoJSON representation for PIP queries
    access_restriction_type = Column(String(100), default="Buffer zone permits required")
    mandatory_rules = Column(Text, nullable=True)
    source_agency = Column(String(255), default="Karnataka Forest Department / Wildlife Institute of India")
    last_verified = Column(DateTime, default=utc_now)


class LocalBusiness(Base):
    __tablename__ = "local_businesses"

    id = Column(Integer, primary_key=True, index=True)
    destination_id = Column(Integer, ForeignKey("destinations.id", ondelete="SET NULL"), nullable=True)
    name = Column(String(255), nullable=False)
    category = Column(String(100), nullable=False)  # homestay, local_guide, water_refill, transport_operator, farm_coop
    address = Column(String(500), nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    contact_phone = Column(String(50), nullable=True)
    website_url = Column(String(500), nullable=True)
    description = Column(Text, nullable=False)
    local_ownership_evidence = Column(Text, nullable=True)
    sustainability_practices = Column(JSON, default=list)  # ["solar_water_heating", "zero_single_use_plastic", "organic_farm_to_table"]
    
    # Verification states: "Unverified submission", "Evidence submitted", "Partner verified", "Official certification verified"
    verification_status = Column(String(50), default="Unverified submission", nullable=False)
    local_benefit_score = Column(Float, nullable=True)  # Only assigned when sufficient evidence
    score_breakdown_json = Column(JSON, nullable=True)
    source = Column(String(255), default="Vetted Field Directory / OSM")
    last_verified_date = Column(DateTime, default=utc_now)

    destination = relationship("Destination", back_populates="businesses")
    evidence_records = relationship("SustainabilityEvidence", back_populates="business", cascade="all, delete-orphan")


class SustainabilityEvidence(Base):
    __tablename__ = "sustainability_evidence"

    id = Column(Integer, primary_key=True, index=True)
    business_id = Column(Integer, ForeignKey("local_businesses.id", ondelete="CASCADE"), nullable=False)
    evidence_type = Column(String(100), nullable=False)  # GST_registration, local_cooperative_certificate, energy_audit
    description = Column(Text, nullable=False)
    file_or_document_ref = Column(String(500), nullable=True)
    verification_status = Column(String(50), default="Submitted")
    submitted_date = Column(DateTime, default=utc_now)
    verified_by = Column(String(255), nullable=True)
    review_notes = Column(Text, nullable=True)

    business = relationship("LocalBusiness", back_populates="evidence_records")


class SavedTrip(Base):
    __tablename__ = "saved_trips"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(255), nullable=False)
    trip_data_json = Column(JSON, nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

    user = relationship("User", back_populates="saved_trips")


class ImpactAction(Base):
    __tablename__ = "impact_actions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    trip_id = Column(Integer, ForeignKey("saved_trips.id", ondelete="SET NULL"), nullable=True)
    action_type = Column(String(100), nullable=False)  # public_transport_journey, bottle_refill, conservation_activity, verified_homestay_stay
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    date = Column(DateTime, default=utc_now)
    # Verification states: "Self-reported", "Evidence submitted", "Partner verified", "Rejected"
    verification_status = Column(String(50), default="Self-reported", nullable=False)
    evidence_reference = Column(String(500), nullable=True)
    estimated_co2_avoided_kg = Column(Float, nullable=True)
    participation_points = Column(Integer, default=10)
    verification_token = Column(String(255), nullable=True)
    verified_at = Column(DateTime, nullable=True)
    source_method = Column(String(100), default="Direct User Entry")

    user = relationship("User", back_populates="impact_actions")


class VerificationToken(Base):
    __tablename__ = "verification_tokens"

    id = Column(Integer, primary_key=True, index=True)
    token = Column(String(255), unique=True, index=True, nullable=False)
    partner_id = Column(String(100), nullable=False)
    action_type = Column(String(100), nullable=False)
    points = Column(Integer, default=50)
    is_used = Column(Boolean, default=False)
    expires_at = Column(DateTime, nullable=False)
    created_at = Column(DateTime, default=utc_now)


class UserFeedback(Base):
    __tablename__ = "user_feedback"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    destination_id = Column(Integer, ForeignKey("destinations.id", ondelete="CASCADE"), nullable=False)
    rating = Column(Integer, nullable=False)
    comment = Column(Text, nullable=True)
    crowd_observation_level = Column(String(50), nullable=True)  # Low, Moderate, High, Severe
    crowd_observation_date = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=utc_now)

    user = relationship("User", back_populates="feedback")


class APICacheRecord(Base):
    __tablename__ = "api_cache_records"

    id = Column(Integer, primary_key=True, index=True)
    cache_key = Column(String(255), unique=True, index=True, nullable=False)
    response_data = Column(JSON, nullable=False)
    expires_at = Column(DateTime, nullable=False)
    created_at = Column(DateTime, default=utc_now)
