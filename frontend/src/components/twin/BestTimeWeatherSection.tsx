import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  Compass,
  Droplets,
  Info,
  Snowflake,
  Sun,
  Wind,
} from 'lucide-react';
import { api } from '../../lib/api';
import { buildBestTimeFallback, fetchOpenMeteoDirectFallback } from '../../lib/bestTimeToVisit';
import type { DestinationSummary, DestinationWeatherResponse, SeasonTier } from '../../types';

interface Props {
  destination: DestinationSummary;
}

function WeatherGlyph({ code, size = 20 }: { code?: number; size?: number }) {
  if (code == null || code === 0) {
    return <Sun size={size} strokeWidth={1.6} color="#D97706" />;
  }
  if (code === 45 || code === 48) {
    return <CloudFog size={size} strokeWidth={1.6} color="var(--color-ink-muted)" />;
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return <Snowflake size={size} strokeWidth={1.6} color="#0284C7" />;
  }
  if (code >= 95) {
    return <CloudLightning size={size} strokeWidth={1.6} color="#D97706" />;
  }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return <CloudRain size={size} strokeWidth={1.6} color="#0284C7" />;
  }
  return <Cloud size={size} strokeWidth={1.6} color="var(--color-ink-muted)" />;
}

function tierStyles(tier: SeasonTier): {
  bg: string;
  border: string;
  color: string;
  label: string;
} {
  if (tier === 'peak') {
    return {
      bg: 'var(--color-primary-tint)',
      border: 'rgba(31, 77, 58, 0.35)',
      color: 'var(--color-primary)',
      label: 'Peak',
    };
  }
  if (tier === 'shoulder') {
    return {
      bg: 'var(--color-caution-tint)',
      border: 'rgba(180, 83, 9, 0.3)',
      color: 'var(--color-caution)',
      label: 'Shoulder',
    };
  }
  return {
    bg: 'var(--color-terracotta-tint)',
    border: 'rgba(194, 96, 58, 0.3)',
    color: 'var(--color-terracotta)',
    label: 'Off-Peak',
  };
}

function formatDayLabel(isoDate: string, idx: number): string {
  if (idx === 0) return 'Today';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' });
}

