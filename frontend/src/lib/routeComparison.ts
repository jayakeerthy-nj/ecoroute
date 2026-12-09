/**
 * Multi-Route Transit Comparison Utility
 * Computes defensible Indian travel estimates for:
 * 1. Fastest Route (Domestic Flight > 450 km, or Express Highway / Vande Bharat Rail)
 * 2. Most Economical Route (Indian Railways Sleeper / State RTC Bus)
 * 3. Greenest Route (100% Electrified Rail / Clean Bus - EcoRoute Standard)
 * 4. Selected Baseline Mode (Diesel SUV / Petrol Car / Intercity Bus / Carpool EV) with pkm vs vkm occupancy rules
 */

export interface RouteStop {
  name: string;
  lat: number;
  lng: number;
  role: 'start' | 'via' | 'destination';
  distanceKm: number;
  etaMins: number;
  etaFormatted: string;
}

export interface RouteItinerarySummary {
  start: RouteStop;
  via: RouteStop[];
  destination: RouteStop;
  allStops: RouteStop[];
  totalDistanceKm: number;
  totalDurationMins: number;
  totalDurationFormatted: string;
}

const INDIA_CORRIDOR_TOWNS: Array<{ name: string; lat: number; lng: number }> = [
  // Karnataka, Goa & Konkan
  { name: 'Nelamangala', lat: 13.0997, lng: 77.3936 },
  { name: 'Tumakuru', lat: 13.3379, lng: 77.1173 },
  { name: 'Sira', lat: 13.7412, lng: 76.9041 },
  { name: 'Kunigal', lat: 13.0226, lng: 77.0249 },
  { name: 'Channarayapatna', lat: 12.9056, lng: 76.3894 },
  { name: 'Hassan', lat: 13.0033, lng: 76.1004 },
  { name: 'Sakleshpur', lat: 12.9442, lng: 75.7866 },
  { name: 'Uppinangady', lat: 12.8396, lng: 75.2571 },
  { name: 'Puttur', lat: 12.7654, lng: 75.2030 },
  { name: 'Bantwal', lat: 12.8906, lng: 75.0352 },
  { name: 'Mangaluru', lat: 12.9141, lng: 74.8560 },
  { name: 'Udupi', lat: 13.3409, lng: 74.7421 },
  { name: 'Kundapura', lat: 13.6213, lng: 74.6914 },
  { name: 'Honnavar', lat: 14.2797, lng: 74.4439 },
  { name: 'Karwar', lat: 14.8136, lng: 74.1297 },
  { name: 'Bidadi', lat: 12.7966, lng: 77.3822 },
  { name: 'Ramanagara', lat: 12.7150, lng: 77.2812 },
  { name: 'Channapatna', lat: 12.6518, lng: 77.2067 },
  { name: 'Maddur', lat: 12.5844, lng: 77.0439 },
  { name: 'Mandya', lat: 12.5218, lng: 76.8951 },
  { name: 'Srirangapatna', lat: 12.4181, lng: 76.6947 },
  { name: 'Mysuru', lat: 12.2958, lng: 76.6394 },
  { name: 'Nanjangud', lat: 12.1200, lng: 76.6800 },
  { name: 'Gundlupet', lat: 11.8075, lng: 76.6889 },
  { name: 'Kushalnagar', lat: 12.4602, lng: 75.9598 },
  { name: 'Hunsur', lat: 12.3067, lng: 76.2869 },
  { name: 'Hiriyur', lat: 13.9438, lng: 76.6161 },
  { name: 'Chitradurga', lat: 14.2251, lng: 76.3980 },
  { name: 'Davanagere', lat: 14.4644, lng: 75.9218 },
  { name: 'Haveri', lat: 14.7951, lng: 75.4044 },
  { name: 'Hubballi', lat: 15.3647, lng: 75.1240 },
  { name: 'Belagavi', lat: 15.8497, lng: 74.4977 },
  { name: 'Ballari', lat: 15.1394, lng: 76.9214 },
  { name: 'Hosapete', lat: 15.2689, lng: 76.3909 },
  { name: 'Arsikere', lat: 13.3144, lng: 76.2564 },
  { name: 'Kadur', lat: 13.5539, lng: 76.0125 },
  { name: 'Chikkamagaluru', lat: 13.3161, lng: 75.7720 },
  { name: 'Shivamogga', lat: 13.9299, lng: 75.5681 },
  { name: 'Sagar', lat: 14.1670, lng: 75.0290 },
  { name: 'Sirsi', lat: 14.6195, lng: 74.8354 },
  { name: 'Kalaburagi', lat: 17.3297, lng: 76.8343 },
  { name: 'Kolar', lat: 13.1362, lng: 78.1291 },
  { name: 'Madgaon', lat: 15.2832, lng: 73.9862 },
  { name: 'Panaji', lat: 15.4909, lng: 73.8278 },
  // Tamil Nadu & Kerala
  { name: 'Hosur', lat: 12.7409, lng: 77.8253 },
  { name: 'Krishnagiri', lat: 12.5186, lng: 78.2137 },
  { name: 'Dharmapuri', lat: 12.1211, lng: 78.1582 },
  { name: 'Salem', lat: 11.6643, lng: 78.1460 },
  { name: 'Erode', lat: 11.3410, lng: 77.7172 },
  { name: 'Coimbatore', lat: 11.0168, lng: 76.9558 },
  { name: 'Mettupalayam', lat: 11.2990, lng: 76.9350 },
  { name: 'Palakkad', lat: 10.7867, lng: 76.6548 },
  { name: 'Thrissur', lat: 10.5276, lng: 76.2144 },
  { name: 'Kochi', lat: 9.9816, lng: 76.2999 },
  { name: 'Kottayam', lat: 9.5916, lng: 76.5222 },
  { name: 'Kollam', lat: 8.8932, lng: 76.6141 },
  { name: 'Thiruvananthapuram', lat: 8.5241, lng: 76.9366 },
  { name: 'Kozhikode', lat: 11.2588, lng: 75.7804 },
  { name: 'Kannur', lat: 11.8745, lng: 75.3704 },
  { name: 'Madurai', lat: 9.9252, lng: 78.1198 },
  { name: 'Tiruchirappalli', lat: 10.7905, lng: 78.7047 },
  { name: 'Vellore', lat: 12.9165, lng: 79.1325 },
  { name: 'Pollachi', lat: 10.6589, lng: 77.0082 },
  { name: 'Dindigul', lat: 10.3624, lng: 77.9695 },
  // Maharashtra, Gujarat, Deccan & Central India
  { name: 'Lonavala', lat: 18.7557, lng: 73.4091 },
  { name: 'Pune', lat: 18.5204, lng: 73.8567 },
  { name: 'Satara', lat: 17.6805, lng: 74.0183 },
  { name: 'Kolhapur', lat: 16.7050, lng: 74.2433 },
  { name: 'Nashik', lat: 19.9975, lng: 73.7898 },
  { name: 'Chhatrapati Sambhajinagar', lat: 19.8762, lng: 75.3433 },
  { name: 'Solapur', lat: 17.6599, lng: 75.9064 },
  { name: 'Nagpur', lat: 21.1458, lng: 79.0882 },
  { name: 'Seoni', lat: 22.0859, lng: 79.5435 },
  { name: 'Jabalpur', lat: 23.1815, lng: 79.9864 },
  { name: 'Bhopal', lat: 23.2599, lng: 77.4126 },
  { name: 'Indore', lat: 22.7196, lng: 75.8577 },
  { name: 'Surat', lat: 21.1702, lng: 72.8311 },
  { name: 'Vadodara', lat: 22.3072, lng: 73.1812 },
  { name: 'Ahmedabad', lat: 23.0225, lng: 72.5714 },
  { name: 'Anantapur', lat: 14.6819, lng: 77.6006 },
  { name: 'Kurnool', lat: 15.8281, lng: 78.0373 },
  { name: 'Hyderabad', lat: 17.3850, lng: 78.4867 },
  { name: 'Vijayawada', lat: 16.5062, lng: 80.6480 },
  { name: 'Tirupati', lat: 13.6288, lng: 79.4192 },
  { name: 'Visakhapatnam', lat: 17.6868, lng: 83.2185 },
  { name: 'Raipur', lat: 21.2514, lng: 81.6296 },
  // North India, Rajasthan & Himalayas
  { name: 'Gurugram', lat: 28.4595, lng: 77.0266 },
  { name: 'Ghaziabad', lat: 28.6692, lng: 77.4538 },
  { name: 'Hapur', lat: 28.7306, lng: 77.7759 },
  { name: 'Moradabad', lat: 28.8386, lng: 78.7733 },
  { name: 'Kashipur', lat: 29.2104, lng: 78.9619 },
  { name: 'Ramnagar', lat: 29.3948, lng: 79.1265 },
  { name: 'Haridwar', lat: 29.9457, lng: 78.1642 },
  { name: 'Rishikesh', lat: 30.0869, lng: 78.2676 },
  { name: 'Rudraprayag', lat: 30.2844, lng: 78.9811 },
  { name: 'Joshimath', lat: 30.5506, lng: 79.5660 },
  { name: 'Panipat', lat: 29.3909, lng: 76.9635 },
  { name: 'Karnal', lat: 29.6857, lng: 76.9905 },
  { name: 'Ambala', lat: 30.3782, lng: 76.7767 },
  { name: 'Chandigarh', lat: 30.7333, lng: 76.7794 },
  { name: 'Bilaspur', lat: 31.3260, lng: 76.7621 },
  { name: 'Mandi', lat: 31.7080, lng: 76.9318 },
  { name: 'Kullu', lat: 31.9579, lng: 77.1095 },
  { name: 'Manali', lat: 32.2432, lng: 77.1892 },
  { name: 'Reckong Peo', lat: 31.5403, lng: 78.2730 },
  { name: 'Kaza', lat: 32.2276, lng: 78.0715 },
  { name: 'Mathura', lat: 27.4924, lng: 77.6737 },
  { name: 'Agra', lat: 27.1767, lng: 78.0081 },
  { name: 'Bharatpur', lat: 27.2152, lng: 77.5030 },
  { name: 'Sawai Madhopur', lat: 26.0218, lng: 76.3446 },
  { name: 'Jaipur', lat: 26.9124, lng: 75.7873 },
  { name: 'Kota', lat: 25.2138, lng: 75.8648 },
  { name: 'Ajmer', lat: 26.4499, lng: 74.6399 },
  { name: 'Udaipur', lat: 24.5854, lng: 73.7125 },
  { name: 'Kanpur', lat: 26.4499, lng: 80.3319 },
  { name: 'Lucknow', lat: 26.8467, lng: 80.9462 },
  { name: 'Varanasi', lat: 25.3176, lng: 82.9739 },
  // East & North-East India
  { name: 'Kharagpur', lat: 22.3460, lng: 87.2320 },
  { name: 'Balasore', lat: 21.4934, lng: 86.9135 },
  { name: 'Cuttack', lat: 20.4625, lng: 85.8830 },
  { name: 'Bhubaneswar', lat: 20.2961, lng: 85.8245 },
  { name: 'Canning', lat: 22.3136, lng: 88.6579 },
  { name: 'Siliguri', lat: 26.7271, lng: 88.3953 },
  { name: 'Guwahati', lat: 26.1445, lng: 91.7362 },
  { name: 'Shillong', lat: 25.5788, lng: 91.8933 },
  { name: 'Nagaon', lat: 26.3480, lng: 92.6840 },
  { name: 'Tezpur', lat: 26.6528, lng: 92.7926 },
  { name: 'Jorhat', lat: 26.7509, lng: 94.2037 }
];

