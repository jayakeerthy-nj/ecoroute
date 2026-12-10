import React, { useState, useEffect, useMemo } from 'react';
import type { DestinationSummary, ItineraryTwinComparison } from '../../types';
import { api } from '../../lib/api';
import { Bookmark, CheckCircle2, ChevronDown, ChevronUp, Train, Car, Plane, Zap, IndianRupee, Leaf, Check, ArrowLeftRight, MapPin } from 'lucide-react';
import { DestinationMap } from '../destinations/DestinationMap';
import { BestTimeWeatherSection } from './BestTimeWeatherSection';
import { computeMultiRoutes, formatTransitDuration } from '../../lib/routeComparison';
import { PlaceSearchInput, type PlaceOption } from '../ui/place-search-input';

const ORIGIN_HUBS: Record<string, { name: string; lat: number; lng: number }> = {
  "delhi": { name: "Delhi NCR (Northern Hub)", lat: 28.6139, lng: 77.2090 },
  "bengaluru": { name: "Bengaluru (Southern Hub)", lat: 12.9716, lng: 77.5946 },
  "mumbai": { name: "Mumbai (Western Hub)", lat: 19.0760, lng: 72.8777 },
  "kolkata": { name: "Kolkata (Eastern Hub)", lat: 22.5726, lng: 88.3639 },
  "chennai": { name: "Chennai (Coromandel Hub)", lat: 13.0827, lng: 80.2707 },
  "hyderabad": { name: "Hyderabad (Deccan Hub)", lat: 17.3850, lng: 78.4867 },
  "pune": { name: "Pune (Sahyadri Hub)", lat: 18.5204, lng: 73.8567 },
  "kochi": { name: "Kochi (Malabar Hub)", lat: 9.9312, lng: 76.2673 },
  "jaipur": { name: "Jaipur (Aravalli Hub)", lat: 26.9124, lng: 75.7873 },
  "chandigarh": { name: "Chandigarh (Foothills Hub)", lat: 30.7333, lng: 76.7794 },
  "guwahati": { name: "Guwahati (North-East Hub)", lat: 26.1445, lng: 91.7362 }
};

interface Props {
  destinations: DestinationSummary[];
  initialDestination?: DestinationSummary | null;
  onTripSaved?: () => void;
}