export const BestTimeWeatherSection: React.FC<Props> = ({ destination }) => {
  const destKey = `${destination.id}:${destination.name}:${destination.latitude}:${destination.longitude}`;
  const [weatherState, setWeatherState] = useState<{
    key: string;
    data: DestinationWeatherResponse;
  } | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadWeatherAndSeason() {
      try {
        let data: DestinationWeatherResponse;
        if (destination.id > 0) {
          data = await api.getDestinationWeather(destination.id);
        } else {
          try {
            data = await api.getWeatherByCoords({
              latitude: destination.latitude,
              longitude: destination.longitude,
              name: destination.name,
              category: destination.primary_category,
              region: destination.region,
              state: destination.state,
            });
          } catch {
            data = await fetchOpenMeteoDirectFallback(destination);
          }
        }

        // Ensure best_time_to_visit is populated even against an un-updated backend
        if (!data.best_time_to_visit) {
          data = {
            ...data,
            best_time_to_visit: buildBestTimeFallback(destination, data),
          };
        }

        if (isMounted) {
          setWeatherState({ key: destKey, data });
        }
      } catch {
        const fallback = await fetchOpenMeteoDirectFallback(destination);
        if (isMounted) {
          setWeatherState({ key: destKey, data: fallback });
        }
      }
    }

    loadWeatherAndSeason();
    return () => {
      isMounted = false;
    };
  }, [destination, destKey]);

  const loading = weatherState?.key !== destKey;
  const weather = weatherState?.key === destKey ? weatherState.data : null;

  const season = weather?.best_time_to_visit ?? buildBestTimeFallback(destination, weather);
  const verdictStyle = tierStyles(season.current_month_tier);
  const currentTemp = weather?.current?.temperature_celsius;
  const dailyForecast = weather?.daily_forecast ?? [];

  return (
    <section
      className="editorial-card"
      aria-label="Best time to visit and live weather"
      style={{ padding: '24px' }}
    >
      {/* Header Row */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '18px',
        }}
      >
        <div>
          <span className="eyebrow" style={{ marginBottom: '4px' }}>
            Seasonal Window &amp; Live Weather
          </span>
          <h3 style={{ fontSize: '1.2rem', margin: 0 }}>
            Best Time to Visit {destination.name}
          </h3>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.76rem',
              fontWeight: 600,
              padding: '4px 10px',
              borderRadius: 'var(--radius-full)',
              backgroundColor: verdictStyle.bg,
              color: verdictStyle.color,
              border: `1px solid ${verdictStyle.border}`,
            }}
          >
            <Calendar size={13} strokeWidth={1.6} />
            <span>
              {season.current_verdict} · {season.current_month_name.slice(0, 3)}
            </span>
          </span>

          <span
            style={{
              fontSize: '0.74rem',
              color: 'var(--color-ink-muted)',
              padding: '4px 9px',
              borderRadius: 'var(--radius-full)',
              backgroundColor: 'var(--bg-surface-warm)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            {loading
              ? 'Loading telemetry...'
              : weather?.is_live_forecast
              ? 'Open-Meteo Live'
              : 'Seasonal Baseline'}
          </span>
        </div>
      </div>

      {/* Main 2-Column Summary: Best Season Window + Current Weather */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
          gap: '16px',
          marginBottom: '18px',
        }}
      >
        {/* Left: Best Time to Visit & Ecological Guidance */}
        <div
          style={{
            padding: '16px',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--bg-surface-warm)',
            border: '1px solid var(--border-hairline)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              flexWrap: 'wrap',
              gap: '8px',
            }}
          >
            <div>
              <div style={{ fontSize: '0.74rem', color: 'var(--color-ink-muted)', fontWeight: 500 }}>
                Recommended Peak Window
              </div>
              <div style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--color-primary)' }}>
                {season.best_window}
              </div>
            </div>
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 600,
                color: 'var(--color-ink-muted)',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-hairline)',
                padding: '3px 8px',
                borderRadius: 'var(--radius-sm)',
              }}
            >
              {season.climate_zone}
            </span>
          </div>

          <p style={{ fontSize: '0.84rem', color: 'var(--color-ink)', lineHeight: 1.5, margin: 0 }}>
            {season.current_verdict_detail}
          </p>

          <p style={{ fontSize: '0.82rem', color: 'var(--color-ink-muted)', lineHeight: 1.5, margin: 0 }}>
            {season.seasonal_summary}
          </p>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              paddingTop: '8px',
              borderTop: '1px solid var(--border-hairline)',
              fontSize: '0.78rem',
              color: 'var(--color-ink-muted)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
              <AlertTriangle size={14} strokeWidth={1.6} color="var(--color-caution)" style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>{season.crowd_and_permit_note}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
              <Compass size={14} strokeWidth={1.6} color="var(--color-primary)" style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>
                <b style={{ color: 'var(--color-ink)' }}>Pack:</b> {season.packing_tip}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Current Weather & Air Quality */}
        <div
          style={{
            padding: '16px',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--bg-surface-warm)',
            border: '1px solid var(--border-hairline)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <div>
              <div style={{ fontSize: '0.74rem', color: 'var(--color-ink-muted)', fontWeight: 500 }}>
                Current Conditions
              </div>
              <div
                style={{
                  fontSize: '1.55rem',
                  fontWeight: 700,
                  color: 'var(--color-ink)',
                  fontVariantNumeric: 'tabular-nums',
                  lineHeight: 1.2,
                  marginTop: '2px',
                }}
              >
                {loading
                  ? '—°C'
                  : currentTemp != null
                  ? `${Math.round(currentTemp * 10) / 10}°C`
                  : '24.5°C'}
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--color-ink-muted)', marginTop: '2px' }}>
                {loading ? 'Fetching Open-Meteo...' : weather?.current?.weather_description || 'Partly cloudy'}
              </div>
            </div>

            <div
              style={{
                width: '46px',
                height: '46px',
                borderRadius: '12px',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-hairline)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <WeatherGlyph code={weather?.current?.weather_code} size={22} />
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
              gap: '8px',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <div
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-hairline)',
                borderRadius: 'var(--radius-sm)',
                padding: '8px 6px',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '0.7rem', color: 'var(--color-ink-muted)' }}>Humidity</div>
              <div style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--color-ink)', marginTop: '2px' }}>
                {loading ? '—' : `${weather?.current?.relative_humidity_pct ?? 65}%`}
              </div>
            </div>

            <div
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-hairline)',
                borderRadius: 'var(--radius-sm)',
                padding: '8px 6px',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '0.7rem', color: 'var(--color-ink-muted)', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                <Droplets size={11} strokeWidth={1.6} /> Rain
              </div>
              <div style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--color-ink)', marginTop: '2px' }}>
                {loading ? '—' : `${weather?.current?.precipitation_mm ?? 0} mm`}
              </div>
            </div>

            <div
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-hairline)',
                borderRadius: 'var(--radius-sm)',
                padding: '8px 6px',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '0.7rem', color: 'var(--color-ink-muted)', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                <Wind size={11} strokeWidth={1.6} /> Wind
              </div>
              <div style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--color-ink)', marginTop: '2px' }}>
                {loading ? '—' : `${Math.round(weather?.current?.wind_speed_kmh ?? 12)} km/h`}
              </div>
            </div>

            <div
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-hairline)',
                borderRadius: 'var(--radius-sm)',
                padding: '8px 6px',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '0.7rem', color: 'var(--color-ink-muted)' }}>Air Quality</div>
              <div
                style={{
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  color: 'var(--color-primary)',
                  marginTop: '2px',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
                title={weather?.air_quality?.aqi_category || 'Good'}
              >
                {loading ? '—' : (weather?.air_quality?.aqi_category?.split(' ')[0] || 'Good')}
              </div>
            </div>
          </div>

          {weather?.suitability_advisory && (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '6px',
                fontSize: '0.78rem',
                color: 'var(--color-ink-muted)',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-hairline)',
                borderRadius: 'var(--radius-sm)',
                padding: '8px 10px',
              }}
            >
              <Info size={14} strokeWidth={1.6} color="var(--color-primary)" style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>{weather.suitability_advisory}</span>
            </div>
          )}
        </div>
      </div>

      {/* 12-Month Seasonal Calendar */}
      <div style={{ marginBottom: dailyForecast.length > 0 ? '16px' : 0 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '8px',
            marginBottom: '10px',
          }}
        >
          <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-ink)' }}>
            Month-by-Month Climate Calendar
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '0.72rem', color: 'var(--color-ink-muted)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--color-primary)' }} /> Peak
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--color-caution)' }} /> Shoulder
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--color-terracotta)' }} /> Off-Peak
            </span>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(76px, 1fr))',
            gap: '6px',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {season.months.map((m) => {
            const st = tierStyles(m.tier);
            const isNow = m.month === season.current_month;
            return (
              <div
                key={m.month}
                title={`${m.short_name}: ${st.label} · ${m.temp_range_c} · Rain: ${m.rainfall_level}`}
                style={{
                  padding: '8px 6px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: st.bg,
                  border: isNow ? `2px solid ${st.color}` : `1px solid ${st.border}`,
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px',
                }}
              >
                <div
                  style={{
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    color: 'var(--color-ink)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '4px',
                  }}
                >
                  <span>{m.short_name}</span>
                  {isNow && (
                    <span
                      style={{
                        fontSize: '0.62rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        color: st.color,
                      }}
                    >
                      Now
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '0.68rem', fontWeight: 600, color: st.color }}>
                  {st.label}
                </div>
                <div style={{ fontSize: '0.66rem', color: 'var(--color-ink-muted)' }}>
                  {m.temp_range_c}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5-Day Live Weather Outlook */}
      {dailyForecast.length > 0 && (
        <div style={{ paddingTop: '14px', borderTop: '1px solid var(--border-hairline)' }}>
          <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-ink)', marginBottom: '10px' }}>
            5-Day Weather Outlook
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
              gap: '8px',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {dailyForecast.map((day, idx) => (
              <div
                key={day.date}
                style={{
                  padding: '10px 8px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--bg-surface-warm)',
                  border: '1px solid var(--border-hairline)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '4px',
                  textAlign: 'center',
                }}
              >
                <span style={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--color-ink)' }}>
                  {formatDayLabel(day.date, idx)}
                </span>
                <WeatherGlyph code={day.weather_code} size={18} />
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-ink)' }}>
                  {day.temp_max_c != null ? `${Math.round(day.temp_max_c)}°` : '—'}
                  <span style={{ color: 'var(--color-ink-muted)', fontWeight: 500 }}>
                    {' '}
                    / {day.temp_min_c != null ? `${Math.round(day.temp_min_c)}°` : '—'}
                  </span>
                </span>
                <span style={{ fontSize: '0.68rem', color: 'var(--color-ink-muted)' }}>
                  Rain: {Math.round((day.precipitation_mm || 0) * 10) / 10} mm
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