function cleanPlaceLabel(raw: string): string {
  return raw.replace(/\s*\([^)]*\)\s*/g, '').trim() || raw;
}

export function extractRouteSummary(params: {
  originName: string;
  destName: string;
  originCoords: [number, number];
  destCoords: [number, number];
  routeCoords: [number, number][];
  totalDistanceKm: number;
  totalDurationMins: number;
}): RouteItinerarySummary {
  const {
    originName,
    destName,
    originCoords,
    destCoords,
    routeCoords,
    totalDistanceKm,
    totalDurationMins
  } = params;

  const polyline = routeCoords && routeCoords.length >= 2 ? routeCoords : [originCoords, destCoords];

  // Build cumulative distances along polyline
  const cumKm: number[] = [0];
  for (let i = 1; i < polyline.length; i++) {
    cumKm.push(cumKm[i - 1] + haversineKmClient(polyline[i - 1], polyline[i]));
  }
  const polyTotalKm = Math.max(1, cumKm[cumKm.length - 1]);

  const originShort = cleanPlaceLabel(originName).toLowerCase();
  const destShort = cleanPlaceLabel(destName).toLowerCase();

  // Score every town against its closest point on the polyline
  const candidates: Array<{
    name: string;
    lat: number;
    lng: number;
    distToRouteKm: number;
    progress: number;
  }> = [];

  for (const town of INDIA_CORRIDOR_TOWNS) {
    const tLower = town.name.toLowerCase();
    if (originShort.includes(tLower) || destShort.includes(tLower)) continue;
    if (
      haversineKmClient([town.lat, town.lng], originCoords) < 18 ||
      haversineKmClient([town.lat, town.lng], destCoords) < 18
    ) {
      continue;
    }

    let bestDist = Infinity;
    let bestProgress = 0;
    for (let i = 0; i < polyline.length - 1; i++) {
      const a = polyline[i];
      const b = polyline[i + 1];
      const dLat = b[0] - a[0];
      const dLng = b[1] - a[1];
      const len2 = dLat * dLat + dLng * dLng;
      const tSeg = len2 > 0
        ? Math.max(0, Math.min(1, ((town.lat - a[0]) * dLat + (town.lng - a[1]) * dLng) / len2))
        : 0;
      const proj: [number, number] = [a[0] + tSeg * dLat, a[1] + tSeg * dLng];
      const d = haversineKmClient([town.lat, town.lng], proj);
      if (d < bestDist) {
        bestDist = d;
        const segLen = cumKm[i + 1] - cumKm[i];
        bestProgress = (cumKm[i] + tSeg * segLen) / polyTotalKm;
      }
    }

    const fallbackMaxKm = Math.min(48, Math.max(20, totalDistanceKm * 0.18));

    if (bestProgress > 0.08 && bestProgress < 0.92 && bestDist <= fallbackMaxKm) {
      candidates.push({
        name: town.name,
        lat: town.lat,
        lng: town.lng,
        distToRouteKm: bestDist,
        progress: bestProgress
      });
    }
  }

  const tightMaxKm = Math.min(26, Math.max(12, totalDistanceKm * 0.11));
  // Prefer towns tightly along the route, falling back to fallbackMaxKm only if fewer than 2 tight matches
  const tightMatches = candidates.filter((c) => c.distToRouteKm <= tightMaxKm);
  const pool = tightMatches.length >= 2 ? tightMatches : candidates;

  // Pick up to 4 well-spaced stops across target corridor fractions
  const targetBuckets = [0.20, 0.42, 0.64, 0.84];
  const picked: typeof pool = [];
  const minSepKm = Math.max(14, totalDistanceKm * 0.09);

  for (const target of targetBuckets) {
    let best: (typeof pool)[0] | null = null;
    let bestScore = Infinity;
    for (const c of pool) {
      if (picked.some((p) => p.name === c.name)) continue;
      if (picked.some((p) => haversineKmClient([p.lat, p.lng], [c.lat, c.lng]) < minSepKm)) continue;
      const score = c.distToRouteKm + Math.abs(c.progress - target) * 90;
      if (score < bestScore) {
        bestScore = score;
        best = c;
      }
    }
    if (best) picked.push(best);
  }

  picked.sort((a, b) => a.progress - b.progress);

  const start: RouteStop = {
    name: originName,
    lat: originCoords[0],
    lng: originCoords[1],
    role: 'start',
    distanceKm: 0,
    etaMins: 0,
    etaFormatted: '0m'
  };

  const via: RouteStop[] = picked.map((p) => {
    const legKm = Math.round(totalDistanceKm * p.progress);
    const legMins = Math.max(10, Math.round(totalDurationMins * p.progress));
    return {
      name: p.name,
      lat: p.lat,
      lng: p.lng,
      role: 'via',
      distanceKm: legKm,
      etaMins: legMins,
      etaFormatted: formatTransitDuration(legMins)
    };
  });

  const destination: RouteStop = {
    name: destName,
    lat: destCoords[0],
    lng: destCoords[1],
    role: 'destination',
    distanceKm: Math.round(totalDistanceKm * 10) / 10,
    etaMins: totalDurationMins,
    etaFormatted: formatTransitDuration(totalDurationMins)
  };

  return {
    start,
    via,
    destination,
    allStops: [start, ...via, destination],
    totalDistanceKm: destination.distanceKm,
    totalDurationMins,
    totalDurationFormatted: formatTransitDuration(totalDurationMins)
  };
}

