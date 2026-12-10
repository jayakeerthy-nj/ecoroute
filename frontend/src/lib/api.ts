import type {
  DestinationSummary, DestinationDetail, DestinationContextPanel,
  RecommendationResponse, ItineraryTwinComparison, ItineraryLegEstimate,
  LocalBusiness, ImpactAction, SavedTrip, DestinationWeatherResponse
} from '../types';

function normalizeApiBase(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  return trimmed.endsWith('/api/v1') ? trimmed : `${trimmed}/api/v1`;
}

const envApiBase = (import.meta as any).env?.VITE_API_BASE_URL;
const API_BASE = envApiBase
  ? normalizeApiBase(envApiBase)
  : typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? 'http://127.0.0.1:8000/api/v1'
    : typeof window !== 'undefined' && window.location.hostname.endsWith('.workers.dev')
      ? 'https://ecoroute-ezhf.onrender.com/api/v1'
      : '/api/v1';

function authHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('ecoroute_token') : null;
  return token ? { ...extra, Authorization: `Bearer ${token}` } : extra;
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let errMsg = `API error: ${res.statusText}`;
    try {
      const errJson = await res.json();
      errMsg = errJson.detail || errJson.message || errMsg;
    } catch (_) {}
    throw new Error(errMsg);
  }
  return res.json();
}

