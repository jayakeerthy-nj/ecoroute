/**
 * Multi-Route Transit Comparison Utility
 * Computes defensible Indian travel estimates for:
 * 1. Fastest Route (Domestic Flight > 450 km, or Express Highway / Vande Bharat Rail)
 * 2. Most Economical Route (Indian Railways Sleeper / State RTC Bus)
 * 3. Greenest Route (100% Electrified Rail / Clean Bus - EcoRoute Standard)
 * 4. Selected Baseline Mode (Diesel SUV / Petrol Car / Intercity Bus / Carpool EV) with pkm vs vkm occupancy rules
 */

import { INDIA_CORRIDOR_TOWNS } from './indiaPlaces';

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
