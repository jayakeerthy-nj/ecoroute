import React, { useEffect, useRef, useState, useMemo } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { DestinationSummary } from '../../types';
import { Navigation, Layers, Zap, IndianRupee, Leaf, Check, SlidersHorizontal, Clock, Maximize2 } from 'lucide-react';
import { computeMultiRoutes, extractRouteSummary, type MultiRouteOption } from '../../lib/routeComparison';

interface Props {
  destinations: DestinationSummary[];
  selectedDestination?: DestinationSummary | null;
  onSelectDestination: (dest: DestinationSummary) => void;
  routeCoords?: [number, number][];
  distanceKm?: number;
  originName?: string;
  originCoords?: [number, number];
  destName?: string;
  isRoadVerified?: boolean;
  roadDurationMins?: number;
  selectedMode?: string;
  occupancy?: number;
  activeRouteType?: 'all' | 'fastest' | 'economical' | 'greenest';
  onRouteChange?: (type: 'all' | 'fastest' | 'economical' | 'greenest') => void;
  height?: string;
  showComparisonPanel?: boolean;
  summaryLayout?: 'split' | 'stacked';
}

// Major national wildlife sanctuary polygon approximations for interactive overlay
const SANCTUARY_POLYGONS = [
  { name: "Jim Corbett NP Core", coords: [[29.40, 78.70], [29.40, 79.05], [29.65, 79.15], [29.70, 78.85], [29.55, 78.65], [29.40, 78.70]] },
  { name: "Valley of Flowers Biosphere", coords: [[30.65, 79.50], [30.65, 79.65], [30.80, 79.70], [30.82, 79.52], [30.72, 79.48], [30.65, 79.50]] },
  { name: "Kaziranga Floodplain Core", coords: [[26.50, 92.95], [26.55, 93.45], [26.75, 93.60], [26.78, 93.15], [26.65, 92.90], [26.50, 92.95]] },
  { name: "Sundarbans Mangrove Delta", coords: [[21.60, 88.50], [21.60, 89.15], [22.30, 89.15], [22.30, 88.65], [21.90, 88.45], [21.60, 88.50]] },
  { name: "Ranthambore Tiger Reserve", coords: [[25.90, 76.35], [25.90, 76.65], [26.20, 76.70], [26.22, 76.40], [26.05, 76.30], [25.90, 76.35]] },
  { name: "Bandipur & Nagarhole Complex", coords: [[11.60, 76.45], [11.60, 76.75], [11.85, 76.85], [11.90, 76.55], [11.75, 76.40], [11.60, 76.45]] },
  { name: "Periyar Tiger Reserve", coords: [[9.25, 76.95], [9.25, 77.35], [9.65, 77.40], [9.70, 77.05], [9.45, 76.90], [9.25, 76.95]] },
  { name: "Kaas Plateau Laterite Zone", coords: [[17.68, 73.78], [17.68, 73.86], [17.75, 73.87], [17.76, 73.80], [17.68, 73.78]] },
  { name: "Hemis High Altitude Reserve", coords: [[33.60, 77.10], [33.60, 77.75], [34.20, 77.85], [34.25, 77.20], [33.90, 77.05], [33.60, 77.10]] }
];