export interface MultiRouteOption {
  id: 'fastest' | 'economical' | 'greenest' | 'selected';
  title: string;
  badge: string;
  badgeColor: string;
  modeLabel: string;
  durationMins: number;
  durationFormatted: string;
  costInr: number;
  costFormatted: string;
  emissionsKg: number;
  totalGroupEmissionsKg: number;
  emissionsFormatted: string;
  isOccupancyAdjusted: boolean;
  co2SavingsPercent: number; // vs selected baseline (or vs fastest if no baseline)
  color: string;
  glowColor: string;
  dashArray?: string;
  description: string;
  highlightTag: string;
  coordinates: [number, number][];
}

export interface MultiRouteSummary {
  distanceKm: number;
  occupancy: number;
  selectedMode: string;
  selected: MultiRouteOption;
  fastest: MultiRouteOption & { id: 'fastest' };
  economical: MultiRouteOption & { id: 'economical' };
  greenest: MultiRouteOption & { id: 'greenest' };
  all: Array<MultiRouteOption & { id: 'fastest' | 'economical' | 'greenest' }>;
}

export const MODE_DISPLAY_LABELS: Record<string, string> = {
  diesel_suv: 'Diesel SUV / 4WD',
  petrol_car: 'Petrol Car / Sedan',
  diesel_bus: 'Intercity Coach Bus',
  electric_bus: 'Electric Intercity Bus',
  carpool_ev: 'Carpool EV',
  electric_rail: 'Electric Train (IR / Vande Bharat)',
  diesel_rail: 'Diesel Rail (Sleeper / Express)',
  bicycle: 'Bicycle / Walking'
};