export const api = {
  async getPublicConfig() {
    const res = await fetch(`${API_BASE}/config/public`);
    return handleResponse<any>(res);
  },

  async getDestinations(category?: string, query?: string, accessibleOnly?: boolean): Promise<DestinationSummary[]> {
    const params = new URLSearchParams();
    params.append('limit', '50');
    if (category) params.append('category', category);
    if (query) params.append('query', query);
    if (accessibleOnly) params.append('accessible_only', 'true');
    const res = await fetch(`${API_BASE}/destinations?${params.toString()}`);
    return handleResponse<DestinationSummary[]>(res);
  },

  async searchPlaces(q: string): Promise<Array<{
    name: string;
    subtitle: string;
    lat: number;
    lng: number;
    source: 'hub' | 'destination' | 'osm';
    destination_id: number | null;
  }>> {
    const res = await fetch(`${API_BASE}/destinations/places/search?q=${encodeURIComponent(q)}`);
    return handleResponse(res);
  },

  async getDestination(id: number): Promise<DestinationDetail> {
    const res = await fetch(`${API_BASE}/destinations/${id}`);
    return handleResponse<DestinationDetail>(res);
  },

  async getDestinationEnvironment(id: number): Promise<DestinationContextPanel> {
    const res = await fetch(`${API_BASE}/destinations/${id}/environment`);
    return handleResponse<DestinationContextPanel>(res);
  },

  async getDestinationWeather(id: number): Promise<DestinationWeatherResponse> {
    const res = await fetch(`${API_BASE}/destinations/${id}/weather`);
    return handleResponse<DestinationWeatherResponse>(res);
  },

  async getWeatherByCoords(params: {
    latitude: number;
    longitude: number;
    name?: string;
    category?: string;
    region?: string;
    state?: string;
  }): Promise<DestinationWeatherResponse> {
    const qs = new URLSearchParams({
      latitude: String(params.latitude),
      longitude: String(params.longitude),
    });
    if (params.name) qs.set('name', params.name);
    if (params.category) qs.set('category', params.category);
    if (params.region) qs.set('region', params.region);
    if (params.state) qs.set('state', params.state);
    const res = await fetch(`${API_BASE}/destinations/weather/by-coords?${qs.toString()}`);
    return handleResponse<DestinationWeatherResponse>(res);
  },

  async getRecommendations(prefs: {
    origin_city: string;
    origin_lat?: number;
    origin_lng?: number;
    interests: string[];
    preferred_transport_modes: string[];
    max_budget_inr?: number;
    accessibility_required?: boolean;
    custom_weights?: Record<string, number>;
  }): Promise<RecommendationResponse> {
    const res = await fetch(`${API_BASE}/recommendations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(prefs)
    });
    return handleResponse<RecommendationResponse>(res);
  },

  async compareEcoTwin(req: {
    baseline_destination_id?: number;
    custom_dest_name?: string;
    custom_dest_lat?: number;
    custom_dest_lng?: number;
    baseline_mode: string;
    baseline_occupancy: number;
    origin_lat?: number;
    origin_lng?: number;
    verified_distance_km?: number;
    verified_duration_minutes?: number;
  }): Promise<ItineraryTwinComparison> {
    const res = await fetch(`${API_BASE}/recommendations/compare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req)
    });
    return handleResponse<ItineraryTwinComparison>(res);
  },

  async estimateRoute(leg: {
    origin_name: string;
    dest_name: string;
    origin_lat: number;
    origin_lng: number;
    dest_lat: number;
    dest_lng: number;
    mode: string;
    occupancy?: number;
    is_return?: boolean;
  }): Promise<ItineraryLegEstimate> {
    const res = await fetch(`${API_BASE}/routes/estimate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(leg)
    });
    return handleResponse<ItineraryLegEstimate>(res);
  },

  async getBusinesses(destinationId?: number, category?: string, verifiedOnly?: boolean): Promise<LocalBusiness[]> {
    const params = new URLSearchParams();
    if (destinationId) params.append('destination_id', destinationId.toString());
    if (category) params.append('category', category);
    if (verifiedOnly) params.append('verified_only', 'true');
    const res = await fetch(`${API_BASE}/local-businesses?${params.toString()}`);
    return handleResponse<LocalBusiness[]>(res);
  },

  async getOsmAmenities(lat: number, lng: number): Promise<any> {
    const res = await fetch(`${API_BASE}/local-businesses/amenities/osm?latitude=${lat}&longitude=${lng}`);
    return handleResponse<any>(res);
  },

  async getImpactActions(): Promise<ImpactAction[]> {
    const res = await fetch(`${API_BASE}/impact/actions`, {
      headers: authHeaders()
    });
    return handleResponse<ImpactAction[]>(res);
  },

  async recordImpactAction(action: {
    action_type: string;
    title: string;
    description?: string;
    evidence_reference?: string;
    verification_token?: string;
  }): Promise<ImpactAction> {
    const res = await fetch(`${API_BASE}/impact/actions`, {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(action)
    });
    return handleResponse<ImpactAction>(res);
  },

  async generatePartnerToken(partnerId: string, actionType: string): Promise<any> {
    const res = await fetch(`${API_BASE}/impact/token/generate?partner_id=${encodeURIComponent(partnerId)}&action_type=${encodeURIComponent(actionType)}`, {
      method: 'POST',
      headers: authHeaders()
    });
    return handleResponse<any>(res);
  },

  async getSavedTrips(): Promise<SavedTrip[]> {
    const res = await fetch(`${API_BASE}/trips`, {
      headers: authHeaders()
    });
    return handleResponse<SavedTrip[]>(res);
  },

  async saveTrip(trip: { title: string; trip_data_json: any; notes?: string }): Promise<SavedTrip> {
    const res = await fetch(`${API_BASE}/trips`, {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(trip)
    });
    return handleResponse<SavedTrip>(res);
  },

  async deleteTrip(tripId: number): Promise<void> {
    const res = await fetch(`${API_BASE}/trips/${tripId}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    if (!res.ok) throw new Error('Failed to delete trip');
  },

  async submitFeedback(data: { destination_id: number; rating: number; comment?: string; crowd_observation_level?: string }): Promise<any> {
    const res = await fetch(`${API_BASE}/feedback`, {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data)
    });
    return handleResponse<any>(res);
  },

  async synthesizeCopilotTrip(req: {
    prompt: string;
    origin_city?: string;
    preferred_mode?: string;
    duration_days?: number;
  }): Promise<any> {
    const res = await fetch(`${API_BASE}/recommendations/copilot`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req)
    });
    return handleResponse<any>(res);
  },

  async login(credentials: { email: string; password: string }): Promise<{ access_token: string; token_type: string; user: any }> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials)
    });
    return handleResponse<any>(res);
  },

  async register(data: { email: string; password: string; full_name: string }): Promise<{ access_token: string; token_type: string; user: any }> {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return handleResponse<any>(res);
  },

  async getMe(token?: string): Promise<any> {
    const t = token || localStorage.getItem('ecoroute_token');
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (t) headers['Authorization'] = `Bearer ${t}`;
    const res = await fetch(`${API_BASE}/auth/me`, { headers });
    return handleResponse<any>(res);
  }
};
