import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Navigation, Search, Train, X } from 'lucide-react';
import { api } from '../../lib/api';

export interface PlaceOption {
  name: string;
  subtitle: string;
  lat: number;
  lng: number;
  source: 'hub' | 'destination' | 'osm';
  destination_id?: number | null;
}

interface PlaceSearchInputProps {
  label: string;
  value: string;
  placeholder?: string;
  quickPlaces?: PlaceOption[];
  icon?: 'origin' | 'dest';
  onSelect: (place: PlaceOption) => void;
  onTextChange?: (text: string) => void;
}

export const PlaceSearchInput: React.FC<PlaceSearchInputProps> = ({
  label,
  value,
  placeholder = 'Search any city, station, or park in India',
  quickPlaces = [],
  icon = 'dest',
  onSelect,
  onTextChange,
}) => {
  const [text, setText] = useState(value);
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<PlaceOption[]>(quickPlaces);
  const [loading, setLoading] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setText(value);
  }, [value]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    if (!open) return;
    const q = text.trim();
    if (q.length < 2) {
      setResults(quickPlaces.slice(0, 8));
      setLoading(false);
      return;
    }

    const qLower = q.toLowerCase();
    const localMatches = quickPlaces
      .filter(
        (p) =>
          p.name.toLowerCase().includes(qLower) ||
          p.subtitle.toLowerCase().includes(qLower),
      )
      .slice(0, 6);

    setResults(localMatches);
    setLoading(true);

    const timer = window.setTimeout(async () => {
      try {
        const remote = await api.searchPlaces(q);
        const seen = new Set<string>();
        const merged: PlaceOption[] = [];
        for (const item of [...remote, ...localMatches]) {
          const key = item.name.toLowerCase();
          if (!seen.has(key)) {
            seen.add(key);
            merged.push(item);
          }
        }
        setResults(merged.slice(0, 8));
      } catch {
        setResults(localMatches);
      } finally {
        setLoading(false);
      }
    }, 240);

    return () => window.clearTimeout(timer);
  }, [text, open, quickPlaces]);

  const handleSelect = (place: PlaceOption) => {
    setText(place.name);
    setOpen(false);
    setActiveIdx(-1);
    onSelect(place);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setOpen(true);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((prev) => Math.min(results.length - 1, prev + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((prev) => Math.max(0, prev - 1));
    } else if (e.key === 'Enter' && open && activeIdx >= 0 && results[activeIdx]) {
      e.preventDefault();
      handleSelect(results[activeIdx]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div ref={wrapRef} className="field-input-group" style={{ position: 'relative' }}>
      <label className="field-label">{label}</label>
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
        <span
          style={{
            position: 'absolute',
            left: '12px',
            color: icon === 'origin' ? 'var(--color-primary)' : 'var(--color-terracotta)',
            display: 'flex',
            pointerEvents: 'none',
          }}
        >
          {icon === 'origin' ? (
            <Navigation size={15} strokeWidth={1.6} />
          ) : (
            <Search size={15} strokeWidth={1.6} />
          )}
        </span>

        <input
          type="text"
          value={text}
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            const val = e.target.value;
            setText(val);
            setOpen(true);
            setActiveIdx(-1);
            onTextChange?.(val);
          }}
          onKeyDown={handleKeyDown}
          className="field-input"
          style={{ paddingLeft: '36px', paddingRight: '34px' }}
          autoComplete="off"
        />

        {text && (
          <button
            type="button"
            aria-label={`Clear ${label}`}
            onClick={() => {
              setText('');
              onTextChange?.('');
              setOpen(true);
            }}
            style={{
              position: 'absolute',
              right: '8px',
              width: '26px',
              height: '26px',
              display: 'grid',
              placeItems: 'center',
              borderRadius: '6px',
              color: 'var(--color-ink-muted)',
            }}
          >
            <X size={14} strokeWidth={1.6} />
          </button>
        )}
      </div>

      {open && (results.length > 0 || loading) && (
        <div
          role="listbox"
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            left: 0,
            right: 0,
            zIndex: 500,
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-strong)',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-hover)',
            maxHeight: '280px',
            overflowY: 'auto',
            padding: '6px',
          }}
        >
          {results.map((item, idx) => {
            const isSelected = idx === activeIdx;
            const badgeLabel =
              item.source === 'hub'
                ? 'Hub'
                : item.source === 'destination'
                  ? 'EcoRoute'
                  : 'India Map';
            return (
              <button
                key={`${item.name}-${item.lat}-${item.lng}`}
                type="button"
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => handleSelect(item)}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '9px 10px',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  background: isSelected ? 'var(--bg-surface-warm)' : 'transparent',
                  color: 'var(--color-ink)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                  <span style={{ color: 'var(--color-primary)', flexShrink: 0, display: 'flex' }}>
                    {item.source === 'hub' ? (
                      <Train size={14} strokeWidth={1.6} />
                    ) : (
                      <MapPin size={14} strokeWidth={1.6} />
                    )}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: '0.88rem',
                        fontWeight: 500,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {item.name}
                    </div>
                    <div
                      style={{
                        fontSize: '0.75rem',
                        color: 'var(--color-ink-muted)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {item.subtitle}
                    </div>
                  </div>
                </div>
                <span
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 500,
                    padding: '2px 7px',
                    borderRadius: '6px',
                    background: 'var(--color-primary-tint)',
                    color: 'var(--color-primary)',
                    flexShrink: 0,
                  }}
                >
                  {badgeLabel}
                </span>
              </button>
            );
          })}
          {loading && (
            <div style={{ padding: '6px 10px', fontSize: '0.76rem', color: 'var(--color-ink-muted)' }}>
              Searching India map...
            </div>
          )}
        </div>
      )}
    </div>
  );
};
