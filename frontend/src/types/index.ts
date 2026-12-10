export interface DestinationSummary {
  id: number;
  name: string;
  slug: string;
  state: string;
  region: string;
  latitude: float;
  longitude: float;
  short_description: string;
  primary_category: string;
  estimated_entry_cost_inr: number | null;
  accessibility_features: string;
  is_accessible: boolean;
  is_closed: boolean;
  closure_reason: string | null;
  image_url: string | null;
  image_attribution: string | null;
  verification_status: string;
}

export type float = number;

export interface Activity {
  id: number;
  name: string;
  activity_type: string;
  suitability_weather: Record<string, any>;
  is_restricted: boolean;
  restriction_note?: string;
}

export interface DataSource {
  provider_name: string;
  source_url?: string;
  record_identifier?: string;
  license_type: string;
  notes?: string;
}

export interface EnvironmentalIndicator {
  indicator_category: string;
  sensitivity_level: string;
  sensitivity_score: number;
  source_dataset: string;
  confidence_level: string;
  last_verified_date: string;
  notes?: string;
}

export interface BiodiversityRecord {
  provider: string;
  species_common_name: string;
  scientific_name: string;
  taxonomic_group?: string;
  iucn_category: string;
  is_sensitive: boolean;
  license: string;
  confidence_rating: string;
  observation_date?: string;
  generalized_lat?: number;
  generalized_lng?: number;
  coordinate_protection?: string;
}

export interface DestinationDetail extends DestinationSummary {
  description: string;
  coordinates_source: string;
  image_author?: string;
  image_license?: string;
  activities: Activity[];
  data_sources: DataSource[];
  indicators: EnvironmentalIndicator[];
  biodiversity_records: BiodiversityRecord[];
}

export interface DestinationContextPanel {
  destination_name: string;
  coordinates: { latitude: number; longitude: number };
  protected_area_overlap: {
    verified: boolean;
    area_name: string;
    designation: string;
    authority: string;
  };
  sensitivity_assessment: {
    level: string;
    score_0_to_1: number;
    rationale: string;
  };
  warnings_and_advisories: {
    mandatory_legal_restrictions: string[];
    cautionary_recommendations: string[];
  };
  biodiversity_records_sample: BiodiversityRecord[];
  data_provenance: {
    protected_areas_source: string;
    occurrence_provider: string;
    last_verified: string;
    confidence_limitations: string;
  };
}

export interface ScoreComponent {
  category: string;
  score: number;
  weight: number;
  contribution: number;
  explanation: string;
}

export interface RecommendationCandidate {
  destination: DestinationSummary;
  overall_score: number;
  rank: number;
  components: ScoreComponent[];
  transit_mode: string;
  transit_distance_km: number;
  transit_emissions_kg_co2e: number | null;
  transit_duration_minutes: number;
  weather_forecast_summary?: string;
  biodiversity_sensitivity_level: string;
  protected_area_overlap: boolean;
  protected_area_name?: string;
  local_benefit_status: string;
  data_confidence: string;
  uncertainty_notes: string;
  alternative_suggestion?: string;
}

export interface RecommendationResponse {
  total_candidates_evaluated: number;
  eligible_count: number;
  excluded_by_hard_constraints: number;
  weights_applied: Record<string, number>;
  recommendations: RecommendationCandidate[];
  methodology_url: string;
}

export interface ItineraryLegEstimate {
  origin_name: string;
  dest_name: string;
  mode: string;
  distance_km: number;
  distance_source: string;
  duration_minutes: number;
  emissions_kg_co2e: number | null;
  is_emission_available: boolean;
  emission_status_message: string;
  factor_used: string | null;
  factor_type: string | null;
  occupancy_adjusted: boolean;
  occupancy_used: number;
  is_return: boolean;
  uncertainty_percentage: number;
  assumptions_and_limitations: string;
  is_road_network_route?: boolean;
  route_coordinates?: number[][];
}

export interface ItineraryTwinComparison {
  baseline: {
    destination_name: string;
    mode: string;
    distance_km: number;
    duration_minutes: number;
    emissions_kg_co2e: number | null;
    total_group_emissions_kg_co2e?: number | null;
    occupancy_used?: number;
    occupancy_adjusted?: boolean;
    factor_type?: string | null;
    factor_used: string | null;
    status_message: string;
  };
  twin: {
    destination_name: string;
    mode: string;
    distance_km: number;
    duration_minutes: number;
    emissions_kg_co2e: number | null;
    total_group_emissions_kg_co2e?: number | null;
    occupancy_used?: number;
    occupancy_adjusted?: boolean;
    factor_type?: string | null;
    factor_used: string | null;
    status_message: string;
  };
  comparison: {
    is_twin_truly_greener: boolean;
    emissions_saved_kg_co2e: number | null;
    reduction_percentage: number | null;
    twin_rationale: string;
    crowd_dispersal_benefit: string;
    activity_similarity: string;
    scientific_assurance: string;
  };
}

export interface LocalBusiness {
  id: number;
  destination_id?: number;
  name: string;
  category: string;
  address: string;
  latitude: number;
  longitude: number;
  contact_phone?: string;
  website_url?: string;
  description: string;
  local_ownership_evidence?: string;
  sustainability_practices: string[];
  verification_status: string;
  local_benefit_score: number | null;
  score_breakdown_json?: any;
  source: string;
  last_verified_date: string;
}

export interface ImpactAction {
  id: number;
  user_id: number;
  trip_id?: number;
  action_type: string;
  title: string;
  description?: string;
  date: string;
  verification_status: string;
  evidence_reference?: string;
  estimated_co2_avoided_kg?: number | null;
  participation_points: number;
  source_method: string;
}

export interface SavedTrip {
  id: number;
  user_id: number;
  title: string;
  trip_data_json: any;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface DailyWeatherPoint {
  date: string;
  temp_max_c: number | null;
  temp_min_c: number | null;
  precipitation_mm: number;
  weather_code?: number;
  weather_description: string;
}

export type SeasonTier = 'peak' | 'shoulder' | 'off_peak';

export interface MonthSeasonEntry {
  month: number;
  short_name: string;
  tier: SeasonTier;
  temp_range_c: string;
  rainfall_level: string;
}

export interface BestTimeToVisitInfo {
  best_window: string;
  peak_months: number[];
  shoulder_months: number[];
  avoid_months: number[];
  climate_zone: string;
  seasonal_summary: string;
  crowd_and_permit_note: string;
  packing_tip: string;
  current_month: number;
  current_month_name: string;
  current_month_tier: SeasonTier;
  current_verdict: string;
  current_verdict_detail: string;
  months: MonthSeasonEntry[];
}

export interface DestinationWeatherResponse {
  provider: string;
  is_live_forecast: boolean;
  status_message: string;
  timestamp: string;
  destination_name?: string;
  current: {
    temperature_celsius: number | null;
    relative_humidity_pct: number;
    precipitation_mm: number;
    wind_speed_kmh: number;
    weather_code?: number;
    weather_description: string;
    units?: {
      temperature?: string;
      precipitation?: string;
      wind?: string;
    };
  };
  air_quality?: {
    pm2_5_ug_m3?: number;
    aqi_index?: number;
    aqi_category: string;
  };
  daily_forecast?: DailyWeatherPoint[];
  suitability_advisory?: string;
  best_time_to_visit?: BestTimeToVisitInfo;
}