// Matches backend/app/services/emissions_service.py EMISSION_FACTORS
const MODE_FACTORS: Record<string, { factor: number; type: 'pkm' | 'vkm' }> = {
  electric_rail: { factor: 0.0285, type: 'pkm' },
  diesel_rail: { factor: 0.0382, type: 'pkm' },
  electric_bus: { factor: 0.0320, type: 'pkm' },
  diesel_bus: { factor: 0.0684, type: 'pkm' },
  carpool_ev: { factor: 0.0750, type: 'vkm' },
  petrol_car: { factor: 0.1710, type: 'vkm' },
  diesel_suv: { factor: 0.2240, type: 'vkm' },
  bicycle: { factor: 0.0, type: 'pkm' }
};

export function formatTransitDuration(mins: number): string {
  const safeMins = Math.max(1, Math.round(mins));
  const h = Math.floor(safeMins / 60);
  const m = safeMins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function haversineKmClient(a: [number, number], b: [number, number]): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b[0] - a[0]);
  const dLon = toRad(b[1] - a[1]);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}

export function computeModeDurationMins(params: {
  roadDistKm: number;
  straightKm: number;
  mode: string;
  roadDurationMins?: number;
}): number {
  const { roadDistKm, straightKm, mode, roadDurationMins } = params;
  const normalized = mode.toLowerCase().trim();

  if (normalized === 'electric_rail' || normalized === 'diesel_rail') {
    const railKm = Math.max(1, straightKm > 0 ? straightKm * 1.18 : roadDistKm * 0.92);
    const speed = normalized === 'electric_rail' ? 78 : 56;
    const overhead = normalized === 'electric_rail' ? (railKm > 30 ? 15 : 5) : (railKm > 30 ? 25 : 10);
    return Math.max(15, Math.round((railKm / speed) * 60 + overhead));
  }

  if (roadDurationMins && roadDurationMins > 0) {
    if (normalized === 'diesel_bus') return Math.max(15, Math.round(roadDurationMins * 1.28));
    if (normalized === 'electric_bus') return Math.max(15, Math.round(roadDurationMins * 1.22));
    if (normalized === 'carpool_ev') {
      const chargeStops = Math.max(0, Math.floor((roadDistKm - 100) / 240));
      return Math.max(10, Math.round(roadDurationMins + chargeStops * 20));
    }
    if (normalized === 'diesel_suv') return Math.max(10, Math.round(roadDurationMins * 1.03));
    if (normalized === 'bicycle') return Math.max(10, Math.round((roadDistKm / 16) * 60));
    return Math.max(10, Math.round(roadDurationMins));
  }

  const speedMap: Record<string, number> = {
    electric_bus: 48,
    diesel_bus: 44,
    carpool_ev: 58,
    petrol_car: 60,
    diesel_suv: 58,
    bicycle: 16
  };
  const speed = speedMap[normalized] || 56;
  let mins = (roadDistKm / speed) * 60;
  if (normalized === 'carpool_ev') {
    const chargeStops = Math.max(0, Math.floor((roadDistKm - 100) / 240));
    mins += chargeStops * 20;
  }
  return Math.max(15, Math.round(mins));
}