export const DestinationMap: React.FC<Props> = ({
  destinations,
  selectedDestination,
  onSelectDestination,
  routeCoords,
  distanceKm,
  originName = "Bengaluru",
  originCoords = [12.9716, 77.5946],
  destName,
  isRoadVerified = true,
  roadDurationMins,
  selectedMode = 'diesel_suv',
  occupancy = 1,
  activeRouteType,
  onRouteChange,
  height = '420px',
  showComparisonPanel = true,
  summaryLayout = 'stacked'
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const boundsRef = useRef<L.LatLngBounds | null>(null);
  const lastFitKeyRef = useRef<string>('');
  const [showBuffers, setShowBuffers] = useState<boolean>(true);
  const [internalRouteFilter, setInternalRouteFilter] = useState<'all' | 'fastest' | 'economical' | 'greenest'>('all');

  const currentRouteFilter = activeRouteType !== undefined ? activeRouteType : internalRouteFilter;

  const handleFilterChange = (filter: 'all' | 'fastest' | 'economical' | 'greenest') => {
    setInternalRouteFilter(filter);
    if (onRouteChange) {
      onRouteChange(filter);
    }
  };

  // Compute multi-route choices for selected destination
  const multiRoutes = useMemo(() => {
    if (!selectedDestination || !originCoords) return null;
    return computeMultiRoutes({
      originCoords,
      destCoords: [selectedDestination.latitude, selectedDestination.longitude],
      distanceKm: distanceKm || 150,
      roadDurationMins,
      baseRouteCoords: routeCoords,
      selectedMode,
      occupancy
    });
  }, [selectedDestination, originCoords, distanceKm, roadDurationMins, routeCoords, selectedMode, occupancy]);

  const activeOption = multiRoutes
    ? (currentRouteFilter === 'all' ? multiRoutes.greenest : multiRoutes[currentRouteFilter])
    : null;

  const routeSummary = useMemo(() => {
    if (!selectedDestination || !originCoords || !multiRoutes || !activeOption) return null;
    const activeCoords =
      activeOption.coordinates && activeOption.coordinates.length >= 2
        ? activeOption.coordinates
        : routeCoords && routeCoords.length >= 2
          ? routeCoords
          : [originCoords, [selectedDestination.latitude, selectedDestination.longitude] as [number, number]];
    return extractRouteSummary({
      originName,
      destName: destName || selectedDestination.name,
      originCoords,
      destCoords: [selectedDestination.latitude, selectedDestination.longitude],
      routeCoords: activeCoords,
      totalDistanceKm: multiRoutes.distanceKm,
      totalDurationMins: activeOption.durationMins
    });
  }, [selectedDestination, originCoords, multiRoutes, activeOption, routeCoords, originName, destName]);

  // 1. Initialize Leaflet map once on mount and clean up on unmount
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || leafletMapRef.current) return;

    const map = L.map(container, {
      zoomControl: false,
      attributionControl: false,
      scrollWheelZoom: true,
      touchZoom: true,
      doubleClickZoom: true,
      boxZoom: true,
      zoomSnap: 0.5,
      zoomDelta: 0.5,
      wheelDebounceTime: 40,
      wheelPxPerZoomLevel: 80,
    }).setView([21.8, 78.9], 5);

    const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      subdomains: 'abc',
      keepBuffer: 4,
      updateWhenZooming: false,
      updateWhenIdle: true,
    }).addTo(map);
    void tileLayer;

    L.control.zoom({ position: 'topright' }).addTo(map);
    const layerGroup = L.layerGroup().addTo(map);

    leafletMapRef.current = map;
    layerGroupRef.current = layerGroup;

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        map.invalidateSize({ animate: false });
      });
      ro.observe(container);
    }

    return () => {
      if (ro) ro.disconnect();
      map.remove();
      leafletMapRef.current = null;
      layerGroupRef.current = null;
      lastFitKeyRef.current = '';
      boundsRef.current = null;
    };
  }, []);

  // 2. Update vector overlays without destroying map instance or resetting user zoom
  useEffect(() => {
    const map = leafletMapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();

    // 1. Render Protected Area Overlays if enabled
    if (showBuffers) {
      SANCTUARY_POLYGONS.forEach(sanctuary => {
        const poly = L.polygon(sanctuary.coords as L.LatLngExpression[], {
          color: '#10B981',
          fillColor: '#10B981',
          fillOpacity: 0.12,
          weight: 1.5,
          dashArray: '4, 6',
        }).addTo(layerGroup);

        poly.bindTooltip(`<span style="color:#10B981;font-weight:700;">Protected Zone:</span> ${sanctuary.name}`, {
          direction: 'center',
          className: 'dark-map-tooltip'
        });
      });
    }

    // 2. Custom Destination Icons
    const createDestIcon = (isSelected: boolean, category: string) => {
      const isWildlife = category.toLowerCase().includes("wildlife") || category.toLowerCase().includes("nature");
      const iconColor = isSelected ? '#10B981' : (isWildlife ? '#34D399' : '#F59E0B');
      const glowColor = isSelected ? 'rgba(16, 185, 129, 0.8)' : 'rgba(245, 158, 11, 0.5)';

      return L.divIcon({
        className: 'custom-div-icon',
        html: `
          <div style="
            width: ${isSelected ? '26px' : '18px'};
            height: ${isSelected ? '26px' : '18px'};
            background: ${iconColor};
            border: 2px solid #0B131B;
            border-radius: 50%;
            box-shadow: 0 0 12px ${glowColor};
            cursor: pointer;
          "></div>
        `,
        iconSize: [isSelected ? 26 : 18, isSelected ? 26 : 18],
        iconAnchor: [isSelected ? 13 : 9, isSelected ? 13 : 9]
      });
    };

    // 3. Origin Marker
    const originMarker = L.marker(originCoords, {
      icon: L.divIcon({
        className: 'origin-marker',
        html: `
          <div style="
            width: 22px;
            height: 22px;
            background: #06B6D4;
            border: 3px solid #FFFFFF;
            border-radius: 50%;
            box-shadow: 0 0 16px rgba(6, 182, 212, 0.9);
            display: flex;
            align-items: center;
            justify-content: center;
          ">
            <div style="width: 6px; height: 6px; background: #FFFFFF; border-radius: 50%;"></div>
          </div>
        `,
        iconSize: [22, 22],
        iconAnchor: [11, 11]
      }),
    }).addTo(layerGroup);
    originMarker.bindTooltip(`<b>Departure Hub:</b> ${originName}`, { permanent: false, direction: 'top', className: 'dark-map-tooltip' });

    // 4. Destination Markers across India
    destinations.forEach((dest) => {
      const isSelected = selectedDestination?.id === dest.id;
      const marker = L.marker([dest.latitude, dest.longitude], {
        icon: createDestIcon(isSelected, dest.primary_category),
      }).addTo(layerGroup);

      marker.on('click', () => {
        onSelectDestination(dest);
      });

      marker.bindTooltip(
        `<b>${dest.name}</b><br/><span style="color:#6EE7B7;">${dest.region}, ${dest.state}</span><br/><span style="color:#FBBF24;">${dest.primary_category}</span>`,
        { direction: 'top', className: 'dark-map-tooltip' }
      );
    });

    const destKey = selectedDestination
      ? `${selectedDestination.latitude.toFixed(4)},${selectedDestination.longitude.toFixed(4)}`
      : 'none';
    const fitKey = `${originCoords[0].toFixed(4)},${originCoords[1].toFixed(4)}->${destKey}:${routeCoords?.length ?? 0}`;

    const applyFitBounds = (bounds: L.LatLngBounds, padding: [number, number]) => {
      map.invalidateSize({ animate: false });
      const size = map.getSize();
      if (size.x > 0 && size.y > 0) {
        map.fitBounds(bounds, { padding, animate: false });
      } else {
        requestAnimationFrame(() => {
          map.invalidateSize({ animate: false });
          map.fitBounds(bounds, { padding, animate: false });
        });
      }
    };

    // 5. Draw Multi-Route Polylines (Fastest, Economical, Greenest)
    if (multiRoutes && multiRoutes.all.length > 0) {
      const allBoundsGroup: L.Polyline[] = [];

      const drawRoute = (option: MultiRouteOption, isPrimary: boolean, isDimmed: boolean) => {
        if (!option.coordinates || option.coordinates.length < 2) return;

        const weight = isPrimary ? 5.5 : (isDimmed ? 2.5 : 4.0);
        const opacity = isPrimary ? 0.98 : (isDimmed ? 0.35 : 0.85);

        if (isPrimary || currentRouteFilter === 'all') {
          L.polyline(option.coordinates, {
            color: option.glowColor,
            weight: weight + 5,
            opacity: isPrimary ? 0.45 : 0.25,
            lineCap: 'round',
          }).addTo(layerGroup);
        }

        const line = L.polyline(option.coordinates, {
          color: option.color,
          weight: weight,
          opacity: opacity,
          dashArray: option.dashArray,
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(layerGroup);

        line.bindTooltip(
          `<b>${option.badge}</b><br/>
           <span>${option.modeLabel}</span><br/>
           <b>Duration:</b> ${option.durationFormatted} • <b>Fare:</b> ${option.costFormatted}<br/>
           <b>Emissions:</b> <span style="color:#6EE7B7;">${option.emissionsFormatted}</span>`,
          { direction: 'top', className: 'dark-map-tooltip' }
        );

        line.on('click', () => {
          if (option.id !== 'selected') {
            handleFilterChange(option.id);
          }
        });

        allBoundsGroup.push(line);
      };

      if (currentRouteFilter === 'all') {
        drawRoute(multiRoutes.fastest, false, false);
        drawRoute(multiRoutes.economical, false, false);
        drawRoute(multiRoutes.greenest, true, false);
      } else {
        multiRoutes.all.forEach(opt => {
          const isMatch = opt.id === currentRouteFilter;
          drawRoute(opt, isMatch, !isMatch);
        });
      }

      if (allBoundsGroup.length > 0) {
        const featureGroup = L.featureGroup(allBoundsGroup);
        const bounds = featureGroup.getBounds();
        boundsRef.current = bounds;
        if (lastFitKeyRef.current !== fitKey) {
          lastFitKeyRef.current = fitKey;
          applyFitBounds(bounds, [45, 45]);
        }
      }

      // Subtle waypoint dots along the active corridor
      if (routeSummary && routeSummary.via.length > 0) {
        routeSummary.via.forEach((stop) => {
          const viaMarker = L.circleMarker([stop.lat, stop.lng], {
            radius: 5,
            color: '#0B131B',
            weight: 2,
            fillColor: '#E2E8F0',
            fillOpacity: 0.95,
          }).addTo(layerGroup);
          viaMarker.bindTooltip(
            `<b>Via ${stop.name}</b><br/><span style="color:#94A3B8;">~${stop.distanceKm} km · ${stop.etaFormatted}</span>`,
            { direction: 'top', className: 'dark-map-tooltip' }
          );
        });
      }
    } else if (selectedDestination) {
      const directCoords: [number, number][] = [
        originCoords,
        [selectedDestination.latitude, selectedDestination.longitude]
      ];
      const directLine = L.polyline(directCoords, {
        color: '#F59E0B',
        weight: 3,
        opacity: 0.7,
        dashArray: '6, 8',
      }).addTo(layerGroup);

      const bounds = directLine.getBounds();
      boundsRef.current = bounds;
      if (lastFitKeyRef.current !== fitKey) {
        lastFitKeyRef.current = fitKey;
        applyFitBounds(bounds, [60, 60]);
      }
    } else if (lastFitKeyRef.current !== fitKey) {
      lastFitKeyRef.current = fitKey;
      boundsRef.current = null;
      map.setView([21.8, 78.9], 5);
    }
  }, [destinations, selectedDestination, routeCoords, originCoords, originName, showBuffers, currentRouteFilter, multiRoutes, routeSummary]);

  return (
    <div className="dark-map-container" style={{
      background: '#0B131B',
      borderRadius: '16px',
      overflow: 'hidden',
      border: '1px solid rgba(255, 255, 255, 0.1)',
      boxShadow: 'var(--shadow-card)'
    }}>
      {/* Map Header */}
      <div className="dark-map-header" style={{
        padding: '12px 18px',
        background: '#0F1D27',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '8px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Navigation size={18} color="#10B981" />
          <span style={{ fontWeight: 700, fontSize: '0.88rem', color: '#FFFFFF' }}>
            {destName ? `${originName} → ${destName}` : "Pan-India Multi-Modal Transit Corridors"}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {/* Fit Route Button */}
          {selectedDestination && (
            <button
              type="button"
              onClick={() => {
                if (leafletMapRef.current && boundsRef.current) {
                  leafletMapRef.current.fitBounds(boundsRef.current, { padding: [45, 45] });
                }
              }}
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                color: '#CBD5E1',
                borderRadius: '8px',
                padding: '4px 10px',
                fontSize: '0.72rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                minHeight: '28px'
              }}
              title="Reset map zoom to fit full route"
            >
              <Maximize2 size={12} strokeWidth={1.5} />
              <span>Fit route</span>
            </button>
          )}

          {/* Buffer Layer Toggle Button */}
          <button
            type="button"
            onClick={() => setShowBuffers(!showBuffers)}
            style={{
              background: showBuffers ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255, 255, 255, 0.05)',
              border: `1px solid ${showBuffers ? 'rgba(16, 185, 129, 0.4)' : 'rgba(255, 255, 255, 0.1)'}`,
              color: showBuffers ? '#34D399' : '#94A3B8',
              borderRadius: '8px',
              padding: '4px 10px',
              fontSize: '0.72rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              minHeight: '28px'
            }}
            title="Toggle Wildlife Sanctuary Buffer Overlays"
          >
            <Layers size={13} />
            <span>Buffers</span>
          </button>

          {distanceKm && (
            <div style={{
              background: 'rgba(16, 185, 129, 0.15)',
              border: '1px solid rgba(16, 185, 129, 0.4)',
              color: '#34D399',
              fontWeight: 800,
              fontSize: '0.76rem',
              padding: '3px 10px',
              borderRadius: '8px'
            }}>
              {distanceKm} km {routeCoords && routeCoords.length > 2 ? "Road Route" : "Transit"}
            </div>
          )}
        </div>
      </div>

      {/* Multi-Route Selector Tabs (Fastest / Economical / Greenest) */}
      {multiRoutes && (
        <div style={{
          background: '#0B1720',
          padding: '8px 12px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.07)',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
          gap: '6px'
        }}>
          {/* 1. Fastest Route Tab */}
          <button
            type="button"
            onClick={() => handleFilterChange('fastest')}
            style={{
              background: currentRouteFilter === 'fastest' ? 'rgba(56, 189, 248, 0.2)' : 'rgba(255, 255, 255, 0.04)',
              border: `1px solid ${currentRouteFilter === 'fastest' ? '#38BDF8' : 'rgba(255, 255, 255, 0.08)'}`,
              borderRadius: '8px',
              padding: '6px 8px',
              color: '#FFFFFF',
              cursor: 'pointer',
              textAlign: 'left',
              display: 'flex',
              flexDirection: 'column',
              gap: '2px',
              transition: 'background-color 150ms ease-out, border-color 150ms ease-out'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 600, color: '#38BDF8', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Zap size={12} strokeWidth={1.5} /> Fastest
              </span>
              {currentRouteFilter === 'fastest' && <Check size={12} strokeWidth={1.5} color="#38BDF8" />}
            </div>
            <div style={{ fontSize: '0.84rem', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
              {multiRoutes.fastest.durationFormatted}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#94A3B8', fontVariantNumeric: 'tabular-nums' }}>
              {multiRoutes.fastest.costFormatted}
            </div>
          </button>

          {/* 2. Most Economical Route Tab */}
          <button
            type="button"
            onClick={() => handleFilterChange('economical')}
            style={{
              background: currentRouteFilter === 'economical' ? 'rgba(245, 158, 11, 0.2)' : 'rgba(255, 255, 255, 0.04)',
              border: `1px solid ${currentRouteFilter === 'economical' ? '#F59E0B' : 'rgba(255, 255, 255, 0.08)'}`,
              borderRadius: '8px',
              padding: '8px 10px',
              color: '#FFFFFF',
              cursor: 'pointer',
              textAlign: 'left',
              display: 'flex',
              flexDirection: 'column',
              gap: '2px',
              transition: 'background-color 150ms ease-out, border-color 150ms ease-out'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 600, color: '#F59E0B', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <IndianRupee size={12} strokeWidth={1.5} /> Economical
              </span>
              {currentRouteFilter === 'economical' && <Check size={12} strokeWidth={1.5} color="#F59E0B" />}
            </div>
            <div style={{ fontSize: '0.84rem', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
              {multiRoutes.economical.costFormatted}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#94A3B8', fontVariantNumeric: 'tabular-nums' }}>
              {multiRoutes.economical.durationFormatted}
            </div>
          </button>

          {/* 3. Greenest Route Tab */}
          <button
            type="button"
            onClick={() => handleFilterChange('greenest')}
            style={{
              background: currentRouteFilter === 'greenest' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255, 255, 255, 0.04)',
              border: `1px solid ${currentRouteFilter === 'greenest' ? '#10B981' : 'rgba(255, 255, 255, 0.08)'}`,
              borderRadius: '8px',
              padding: '8px 10px',
              color: '#FFFFFF',
              cursor: 'pointer',
              textAlign: 'left',
              display: 'flex',
              flexDirection: 'column',
              gap: '2px',
              transition: 'background-color 150ms ease-out, border-color 150ms ease-out'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 600, color: '#34D399', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Leaf size={12} strokeWidth={1.5} /> Greenest
              </span>
              {currentRouteFilter === 'greenest' && <Check size={12} strokeWidth={1.5} color="#34D399" />}
            </div>
            <div style={{ fontSize: '0.84rem', fontWeight: 600, color: '#6EE7B7', fontVariantNumeric: 'tabular-nums' }}>
              {multiRoutes.greenest.emissionsFormatted}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#94A3B8', fontVariantNumeric: 'tabular-nums' }}>
              {multiRoutes.greenest.co2SavingsPercent > 0
                ? `Save ${multiRoutes.greenest.co2SavingsPercent}% vs ${multiRoutes.selected.modeLabel.split(' ')[0]}`
                : `${multiRoutes.selected.modeLabel.split(' ')[0]} already lower`}
            </div>
          </button>

          {/* 4. Show All Routes */}
          <button
            type="button"
            onClick={() => handleFilterChange('all')}
            style={{
              background: currentRouteFilter === 'all' ? 'rgba(255, 255, 255, 0.15)' : 'rgba(255, 255, 255, 0.04)',
              border: `1px solid ${currentRouteFilter === 'all' ? '#FFFFFF' : 'rgba(255, 255, 255, 0.08)'}`,
              borderRadius: '8px',
              padding: '8px 10px',
              color: '#FFFFFF',
              cursor: 'pointer',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '3px',
              transition: 'background-color 150ms ease-out, border-color 150ms ease-out'
            }}
          >
            <SlidersHorizontal size={14} strokeWidth={1.5} color="#94A3B8" />
            <span style={{ fontSize: '0.74rem', fontWeight: 600 }}>Show All 3</span>
            <span style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Compare Map</span>
          </button>
        </div>
      )}

      {/* Map Body + Route Summary Itinerary */}
      <div className={summaryLayout === 'split' && routeSummary ? 'map-itinerary-split' : undefined}>
        <div
          ref={mapContainerRef}
          className="dark-map-body"
          style={{
            height: summaryLayout === 'split' && routeSummary ? '100%' : height,
            minHeight: height,
            width: '100%'
          }}
        />

        {routeSummary && (
          <aside
            className={`route-summary-panel ${summaryLayout === 'stacked' ? 'stacked' : ''}`}
            aria-label="Route summary"
          >
            <div>
              <div className="route-summary-header">
                <span style={{ fontSize: '0.84rem', fontWeight: 600, color: '#FFFFFF' }}>
                  Route summary
                </span>
                <span style={{
                  fontFamily: 'var(--font-mono)',
                  fontVariantNumeric: 'tabular-nums',
                  fontSize: '0.76rem',
                  color: '#8FB59A'
                }}>
                  {routeSummary.totalDistanceKm} km · {routeSummary.totalDurationFormatted}
                </span>
              </div>

              <div className="route-timeline" style={{ marginTop: '14px' }}>
                {routeSummary.allStops.map((stop, idx) => (
                  <div key={`${stop.role}-${stop.name}-${idx}`} className="route-stop-row">
                    <div className="route-stop-track">
                      <span className={`route-node ${stop.role}`} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{
                        fontSize: '0.7rem',
                        color: stop.role === 'start' ? '#38BDF8' : stop.role === 'destination' ? '#34D399' : '#94A3B8',
                        fontWeight: 500,
                        lineHeight: 1.2
                      }}>
                        {stop.role === 'start' ? 'Start' : stop.role === 'destination' ? 'Destination' : 'Via'}
                      </div>
                      <div style={{
                        fontSize: stop.role === 'via' ? '0.84rem' : '0.88rem',
                        fontWeight: stop.role === 'via' ? 500 : 600,
                        color: stop.role === 'via' ? '#E2E8F0' : '#FFFFFF',
                        lineHeight: 1.35,
                        wordBreak: 'break-word'
                      }}>
                        {stop.name}
                      </div>
                    </div>
                    <div className="route-stop-meta">
                      {stop.role === 'start' ? '0 km' : `${stop.distanceKm} km · ${stop.etaFormatted}`}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {activeOption && (
              <div style={{
                paddingTop: '12px',
                borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px',
                fontSize: '0.76rem',
                color: '#94A3B8',
                fontVariantNumeric: 'tabular-nums'
              }}>
                <span>{activeOption.badge} corridor</span>
                <span style={{ color: '#6EE7B7', fontWeight: 600 }}>
                  {activeOption.emissionsFormatted}/pax
                </span>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Interactive Active Route Banner */}
      {showComparisonPanel && activeOption && (
        <div style={{
          padding: '12px 16px',
          background: '#0B131B',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{
                background: activeOption.color,
                color: '#0B131B',
                fontSize: '0.72rem',
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: '6px'
              }}>
                {activeOption.badge}
              </span>
              <span style={{ fontSize: '0.86rem', fontWeight: 600, color: '#FFFFFF' }}>
                {activeOption.modeLabel}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', fontSize: '0.82rem', flexWrap: 'wrap', fontVariantNumeric: 'tabular-nums' }}>
              <span style={{ color: '#E2E8F0', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <Clock size={13} strokeWidth={1.5} />
                <b>{activeOption.durationFormatted}</b>
              </span>
              <span style={{ color: '#FCD34D' }}>
                <b>{activeOption.costFormatted}</b>
              </span>
              <span style={{ color: '#6EE7B7' }}>
                <b>{activeOption.emissionsFormatted}/pax</b>
              </span>
              {multiRoutes && multiRoutes.occupancy > 1 && (
                <span style={{ color: '#94A3B8', fontSize: '0.76rem' }}>
                  ({activeOption.totalGroupEmissionsKg} kg total · {multiRoutes.occupancy} pax)
                </span>
              )}
            </div>
          </div>

          <p style={{ fontSize: '0.76rem', color: '#94A3B8', margin: 0, lineHeight: 1.5 }}>
            {activeOption.description}
          </p>
          {multiRoutes && (
            <div style={{
              fontSize: '0.74rem',
              color: '#CBD5E1',
              paddingTop: '6px',
              borderTop: '1px solid rgba(255, 255, 255, 0.06)',
              display: 'flex',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '6px',
              fontVariantNumeric: 'tabular-nums'
            }}>
              <span>
                Selected baseline: <b>{multiRoutes.selected.modeLabel}</b> ({multiRoutes.occupancy} {multiRoutes.occupancy === 1 ? 'pax' : 'pax'})
              </span>
              <span>
                {multiRoutes.selected.durationFormatted} · {multiRoutes.selected.emissionsFormatted}/pax ({multiRoutes.selected.totalGroupEmissionsKg} kg total)
              </span>
            </div>
          )}
        </div>
      )}

      {/* Map Footer Bar */}
      <div style={{
        padding: '8px 16px',
        fontSize: '0.72rem',
        color: '#94A3B8',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: '#070E14',
        borderTop: '1px solid rgba(255, 255, 255, 0.06)',
        flexWrap: 'wrap',
        gap: '6px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#38BDF8' }} /> Fastest
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#F59E0B' }} /> Economical
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#10B981' }} /> Greenest
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: 7, height: 7, borderRadius: '2px', background: 'rgba(16, 185, 129, 0.4)', border: '1px dashed #10B981' }} /> WII Sanctuary
          </span>
        </div>
        <span style={{ color: '#6EE7B7', fontWeight: 500, fontSize: '0.72rem' }}>
          {isRoadVerified ? "OpenRouteService road graph" : "Empirical subcontinent transit geometry"}
        </span>
      </div>
    </div>
  );
};