export const EcoImpactTwin: React.FC<Props> = ({
  destinations,
  initialDestination,
  onTripSaved
}) => {
  const [selectedDestId, setSelectedDestId] = useState<number | null>(
    initialDestination ? initialDestination.id : null
  );
  const [customDest, setCustomDest] = useState<{ name: string; lat: number; lng: number } | null>(null);
  const [originPlace, setOriginPlace] = useState<{ name: string; lat: number; lng: number } | null>(null);
  const [baselineMode, setBaselineMode] = useState<string>("diesel_suv");
  const [occupancy, setOccupancy] = useState<number>(1);
  const [comparison, setComparison] = useState<ItineraryTwinComparison | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);
  const [showAssumptions, setShowAssumptions] = useState<boolean>(false);

  // Live Multi-Route Map State in Simulator
  const [routeCoords, setRouteCoords] = useState<[number, number][]>([]);
  const [roadDistanceKm, setRoadDistanceKm] = useState<number>(0);
  const [roadDurationMins, setRoadDurationMins] = useState<number>(0);
  const [isRoadVerified, setIsRoadVerified] = useState<boolean>(false);
  const [activeRouteFilter, setActiveRouteFilter] = useState<'all' | 'fastest' | 'economical' | 'greenest'>('all');

  const matchedDbDest = selectedDestId !== null ? destinations.find(d => d.id === selectedDestId) || null : null;
  const currentDest = useMemo(() => {
    if (!customDest) return matchedDbDest;
    return {
      id: -1,
      name: customDest.name,
      slug: customDest.name.toLowerCase().replace(/\s+/g, '-'),
      state: 'India',
      region: 'Custom Route',
      latitude: customDest.lat,
      longitude: customDest.lng,
      short_description: customDest.name,
      primary_category: 'Custom',
      estimated_entry_cost_inr: null,
      accessibility_features: '',
      is_accessible: true,
      is_closed: false,
      closure_reason: null,
      image_url: null,
      image_attribution: null,
      verification_status: 'Live Geocoded',
    };
  }, [customDest, matchedDbDest]);
  const currentOrigin = originPlace;
  const stableOriginCoords = useMemo<[number, number]>(
    () => [currentOrigin?.lat ?? 12.9716, currentOrigin?.lng ?? 77.5946],
    [currentOrigin?.lat, currentOrigin?.lng]
  );
  const quickOrigins: PlaceOption[] = useMemo(
    () =>
      Object.values(ORIGIN_HUBS).map((h) => ({
        name: h.name,
        subtitle: 'India Transit Hub',
        lat: h.lat,
        lng: h.lng,
        source: 'hub',
      })),
    []
  );
  const quickDests: PlaceOption[] = useMemo(
    () =>
      destinations.map((d) => ({
        name: d.name,
        subtitle: `${d.state} · ${d.primary_category}`,
        lat: d.latitude,
        lng: d.longitude,
        source: 'destination',
        destination_id: d.id,
      })),
    [destinations]
  );

  useEffect(() => {
    if (initialDestination) {
      setCustomDest(null);
      setSelectedDestId(initialDestination.id);
    }
  }, [initialDestination]);

  // Run Backend Eco-Twin Simulation
  useEffect(() => {
    if (!originPlace || (!customDest && selectedDestId === null)) {
      setComparison(null);
      return;
    }

    let isMounted = true;
    async function runComparison() {
      if (!originPlace) return;
      setLoading(true);
      setSavedSuccess(false);
      try {
        const res = await api.compareEcoTwin(
          customDest
            ? {
                custom_dest_name: customDest.name,
                custom_dest_lat: customDest.lat,
                custom_dest_lng: customDest.lng,
                baseline_mode: baselineMode,
                baseline_occupancy: occupancy,
                origin_lat: originPlace.lat,
                origin_lng: originPlace.lng,
                verified_distance_km: roadDistanceKm > 0 ? roadDistanceKm : undefined,
                verified_duration_minutes: roadDurationMins > 0 ? roadDurationMins : undefined,
              }
            : {
                baseline_destination_id: selectedDestId ?? undefined,
                baseline_mode: baselineMode,
                baseline_occupancy: occupancy,
                origin_lat: originPlace.lat,
                origin_lng: originPlace.lng,
                verified_distance_km: roadDistanceKm > 0 ? roadDistanceKm : undefined,
                verified_duration_minutes: roadDurationMins > 0 ? roadDurationMins : undefined,
              }
        );
        if (isMounted) {
          setComparison(res);
          setLoading(false);
        }
      } catch (err) {
        if (isMounted) setLoading(false);
      }
    }

    runComparison();
    return () => { isMounted = false; };
  }, [selectedDestId, customDest, originPlace, baselineMode, occupancy, roadDistanceKm, roadDurationMins]);

  // Fetch OpenRouteService Route Coordinates for Map
  useEffect(() => {
    if (!currentDest || !currentOrigin) {
      setRouteCoords([]);
      setRoadDistanceKm(0);
      setRoadDurationMins(0);
      return;
    }

    let isMounted = true;
    async function fetchSimulatorRoadRoute() {
      if (!currentDest || !currentOrigin) return;
      try {
        const est = await api.estimateRoute({
          origin_name: currentOrigin.name,
          dest_name: currentDest.name,
          origin_lat: currentOrigin.lat,
          origin_lng: currentOrigin.lng,
          dest_lat: currentDest.latitude,
          dest_lng: currentDest.longitude,
          mode: 'petrol_car',
          is_return: false
        });
        if (isMounted) {
          setRoadDistanceKm(est.distance_km);
          setRoadDurationMins(est.duration_minutes);
          setRouteCoords((est.route_coordinates as [number, number][]) || []);
          setIsRoadVerified(est.is_road_network_route || false);
        }
      } catch (err) {
        console.warn("Could not fetch simulator road geometry:", err);
      }
    }

    fetchSimulatorRoadRoute();
    return () => { isMounted = false; };
  }, [selectedDestId, originPlace, currentDest, currentOrigin]);

  // Compute Multi-Route Details (Fastest, Economical, Greenest + Selected Mode/Occupancy)
  const multiRoutes = useMemo(() => {
    if (!currentDest || !currentOrigin) return null;
    return computeMultiRoutes({
      originCoords: [currentOrigin.lat, currentOrigin.lng],
      destCoords: [currentDest.latitude, currentDest.longitude],
      distanceKm: roadDistanceKm || comparison?.baseline.distance_km || 250,
      roadDurationMins: roadDurationMins || undefined,
      baseRouteCoords: routeCoords,
      selectedMode: baselineMode,
      occupancy
    });
  }, [currentDest, currentOrigin, roadDistanceKm, roadDurationMins, comparison, routeCoords, baselineMode, occupancy]);

  const handleSaveTrip = async () => {
    if (!comparison) return;
    try {
      await api.saveTrip({
        title: `Trip to ${comparison.twin.destination_name}`,
        trip_data_json: comparison,
        notes: `Selected Eco-Twin: Saves ${comparison.comparison.emissions_saved_kg_co2e || 0} kg CO2e.`
      });
      setSavedSuccess(true);
      if (onTripSaved) onTripSaved();
    } catch (err) {
      alert("Failed to save trip: " + (err as Error).message);
    }
  };

  return (
    <div className="content-container page-section-pad">
      {/* Editorial Header */}
      <div style={{ marginBottom: '28px' }}>
        <span className="eyebrow">Interactive Simulation Engine</span>
        <h1 style={{ fontSize: 'clamp(2rem, 3.5vw, 2.8rem)' }}>
          Eco-Twin <span className="italic-accent">Simulator</span>
        </h1>
        <p style={{ marginTop: '8px', fontSize: '1.05rem' }}>
          Simulate multi-modal transit across the subcontinent. Compare fastest, most economical, and low-carbon routes with live OpenRouteService geometry.
        </p>
      </div>

      {/* MakeMyTrip-Inspired Top Horizontal Search & Controls Card */}
      <div
        className="editorial-card"
        style={{ padding: '22px 24px', marginBottom: '28px', overflow: 'visible', position: 'relative', zIndex: 50 }}
      >
        {/* Row 1: Mode Tabs & Occupancy / Priority */}
        <div className="simulator-controls-row">
          <div className="segmented-control" style={{ flexWrap: 'wrap' }}>
            {[
              { id: 'diesel_suv', label: 'Diesel SUV' },
              { id: 'petrol_car', label: 'Petrol Car' },
              { id: 'diesel_bus', label: 'Intercity Bus' },
              { id: 'carpool_ev', label: 'Carpool EV' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setBaselineMode(m.id)}
                className={`segmented-btn ${baselineMode === m.id ? 'active' : ''}`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--color-ink-muted)' }}>
                Passengers
              </span>
              <input
                type="range"
                min="1"
                max="6"
                value={occupancy}
                onChange={(e) => setOccupancy(Number(e.target.value))}
                className="field-slider"
                style={{ width: '96px' }}
              />
              <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--color-primary)', minWidth: '22px' }}>
                {occupancy}
              </span>
            </div>

            <div className="segmented-control">
              <button
                type="button"
                onClick={() => setActiveRouteFilter('fastest')}
                className={`segmented-btn ${activeRouteFilter === 'fastest' ? 'active' : ''}`}
                style={{ color: activeRouteFilter === 'fastest' ? '#0284C7' : undefined }}
              >
                Fastest
              </button>
              <button
                type="button"
                onClick={() => setActiveRouteFilter('economical')}
                className={`segmented-btn ${activeRouteFilter === 'economical' ? 'active' : ''}`}
                style={{ color: activeRouteFilter === 'economical' ? '#D97706' : undefined }}
              >
                Economical
              </button>
              <button
                type="button"
                onClick={() => setActiveRouteFilter('greenest')}
                className={`segmented-btn ${activeRouteFilter === 'greenest' ? 'active' : ''}`}
                style={{ color: activeRouteFilter === 'greenest' ? '#059669' : undefined }}
              >
                Greenest
              </button>
              <button
                type="button"
                onClick={() => setActiveRouteFilter('all')}
                className={`segmented-btn ${activeRouteFilter === 'all' ? 'active' : ''}`}
              >
                All 3
              </button>
            </div>
          </div>
        </div>

        {/* Row 2: Horizontal From <-> To Search Bar */}
        <div className="simulator-search-grid" style={{ marginTop: '18px', paddingTop: '18px', borderTop: '1px solid var(--border-hairline)' }}>
          <PlaceSearchInput
            label="From"
            value={originPlace?.name || ''}
            placeholder="Select origin city or station"
            quickPlaces={quickOrigins}
            icon="origin"
            onTextChange={(val) => {
              if (!val.trim()) setOriginPlace(null);
            }}
            onSelect={(p) => setOriginPlace({ name: p.name, lat: p.lat, lng: p.lng })}
          />

          <button
            type="button"
            title="Swap From and To"
            aria-label="Swap From and To"
            className="btn-secondary"
            style={{ width: '44px', height: '44px', padding: 0 }}
            onClick={() => {
              if (!currentOrigin || !currentDest) return;
              const prevOrigin = currentOrigin;
              setOriginPlace({ name: currentDest.name, lat: currentDest.latitude, lng: currentDest.longitude });
              setCustomDest({ name: prevOrigin.name, lat: prevOrigin.lat, lng: prevOrigin.lng });
              setSelectedDestId(null);
            }}
          >
            <ArrowLeftRight size={15} strokeWidth={1.6} />
          </button>

          <PlaceSearchInput
            label="To"
            value={currentDest?.name || ''}
            placeholder="Select destination or park (e.g. Ooty, Ziro, Goa)"
            quickPlaces={quickDests}
            icon="dest"
            onTextChange={(val) => {
              if (!val.trim()) {
                setCustomDest(null);
                setSelectedDestId(null);
              }
            }}
            onSelect={(p) => {
              if (p.destination_id) {
                setCustomDest(null);
                setSelectedDestId(p.destination_id);
              } else {
                setCustomDest({ name: p.name, lat: p.lat, lng: p.lng });
              }
            }}
          />
        </div>
      </div>

      {/* Prompt State when From or To is not yet chosen */}
      {(!currentOrigin || !currentDest) ? (
        <div className="editorial-card" style={{ padding: '48px 24px', textAlign: 'center' }}>
          <div style={{ display: 'inline-flex', width: '44px', height: '44px', borderRadius: '12px', background: 'var(--color-primary-tint)', color: 'var(--color-primary)', alignItems: 'center', justifyContent: 'center', marginBottom: '12px' }}>
            <MapPin size={20} strokeWidth={1.6} />
          </div>
          <h3 style={{ fontSize: '1.18rem', marginBottom: '6px' }}>Select your origin and destination</h3>
          <p style={{ fontSize: '0.92rem', color: 'var(--color-ink-muted)', margin: '0 auto', maxWidth: '46ch' }}>
            Choose a departure city in <b>From</b> and a destination in <b>To</b> above to compare Fastest, Economical, and Greenest routes with verified CO₂e savings.
          </p>
        </div>
      ) : (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* 1. Interactive Simulator Map + Route Itinerary Summary */}
          {currentDest && currentOrigin && (
            <DestinationMap
              destinations={destinations}
              selectedDestination={currentDest}
              onSelectDestination={(d) => {
                setCustomDest(null);
                setSelectedDestId(d.id);
              }}
              originName={currentOrigin.name}
              originCoords={stableOriginCoords}
              destName={currentDest.name}
              distanceKm={roadDistanceKm || comparison?.baseline.distance_km || 250}
              roadDurationMins={roadDurationMins || undefined}
              selectedMode={baselineMode}
              occupancy={occupancy}
              routeCoords={routeCoords}
              isRoadVerified={isRoadVerified}
              activeRouteType={activeRouteFilter}
              onRouteChange={(r) => setActiveRouteFilter(r)}
              height="410px"
              showComparisonPanel={true}
              summaryLayout="split"
            />
          )}

          {/* 2. Multi-Route Corridor Comparison Cards */}
          {multiRoutes && (
            <div className="editorial-card" style={{ padding: '24px' }}>
              <div style={{ marginBottom: '16px' }}>
                <h3 style={{ fontSize: '1.2rem', margin: 0 }}>
                  Corridor Transit Options
                </h3>
              </div>

              {/* Selected Mode + Passenger Footprint Live Summary */}
              <div style={{
                marginBottom: '16px',
                padding: '14px 16px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-surface-warm)',
                border: '1px solid var(--border-hairline)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
                fontVariantNumeric: 'tabular-nums'
              }}>
                <div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--color-ink-muted)', fontWeight: 500 }}>
                    Your Selected Mode · {multiRoutes.occupancy} {multiRoutes.occupancy === 1 ? 'Passenger' : 'Passengers'}
                  </div>
                  <div style={{ fontSize: '0.96rem', fontWeight: 600, color: 'var(--color-ink)', marginTop: '2px' }}>
                    {multiRoutes.selected.modeLabel} · {multiRoutes.selected.durationFormatted}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--color-ink-muted)', marginTop: '2px' }}>
                    {multiRoutes.selected.isOccupancyAdjusted
                      ? `Vehicle total ${multiRoutes.selected.totalGroupEmissionsKg} kg CO₂e split across ${multiRoutes.occupancy} passenger(s)`
                      : `Per-passenger seat factor (group total ${multiRoutes.selected.totalGroupEmissionsKg} kg CO₂e)`}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--color-terracotta)' }}>
                    {multiRoutes.selected.emissionsFormatted} <span style={{ fontSize: '0.78rem', fontWeight: 500 }}>/ pax</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--color-ink-muted)' }}>
                    Est. {multiRoutes.selected.costFormatted}
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: '14px' }}>
                {/* Fastest Route Card */}
                <div
                  onClick={() => setActiveRouteFilter('fastest')}
                  style={{
                    padding: '16px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: activeRouteFilter === 'fastest' ? 'rgba(56, 189, 248, 0.12)' : 'var(--bg-surface-warm)',
                    border: `2px solid ${activeRouteFilter === 'fastest' ? '#38BDF8' : 'var(--border-hairline)'}`,
                    cursor: 'pointer',
                    transition: 'background-color var(--transition-fast), border-color var(--transition-fast)',
                    position: 'relative'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{
                      backgroundColor: '#0284C7',
                      color: '#FFFFFF',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: '6px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}>
                      <Zap size={12} strokeWidth={1.5} /> Fastest
                    </span>
                    {activeRouteFilter === 'fastest' && <Check size={14} strokeWidth={1.5} color="#0284C7" />}
                  </div>

                  <h4 style={{ fontSize: '0.96rem', margin: '6px 0 10px' }}>
                    {multiRoutes.fastest.modeLabel}
                  </h4>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.82rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--color-ink-muted)' }}>Duration:</span>
                      <b style={{ color: 'var(--color-ink)', fontSize: '0.92rem' }}>{multiRoutes.fastest.durationFormatted}</b>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--color-ink-muted)' }}>Est. Fare:</span>
                      <b>{multiRoutes.fastest.costFormatted}</b>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--color-ink-muted)' }}>Emissions (/pax):</span>
                      <span>{multiRoutes.fastest.emissionsFormatted}</span>
                    </div>
                    {multiRoutes.occupancy > 1 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: 'var(--color-ink-muted)' }}>
                        <span>Group ({multiRoutes.occupancy} pax):</span>
                        <span>{multiRoutes.fastest.totalGroupEmissionsKg} kg CO₂e</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Most Economical Route Card */}
                <div
                  onClick={() => setActiveRouteFilter('economical')}
                  style={{
                    padding: '16px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: activeRouteFilter === 'economical' ? 'rgba(245, 158, 11, 0.12)' : 'var(--bg-surface-warm)',
                    border: `2px solid ${activeRouteFilter === 'economical' ? '#F59E0B' : 'var(--border-hairline)'}`,
                    cursor: 'pointer',
                    transition: 'background-color var(--transition-fast), border-color var(--transition-fast)',
                    position: 'relative'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{
                      backgroundColor: '#D97706',
                      color: '#FFFFFF',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: '6px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}>
                      <IndianRupee size={12} strokeWidth={1.5} /> Economical
                    </span>
                    {activeRouteFilter === 'economical' && <Check size={14} strokeWidth={1.5} color="#D97706" />}
                  </div>

                  <h4 style={{ fontSize: '0.96rem', margin: '6px 0 10px' }}>
                    {multiRoutes.economical.modeLabel}
                  </h4>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.82rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--color-ink-muted)' }}>Est. Fare:</span>
                      <b style={{ color: 'var(--color-caution)', fontSize: '0.92rem' }}>{multiRoutes.economical.costFormatted}</b>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--color-ink-muted)' }}>Duration:</span>
                      <b>{multiRoutes.economical.durationFormatted}</b>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--color-ink-muted)' }}>Emissions (/pax):</span>
                      <span>{multiRoutes.economical.emissionsFormatted}</span>
                    </div>
                    {multiRoutes.occupancy > 1 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: 'var(--color-ink-muted)' }}>
                        <span>Group ({multiRoutes.occupancy} pax):</span>
                        <span>{multiRoutes.economical.totalGroupEmissionsKg} kg CO₂e</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Greenest Route Card */}
                <div
                  onClick={() => setActiveRouteFilter('greenest')}
                  style={{
                    padding: '16px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: activeRouteFilter === 'greenest' ? 'rgba(16, 185, 129, 0.12)' : 'var(--bg-surface-warm)',
                    border: `2px solid ${activeRouteFilter === 'greenest' ? '#10B981' : 'var(--border-hairline)'}`,
                    cursor: 'pointer',
                    transition: 'background-color var(--transition-fast), border-color var(--transition-fast)',
                    position: 'relative'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{
                      backgroundColor: '#059669',
                      color: '#FFFFFF',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: '6px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}>
                      <Leaf size={12} strokeWidth={1.5} /> Greenest
                    </span>
                    {activeRouteFilter === 'greenest' && <Check size={14} strokeWidth={1.5} color="#059669" />}
                  </div>

                  <h4 style={{ fontSize: '0.96rem', margin: '6px 0 10px' }}>
                    {multiRoutes.greenest.modeLabel}
                  </h4>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.82rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--color-ink-muted)' }}>Emissions (/pax):</span>
                      <b style={{ color: 'var(--color-primary)', fontSize: '0.92rem' }}>{multiRoutes.greenest.emissionsFormatted}</b>
                    </div>
                    {multiRoutes.occupancy > 1 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: 'var(--color-ink-muted)' }}>
                        <span>Group ({multiRoutes.occupancy} pax):</span>
                        <span>{multiRoutes.greenest.totalGroupEmissionsKg} kg CO₂e</span>
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--color-ink-muted)' }}>Duration:</span>
                      <b>{multiRoutes.greenest.durationFormatted}</b>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--color-ink-muted)' }}>Est. Fare:</span>
                      <b>{multiRoutes.greenest.costFormatted}</b>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2.5 Best Time to Visit & Live Weather */}
          {currentDest && <BestTimeWeatherSection destination={currentDest} />}

          {/* 3. Before/After Baseline vs Twin Simulation Cards */}
          {loading ? (
            <div className="editorial-card" style={{ padding: '60px 24px', textAlign: 'center' }}>
              <div style={{ color: 'var(--color-ink-muted)' }}>Computing OpenRouteService transit geometry & CEA emission factors...</div>
            </div>
          ) : comparison ? (
            <>
              {/* Comparative Stat Cards */}
              <div className="twin-pair-grid">
                {/* Baseline Card */}
                <div className="editorial-card" style={{ padding: '24px', borderLeft: '3px solid var(--color-caution)' }}>
                  <span className="eyebrow" style={{ color: 'var(--color-caution)' }}>Current Target</span>
                  <h3 style={{ fontSize: '1.25rem', margin: '4px 0 16px' }}>{comparison.baseline.destination_name}</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.88rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--color-ink-muted)' }}>Mode:</span>
                      <b>{comparison.baseline.mode.replace('_', ' ').toUpperCase()}</b>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--color-ink-muted)' }}>Distance:</span>
                      <b>{comparison.baseline.distance_km} km</b>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--color-ink-muted)' }}>Est. Duration:</span>
                      <b>{formatTransitDuration(comparison.baseline.duration_minutes)}</b>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--color-ink-muted)' }}>Passengers:</span>
                      <b>{occupancy} {comparison.baseline.occupancy_adjusted ? '(vkm shared)' : '(pkm per seat)'}</b>
                    </div>
                  </div>

                  <div style={{
                    marginTop: '16px',
                    padding: '16px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-surface-warm)',
                    textAlign: 'center',
                    fontVariantNumeric: 'tabular-nums'
                  }}>
                    <span style={{ fontSize: '0.78rem', color: 'var(--color-ink-muted)' }}>Per-Passenger Footprint</span>
                    <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--color-ink)', margin: '4px 0' }}>
                      {comparison.baseline.emissions_kg_co2e} <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>kg CO₂e</span>
                    </div>
                    {occupancy > 1 && comparison.baseline.total_group_emissions_kg_co2e != null && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--color-ink-muted)' }}>
                        Total for {occupancy} passengers: <b>{comparison.baseline.total_group_emissions_kg_co2e} kg CO₂e</b>
                      </div>
                    )}
                  </div>
                </div>

                {/* Eco-Twin Alternative Card */}
                <div className="editorial-card" style={{ padding: '24px', borderLeft: '3px solid var(--color-primary)' }}>
                  <span className="eyebrow" style={{ color: 'var(--color-primary)' }}>
                    {comparison.comparison.is_twin_truly_greener ? 'Recommended Eco-Twin' : 'Eco-Twin Benchmark'}
                  </span>
                  <h3 style={{ fontSize: '1.25rem', margin: '4px 0 16px' }}>{comparison.twin.destination_name}</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.88rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--color-ink-muted)' }}>Optimized Mode:</span>
                      <b style={{ color: 'var(--color-primary)' }}>{comparison.twin.mode.replace('_', ' ').toUpperCase()}</b>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--color-ink-muted)' }}>Distance:</span>
                      <b>{comparison.twin.distance_km} km</b>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--color-ink-muted)' }}>Est. Duration:</span>
                      <b>{formatTransitDuration(comparison.twin.duration_minutes)}</b>
                    </div>
                  </div>

                  <div style={{
                    marginTop: '16px',
                    padding: '16px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: comparison.comparison.is_twin_truly_greener ? 'var(--color-primary-tint)' : 'var(--bg-surface-warm)',
                    textAlign: 'center',
                    fontVariantNumeric: 'tabular-nums'
                  }}>
                    <span style={{
                      fontSize: '0.78rem',
                      color: comparison.comparison.is_twin_truly_greener ? 'var(--color-primary)' : 'var(--color-ink-muted)',
                      fontWeight: 600
                    }}>
                      {comparison.comparison.is_twin_truly_greener
                        ? `Saves ${comparison.comparison.reduction_percentage}% CO₂e vs selected mode`
                        : 'Selected mode is already lower carbon per passenger'}
                    </span>
                    <div style={{
                      fontSize: '1.8rem',
                      fontWeight: 700,
                      color: comparison.comparison.is_twin_truly_greener ? 'var(--color-primary)' : 'var(--color-ink)',
                      margin: '4px 0'
                    }}>
                      {comparison.twin.emissions_kg_co2e} <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>kg CO₂e</span>
                    </div>
                    {occupancy > 1 && comparison.twin.total_group_emissions_kg_co2e != null && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--color-ink-muted)' }}>
                        Total for {occupancy} passengers: <b>{comparison.twin.total_group_emissions_kg_co2e} kg CO₂e</b>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Multi-Mode Before/After Comparison Chart */}
              <div className="editorial-card" style={{ padding: '24px' }}>
                <h4 style={{ fontSize: '1.05rem', marginBottom: '16px' }}>
                  Subcontinent Transit Footprint Comparison (kg CO₂e / passenger)
                </h4>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {/* Flight Benchmark */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: '4px' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Plane size={15} strokeWidth={1.5} /> Domestic Flight (0.133 kg/pkm + LTO)
                      </span>
                      <b>~{Math.round(comparison.baseline.distance_km * 0.133 + 28)} kg CO₂e</b>
                    </div>
                    <div style={{ height: '8px', background: 'var(--border-hairline)', borderRadius: '4px', overflow: 'hidden' }}>
                      <div style={{ width: '100%', height: '100%', background: '#EF4444' }} />
                    </div>
                  </div>

                  {/* Selected Baseline */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: '4px' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Car size={15} strokeWidth={1.5} /> {comparison.baseline.mode.replace('_', ' ').toUpperCase()} (Baseline)
                      </span>
                      <b>{comparison.baseline.emissions_kg_co2e} kg CO₂e</b>
                    </div>
                    <div style={{ height: '8px', background: 'var(--border-hairline)', borderRadius: '4px', overflow: 'hidden' }}>
                      <div style={{
                        width: `${Math.min(100, Math.round(((comparison.baseline.emissions_kg_co2e || 0) / (comparison.baseline.distance_km * 0.133 + 28)) * 100))}%`,
                        height: '100%',
                        background: 'var(--color-terracotta)'
                      }} />
                    </div>
                  </div>

                  {/* Eco-Twin Rail / Low-Carbon Route */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: '4px' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--color-primary)', fontWeight: 600 }}>
                        <Train size={15} strokeWidth={1.5} /> {comparison.twin.destination_name} via {comparison.twin.mode.replace('_', ' ').toUpperCase()} (Eco-Twin)
                      </span>
                      <b style={{ color: 'var(--color-primary)' }}>{comparison.twin.emissions_kg_co2e || 0} kg CO₂e</b>
                    </div>
                    <div style={{ height: '8px', background: 'var(--border-hairline)', borderRadius: '4px', overflow: 'hidden' }}>
                      <div style={{
                        width: `${Math.min(100, Math.max(8, Math.round(((comparison.twin.emissions_kg_co2e || 0) / (comparison.baseline.distance_km * 0.133 + 28)) * 100)))}%`,
                        height: '100%',
                        background: 'var(--color-primary)'
                      }} />
                    </div>
                  </div>
                </div>

                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginTop: '20px',
                  paddingTop: '16px',
                  borderTop: '1px solid var(--border-hairline)'
                }}>
                  <span style={{ fontSize: '0.82rem', color: 'var(--color-ink-muted)' }}>
                    Saved footprint equals ~{(((comparison.comparison.emissions_saved_kg_co2e || 0)) * 1.8).toFixed(0)} days of average Indian residential power.
                  </span>

                  <button
                    onClick={handleSaveTrip}
                    className="btn-primary"
                    disabled={savedSuccess}
                  >
                    {savedSuccess ? (
                      <>
                        <CheckCircle2 size={16} strokeWidth={1.5} />
                        <span>Saved to My Trips</span>
                      </>
                    ) : (
                      <>
                        <Bookmark size={16} strokeWidth={1.5} />
                        <span>Save Journey</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Collapsible Assumptions Used */}
              <div className="editorial-card" style={{ padding: '18px 24px' }}>
                <button
                  type="button"
                  onClick={() => setShowAssumptions(!showAssumptions)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: 'transparent',
                    border: 'none',
                    padding: 0,
                    textAlign: 'left'
                  }}
                >
                  <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--color-ink)' }}>
                    How this is calculated (Assumptions & Data Sources)
                  </span>
                  {showAssumptions ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>

                {showAssumptions && (
                  <div style={{ marginTop: '14px', paddingTop: '14px', borderTop: '1px solid var(--border-hairline)', fontSize: '0.84rem', color: 'var(--color-ink-muted)', lineHeight: 1.6 }}>
                    <p style={{ marginBottom: '8px' }}>
                      • <b>Empirical Highway Geometry:</b> Routing calculated via OpenRouteService driving-car profile, capturing true road curvature rather than great-circle (straight-line) distance.
                    </p>
                    <p style={{ marginBottom: '8px' }}>
                      • <b>Central Electricity Authority (CEA) Baseline:</b> Electric rail and EV charging factors correspond to CEA India CO₂ Baseline Database User Guide v19.0 (0.716 kg CO₂/kWh national grid average).
                    </p>
                    <p>
                      • <b>Pkm vs Vkm Rule:</b> Public transport coach factors (0.068 kg CO₂e/pkm) are pre-apportioned per passenger and not subject to occupancy division.
                    </p>
                  </div>
                )}
              </div>
            </>
          ) : null}
      </div>
      )}
    </div>
  );
};