export function computeModeEmissions(distanceKm: number, mode: string, occupancy: number): {
  perPassengerKg: number;
  totalGroupKg: number;
  isOccupancyAdjusted: boolean;
} {
  const validOcc = Math.max(1, Math.min(8, Math.round(occupancy || 1)));
  const entry = MODE_FACTORS[mode] || { factor: 0.171, type: 'vkm' as const };
  if (entry.type === 'vkm') {
    const total = Math.round(distanceKm * entry.factor * 10) / 10;
    const perPax = Math.round(((distanceKm * entry.factor) / validOcc) * 10) / 10;
    return { perPassengerKg: perPax, totalGroupKg: total, isOccupancyAdjusted: true };
  }
  const perPax = Math.round(distanceKm * entry.factor * 10) / 10;
  const total = Math.round(distanceKm * entry.factor * validOcc * 10) / 10;
  return { perPassengerKg: perPax, totalGroupKg: total, isOccupancyAdjusted: false };
}

export function generateFlightArc(
  origin: [number, number],
  dest: [number, number],
  steps: number = 30
): [number, number][] {
  const [oLat, oLng] = origin;
  const [dLat, dLng] = dest;
  const points: [number, number][] = [];

  const dLatVal = dLat - oLat;
  const dLngVal = dLng - oLng;
  const len = Math.sqrt(dLatVal * dLatVal + dLngVal * dLngVal) || 1;
  const arcHeight = Math.min(2.0, Math.max(0.5, len * 0.15));

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const baseLat = oLat + t * dLatVal;
    const baseLng = oLng + t * dLngVal;
    const perpFactor = Math.sin(t * Math.PI) * arcHeight;
    const perpLat = (-dLngVal / len) * perpFactor;
    const perpLng = (dLatVal / len) * perpFactor;
    points.push([
      Math.round((baseLat + perpLat) * 10000) / 10000,
      Math.round((baseLng + perpLng) * 10000) / 10000
    ]);
  }
  return points;
}

