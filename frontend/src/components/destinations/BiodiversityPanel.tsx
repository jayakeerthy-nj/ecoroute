import React, { useEffect, useState } from 'react';
import type { DestinationSummary, DestinationContextPanel } from '../../types';
import { api } from '../../lib/api';
import { Shield, CloudRain, Wind, Thermometer, X, MapPin, ArrowRight } from 'lucide-react';

interface Props {
  destination: DestinationSummary;
  onClose: () => void;
  onPlanTrip: (dest: DestinationSummary) => void;
}

export const BiodiversityPanel: React.FC<Props> = ({ destination, onClose, onPlanTrip }) => {
  const [context, setContext] = useState<DestinationContextPanel | null>(null);
  const [weather, setWeather] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      try {
        const [envData, weatherData] = await Promise.all([
          api.getDestinationEnvironment(destination.id),
          api.getDestinationWeather(destination.id)
        ]);
        if (isMounted) {
          setContext(envData);
          setWeather(weatherData);
          setLoading(false);
        }
      } catch (err) {
        if (isMounted) setLoading(false);
      }
    }
    loadData();
    return () => { isMounted = false; };
  }, [destination]);

  return (
    <div className="slide-drawer-backdrop" onClick={onClose} style={{ alignItems: 'center', justifyContent: 'center' }}>
      <div
        className="editorial-card"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '560px',
          maxHeight: '90vh',
          overflowY: 'auto',
          backgroundColor: 'var(--bg-surface)',
          padding: 0
        }}
      >
        {/* Header */}
        <div style={{
          padding: '24px 28px',
          borderBottom: '1px solid var(--border-hairline)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start'
        }}>
          <div>
            <span className="eyebrow" style={{ margin: 0 }}>
              Ecological Context & Safeguards
            </span>
            <h3 style={{ fontSize: '1.35rem', marginTop: '4px' }}>
              {destination.name}
            </h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--color-ink-muted)', fontSize: '0.84rem', marginTop: '4px' }}>
              <MapPin size={14} strokeWidth={1.5} color="var(--color-moss)" />
              <span>{destination.region}, {destination.state}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="theme-toggle-btn"
            style={{ width: '36px', height: '36px' }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {loading ? (
            <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-ink-muted)' }}>
              Querying verified Wildlife Institute of India GIS layer & Open-Meteo...
            </div>
          ) : (
            <>
              {/* Climate Summary */}
              {weather && weather.current && (
                <div style={{
                  backgroundColor: 'var(--bg-surface-warm)',
                  padding: '16px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-hairline)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-ink)' }}>
                      Atmospheric & Climate Conditions (Open-Meteo)
                    </span>
                    <span style={{ fontSize: '0.74rem', color: 'var(--color-ink-muted)' }}>
                      Live Telemetry
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                    <div style={{ backgroundColor: 'var(--bg-surface)', padding: '10px', borderRadius: 'var(--radius-sm)', textAlign: 'center', border: '1px solid var(--border-hairline)' }}>
                      <Thermometer size={16} strokeWidth={1.5} color="var(--color-terracotta)" style={{ margin: '0 auto 4px' }} />
                      <div style={{ fontSize: '0.72rem', color: 'var(--color-ink-muted)' }}>Temperature</div>
                      <div style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--color-ink)' }}>{weather.current.temperature_celsius}°C</div>
                    </div>
                    <div style={{ backgroundColor: 'var(--bg-surface)', padding: '10px', borderRadius: 'var(--radius-sm)', textAlign: 'center', border: '1px solid var(--border-hairline)' }}>
                      <CloudRain size={16} strokeWidth={1.5} color="var(--color-moss)" style={{ margin: '0 auto 4px' }} />
                      <div style={{ fontSize: '0.72rem', color: 'var(--color-ink-muted)' }}>Precipitation</div>
                      <div style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--color-ink)' }}>{weather.current.precipitation_mm} mm</div>
                    </div>
                    <div style={{ backgroundColor: 'var(--bg-surface)', padding: '10px', borderRadius: 'var(--radius-sm)', textAlign: 'center', border: '1px solid var(--border-hairline)' }}>
                      <Wind size={16} strokeWidth={1.5} color="var(--color-primary)" style={{ margin: '0 auto 4px' }} />
                      <div style={{ fontSize: '0.72rem', color: 'var(--color-ink-muted)' }}>Air Quality</div>
                      <div style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--color-primary)' }}>{weather.air_quality?.aqi_category || "Good"}</div>
                    </div>
                  </div>

                  {weather.suitability_advisory && (
                    <div style={{ fontSize: '0.8rem', marginTop: '10px', color: 'var(--color-ink-muted)', fontStyle: 'italic' }}>
                      "{weather.suitability_advisory}"
                    </div>
                  )}
                </div>
              )}

              {/* Protected Area Overlap Assessment */}
              {context && (
                <div style={{
                  backgroundColor: context.protected_area_overlap.verified ? 'var(--color-caution-tint)' : 'var(--color-primary-tint)',
                  border: `1px solid ${context.protected_area_overlap.verified ? 'rgba(180, 83, 9, 0.25)' : 'rgba(31, 77, 58, 0.25)'}`,
                  padding: '16px',
                  borderRadius: 'var(--radius-md)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                    <Shield size={18} strokeWidth={1.5} color={context.protected_area_overlap.verified ? "var(--color-caution)" : "var(--color-primary)"} />
                    <h4 style={{ fontSize: '0.94rem', color: 'var(--color-ink)' }}>
                      {context.protected_area_overlap.verified
                        ? `Buffer Zone: ${context.protected_area_overlap.area_name}`
                        : "Open Landscape: Outside Core National Park"}
                    </h4>
                  </div>
                  <p style={{ fontSize: '0.82rem', color: 'var(--color-ink-muted)', lineHeight: 1.5 }}>
                    {context.protected_area_overlap.verified
                      ? `${context.protected_area_overlap.designation} (${context.protected_area_overlap.authority}). ${context.sensitivity_assessment.rationale}`
                      : context.sensitivity_assessment.rationale}
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: '16px 28px',
          borderTop: '1px solid var(--border-hairline)',
          backgroundColor: 'var(--bg-surface-warm)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => onPlanTrip(destination)}
            className="btn-primary"
          >
            <span>Plan Route with Twin</span>
            <ArrowRight size={14} strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </div>
  );
};
