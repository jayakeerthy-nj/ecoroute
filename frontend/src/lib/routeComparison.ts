/**
 * Multi-Route Transit Comparison Utility
 * Computes defensible Indian travel estimates for:
 * 1. Fastest Route (Express Rail / Air Corridor)
 * 2. Most Economical Route (Indian Railways Sleeper / State RTC Bus)
 * 3. Greenest Route (100% Electrified Rail / Clean Bus - EcoRoute Standard)
 */

export interface MultiRouteOption {
  id: 'fastest' | 'economical' | 'greenest';
  title: string;
  badge: string;
  badgeColor: string;
  modeLabel: string;
  durationMins: number;
  durationFormatted: string;
  costInr: number;
  costFormatted: string;
  emissionsKg: number;
  emissionsFormatted: string;
  co2SavingsPercent: number; // vs baseline
  color: string;
  glowColor: string;
  dashArray?: string;
  description: string;
  highlightTag: string;
  coordinates: [number, number][];
}

export interface MultiRouteSummary {
  distanceKm: number;
  fastest: MultiRouteOption;
  economical: MultiRouteOption;
  greenest: MultiRouteOption;
  all: MultiRouteOption[];
}

export function formatTransitDuration(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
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
  baseRouteCoords?: [number, number][];
}): MultiRouteSummary {
  const { originCoords, destCoords, distanceKm, baseRouteCoords } = params;
  const dist = Math.max(15, distanceKm || 100);

  const fallbackLine: [number, number][] = [originCoords, destCoords];
  const roadCoords = baseRouteCoords && baseRouteCoords.length > 1 ? baseRouteCoords : fallbackLine;

  // 1. FASTEST ROUTE (Speed / Direct flight or Vande Bharat Expressway)
  const isLongHaul = dist > 420;
  const fastestCoords = isLongHaul
    ? generateFlightArc(originCoords, destCoords)
    : roadCoords;

  const fastestDurationMins = isLongHaul
    ? Math.round(135 + (dist / 550) * 60) // Flight + 2h airport overhead
    : Math.max(40, Math.round((dist / 82) * 60)); // 82 km/h highway/express rail

  const fastestCostInr = isLongHaul
    ? Math.round(2800 + dist * 2.8)
    : Math.round(Math.max(450, dist * 2.2));

  const fastestEmissionsKg = Math.round(dist * (isLongHaul ? 0.254 : 0.098) * 10) / 10;

  const fastest: MultiRouteOption = {
    id: 'fastest',
    title: 'Fastest Route',
    badge: 'Fastest',
    badgeColor: '#0284C7',
    modeLabel: isLongHaul ? 'Domestic Flight + Electric Taxi' : 'Vande Bharat / Highway Express',
    durationMins: fastestDurationMins,
    durationFormatted: formatTransitDuration(fastestDurationMins),
    costInr: fastestCostInr,
    costFormatted: `₹${fastestCostInr.toLocaleString('en-IN')}`,
    emissionsKg: fastestEmissionsKg,
    emissionsFormatted: `${fastestEmissionsKg} kg CO₂e`,
    co2SavingsPercent: 0, // Baseline for speed comparison
    color: '#38BDF8', // Speed Cyan
    glowColor: 'rgba(56, 189, 248, 0.6)',
    dashArray: isLongHaul ? '6, 8' : undefined,
    description: isLongHaul
      ? 'Shortest transit duration via regional flight connection & destination EV transfer.'
      : 'Rapid transit via National Highway Express corridor or Vande Bharat high-speed rail.',
    highlightTag: 'Time Saver',
    coordinates: fastestCoords
  };

  // 2. MOST ECONOMICAL ROUTE (Budget IR Sleeper / State RTC Express)
  const isRailDistance = dist > 220;
  const economicalCoords = generateOffsetCorridor(roadCoords, 0.016);
  const economicalDurationMins = isRailDistance
    ? Math.round((dist / 50) * 60 + 40) // 50 km/h with regular junctions
    : Math.round((dist / 44) * 60);

  const economicalCostInr = isRailDistance
    ? Math.max(140, Math.round(dist * 0.72)) // Standard IR 2S/SL sleeper tariff
    : Math.max(80, Math.round(dist * 1.05)); // State RTC standard bus

  const economicalEmissionsKg = Math.round(dist * (isRailDistance ? 0.0382 : 0.054) * 10) / 10;
  const ecoSavingsVsFastest = Math.max(10, Math.round(((fastestCostInr - economicalCostInr) / fastestCostInr) * 100));

  const economical: MultiRouteOption = {
    id: 'economical',
    title: 'Most Economical',
    badge: 'Lowest Fare',
    badgeColor: '#D97706',
    modeLabel: isRailDistance ? 'Indian Railways Sleeper / 2S Superfast' : 'State RTC Express Bus',
    durationMins: economicalDurationMins,
    durationFormatted: formatTransitDuration(economicalDurationMins),
    costInr: economicalCostInr,
    costFormatted: `₹${economicalCostInr.toLocaleString('en-IN')}`,
    emissionsKg: economicalEmissionsKg,
    emissionsFormatted: `${economicalEmissionsKg} kg CO₂e`,
    co2SavingsPercent: Math.round((1 - (economicalEmissionsKg / (dist * 0.178))) * 100),
    color: '#F59E0B', // Amber Gold
    glowColor: 'rgba(245, 158, 11, 0.6)',
    description: isRailDistance
      ? `Lowest fare across the Indian subcontinent via standard rail network (Save ~${ecoSavingsVsFastest}% vs air/cab).`
      : 'Most affordable budget ticket via State Road Transport Corporation express bus.',
    highlightTag: 'Budget Choice',
    coordinates: economicalCoords
  };

  // 3. GREENEST ROUTE (EcoRoute Verified Standard: 100% Electrified Rail / Intercity EV)
  const greenestDurationMins = Math.round((dist / 72) * 60); // 72 km/h electrified IR
  const greenestCostInr = Math.round(Math.max(180, dist * 1.15)); // AC 3-Tier / Chair Car / EV
  const greenestEmissionsKg = Math.round(dist * 0.0285 * 10) / 10; // Audited CEA v19 grid factor
  const greenestSavingsPercent = Math.max(
    65,
    Math.round((1 - (greenestEmissionsKg / Math.max(0.1, fastestEmissionsKg))) * 100)
  );

  const greenest: MultiRouteOption = {
    id: 'greenest',
    title: 'Greenest Route',
    badge: 'Lowest Carbon',
    badgeColor: '#059669',
    modeLabel: 'Electric Train (Indian Railways / Vande Bharat) / EV',
    durationMins: greenestDurationMins,
    durationFormatted: formatTransitDuration(greenestDurationMins),
    costInr: greenestCostInr,
    costFormatted: `₹${greenestCostInr.toLocaleString('en-IN')}`,
    emissionsKg: greenestEmissionsKg,
    emissionsFormatted: `${greenestEmissionsKg} kg CO₂e`,
    co2SavingsPercent: greenestSavingsPercent,
    color: '#10B981', // Emerald Green
    glowColor: 'rgba(16, 185, 129, 0.7)',
    description: `Audited CEA baseline v19.0 emission standard. Cuts carbon by ~${greenestSavingsPercent}% over conventional transit.`,
    highlightTag: 'EcoRoute Star',
    coordinates: roadCoords
  };

  return {
    distanceKm: dist,
    fastest,
    economical,
    greenest,
    all: [fastest, economical, greenest]
  };
}