export function generateOffsetCorridor(
  coords: [number, number][],
  offsetDeg: number = 0.015
): [number, number][] {
  if (!coords || coords.length === 0) return [];
  const n = coords.length;
  return coords.map((pt, idx) => {
    const t = idx / Math.max(1, n - 1);
    const weight = Math.sin(t * Math.PI) * offsetDeg;
    return [
      Math.round((pt[0] + weight) * 10000) / 10000,
      Math.round((pt[1] - weight * 0.8) * 10000) / 10000
    ];
  });
}

export function computeMultiRoutes(params: {
  originCoords: [number, number];
  destCoords: [number, number];
  distanceKm: number;
  roadDurationMins?: number;
  baseRouteCoords?: [number, number][];
  selectedMode?: string;
  occupancy?: number;
}): MultiRouteSummary {
  const {
    originCoords,
    destCoords,
    distanceKm,
    roadDurationMins,
    baseRouteCoords,
    selectedMode = 'diesel_suv',
    occupancy = 1
  } = params;

  const validOcc = Math.max(1, Math.min(8, Math.round(occupancy || 1)));
  const straightKm = Math.max(5, haversineKmClient(originCoords, destCoords));
  const dist = Math.max(15, distanceKm || Math.round(straightKm * 1.3));
  const railDist = Math.max(15, Math.round(straightKm * 1.18 * 10) / 10);

  const fallbackLine: [number, number][] = [originCoords, destCoords];
  const roadCoords = baseRouteCoords && baseRouteCoords.length > 1 ? baseRouteCoords : fallbackLine;

  // 0. SELECTED BASELINE MODE (responds directly to Mode + Passengers)
  const selectedEm = computeModeEmissions(dist, selectedMode, validOcc);
  const selectedDurationMins = computeModeDurationMins({
    roadDistKm: dist,
    straightKm,
    mode: selectedMode,
    roadDurationMins
  });
  const selectedCostPerPax =
    selectedMode === 'diesel_bus'
      ? Math.max(90, Math.round(dist * 1.35))
      : selectedMode === 'carpool_ev'
        ? Math.max(120, Math.round((dist * 2.4) / validOcc))
        : selectedMode === 'petrol_car'
          ? Math.max(200, Math.round((dist * 8.5) / validOcc))
          : Math.max(240, Math.round((dist * 9.8) / validOcc));

  const selected: MultiRouteOption = {
    id: 'selected',
    title: 'Your Selected Mode',
    badge: `${validOcc} ${validOcc === 1 ? 'Passenger' : 'Passengers'}`,
    badgeColor: '#C2603A',
    modeLabel: MODE_DISPLAY_LABELS[selectedMode] || selectedMode,
    durationMins: selectedDurationMins,
    durationFormatted: formatTransitDuration(selectedDurationMins),
    costInr: selectedCostPerPax,
    costFormatted: `₹${selectedCostPerPax.toLocaleString('en-IN')}/pax`,
    emissionsKg: selectedEm.perPassengerKg,
    totalGroupEmissionsKg: selectedEm.totalGroupKg,
    emissionsFormatted: `${selectedEm.perPassengerKg} kg CO₂e`,
    isOccupancyAdjusted: selectedEm.isOccupancyAdjusted,
    co2SavingsPercent: 0,
    color: '#C2603A',
    glowColor: 'rgba(194, 96, 58, 0.5)',
    description: selectedEm.isOccupancyAdjusted
      ? `Vehicle total ${selectedEm.totalGroupKg} kg CO₂e shared across ${validOcc} passenger(s) = ${selectedEm.perPassengerKg} kg CO₂e/pax.`
      : `Per-passenger transit factor (${selectedEm.perPassengerKg} kg CO₂e/pax; group total ${selectedEm.totalGroupKg} kg CO₂e).`,
    highlightTag: 'Selected Baseline',
    coordinates: roadCoords
  };

  // 1. FASTEST ROUTE (Air > 450 km straight-line, else Express Rail vs Express Highway — consistent speeds)
  const isFlightHaul = straightKm > 450;
  const fastestCoords = isFlightHaul ? generateFlightArc(originCoords, destCoords) : roadCoords;
  const flightKm = Math.round(straightKm * 1.04);
  const carExpressMins = computeModeDurationMins({
    roadDistKm: dist,
    straightKm,
    mode: 'petrol_car',
    roadDurationMins
  });
  const electricRailMins = computeModeDurationMins({
    roadDistKm: dist,
    straightKm,
    mode: 'electric_rail'
  });
  const railBeatsHighway = !isFlightHaul && straightKm > 140 && electricRailMins <= carExpressMins;

  const fastestDurationMins = isFlightHaul
    ? Math.round(115 + (flightKm / 760) * 60)
    : railBeatsHighway
      ? electricRailMins
      : carExpressMins;

  const fastestCostInr = isFlightHaul
    ? Math.round(2800 + flightKm * 3.1)
    : railBeatsHighway
      ? Math.round(Math.max(420, railDist * 2.1))
      : Math.round(Math.max(350, (dist * 8.5) / validOcc));

  const fastestPerPax = isFlightHaul
    ? Math.round((flightKm * 0.133 + 24) * 10) / 10
    : railBeatsHighway
      ? Math.round(railDist * 0.0285 * 10) / 10
      : Math.round(((dist * 0.171) / validOcc) * 10) / 10;

  const fastestIsVkm = !isFlightHaul && !railBeatsHighway;
  const fastestGroupKg = fastestIsVkm
    ? Math.round(dist * 0.171 * 10) / 10
    : Math.round(fastestPerPax * validOcc * 10) / 10;

  const fastest: MultiRouteOption & { id: 'fastest' } = {
    id: 'fastest',
    title: 'Fastest Route',
    badge: 'Fastest',
    badgeColor: '#0284C7',
    modeLabel: isFlightHaul
      ? 'Domestic Flight + Electric Taxi'
      : railBeatsHighway
        ? 'Vande Bharat Express (Electrified Rail)'
        : 'Express Highway Car / Cab',
    durationMins: fastestDurationMins,
    durationFormatted: formatTransitDuration(fastestDurationMins),
    costInr: fastestCostInr,
    costFormatted: `₹${fastestCostInr.toLocaleString('en-IN')}`,
    emissionsKg: fastestPerPax,
    totalGroupEmissionsKg: fastestGroupKg,
    emissionsFormatted: `${fastestPerPax} kg CO₂e`,
    isOccupancyAdjusted: fastestIsVkm,
    co2SavingsPercent: 0,
    color: '#38BDF8',
    glowColor: 'rgba(56, 189, 248, 0.6)',
    dashArray: isFlightHaul ? '6, 8' : undefined,
    description: isFlightHaul
      ? 'Shortest door-to-door transit time (~760 km/h flight cruise + 115m airport & EV transfer).'
      : railBeatsHighway
        ? 'Fastest ground link via electrified Vande Bharat trunk rail corridor (~78 km/h avg).'
        : 'Direct expressway route matching OpenRouteService road travel time.',
    highlightTag: 'Time Saver',
    coordinates: fastestCoords
  };

  // 2. MOST ECONOMICAL ROUTE (IR Sleeper / 2S > 200 km, else State RTC Express Bus)
  const isRailEconomical = straightKm > 200;
  const economicalCoords = generateOffsetCorridor(roadCoords, 0.016);
  const economicalDurationMins = isRailEconomical
    ? computeModeDurationMins({ roadDistKm: dist, straightKm, mode: 'diesel_rail' })
    : computeModeDurationMins({ roadDistKm: dist, straightKm, mode: 'diesel_bus', roadDurationMins });

  const economicalCostInr = isRailEconomical
    ? Math.max(140, Math.round(railDist * 0.72))
    : Math.max(80, Math.round(dist * 1.15));

  const economicalPerPax = isRailEconomical
    ? Math.round(railDist * 0.0382 * 10) / 10
    : Math.round(dist * 0.0684 * 10) / 10;

  const economical: MultiRouteOption & { id: 'economical' } = {
    id: 'economical',
    title: 'Most Economical',
    badge: 'Lowest Fare',
    badgeColor: '#D97706',
    modeLabel: isRailEconomical ? 'Indian Railways Sleeper / 2S Superfast' : 'State RTC Express Bus',
    durationMins: economicalDurationMins,
    durationFormatted: formatTransitDuration(economicalDurationMins),
    costInr: economicalCostInr,
    costFormatted: `₹${economicalCostInr.toLocaleString('en-IN')}`,
    emissionsKg: economicalPerPax,
    totalGroupEmissionsKg: Math.round(economicalPerPax * validOcc * 10) / 10,
    emissionsFormatted: `${economicalPerPax} kg CO₂e`,
    isOccupancyAdjusted: false,
    co2SavingsPercent: Math.max(
      0,
      Math.round((1 - economicalPerPax / Math.max(0.1, selectedEm.perPassengerKg)) * 100)
    ),
    color: '#F59E0B',
    glowColor: 'rgba(245, 158, 11, 0.6)',
    description: isRailEconomical
      ? 'Lowest fare via Indian Railways Sleeper/2S (~56 km/h avg including station stops).'
      : 'Lowest fare via State Road Transport Corporation coach (~1.28x car driving time).',
    highlightTag: 'Budget Choice',
    coordinates: economicalCoords
  };

  // 3. GREENEST ROUTE (Electrified Rail on >= 90 km, or Electric Bus on shorter ghats)
  const useElectricRail = straightKm >= 90;
  const greenestMode = useElectricRail ? 'electric_rail' : 'electric_bus';
  const greenestDist = useElectricRail ? railDist : dist;
  const greenestDurationMins = computeModeDurationMins({
    roadDistKm: dist,
    straightKm,
    mode: greenestMode,
    roadDurationMins
  });
  const greenestCostInr = useElectricRail
    ? Math.round(Math.max(180, railDist * 1.25))
    : Math.round(Math.max(120, dist * 1.45));
  const greenestPerPax = useElectricRail
    ? Math.round(greenestDist * 0.0285 * 10) / 10
    : Math.round(greenestDist * 0.0320 * 10) / 10;

  const comparisonBenchmark = Math.max(selectedEm.perPassengerKg, fastestPerPax);
  const rawSavingsPct =
    selectedEm.perPassengerKg > 0
      ? Math.round((1 - greenestPerPax / selectedEm.perPassengerKg) * 100)
      : Math.round((1 - greenestPerPax / Math.max(0.1, comparisonBenchmark)) * 100);
  const greenestSavingsPercent = Math.max(0, rawSavingsPct);

  const greenest: MultiRouteOption & { id: 'greenest' } = {
    id: 'greenest',
    title: 'Greenest Route',
    badge: 'Lowest Carbon',
    badgeColor: '#059669',
    modeLabel: useElectricRail
      ? 'Electric Train (Indian Railways / Vande Bharat)'
      : 'Electric Intercity Bus (EV Coach)',
    durationMins: greenestDurationMins,
    durationFormatted: formatTransitDuration(greenestDurationMins),
    costInr: greenestCostInr,
    costFormatted: `₹${greenestCostInr.toLocaleString('en-IN')}`,
    emissionsKg: greenestPerPax,
    totalGroupEmissionsKg: Math.round(greenestPerPax * validOcc * 10) / 10,
    emissionsFormatted: `${greenestPerPax} kg CO₂e`,
    isOccupancyAdjusted: false,
    co2SavingsPercent: greenestSavingsPercent,
    color: '#10B981',
    glowColor: 'rgba(16, 185, 129, 0.7)',
    description:
      greenestSavingsPercent > 0
        ? `Audited CEA v19.0 factor. Saves ${greenestSavingsPercent}% CO₂e per passenger vs your ${MODE_DISPLAY_LABELS[selectedMode] || selectedMode} (${validOcc} pax).`
        : `Audited CEA v19.0 factor (${greenestPerPax} kg CO₂e/pax). Note: Your ${validOcc}-person ${MODE_DISPLAY_LABELS[selectedMode] || selectedMode} is already lower per passenger.`,
    highlightTag: 'EcoRoute Star',
    coordinates: roadCoords
  };

  return {
    distanceKm: dist,
    occupancy: validOcc,
    selectedMode,
    selected,
    fastest,
    economical,
    greenest,
    all: [fastest, economical, greenest]
  };
}
