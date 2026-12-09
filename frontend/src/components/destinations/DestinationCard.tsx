import React from 'react';
import type { DestinationSummary } from '../../types';
import { MapPin, ShieldCheck, AlertTriangle, ArrowRight, Eye } from 'lucide-react';

interface Props {
  destination: DestinationSummary;
  onSelect: (dest: DestinationSummary) => void;
  onPlanTrip: (dest: DestinationSummary) => void;
}

export const DestinationCard: React.FC<Props> = ({
  destination,
  onSelect,
  onPlanTrip
}) => {
  const isProtectedBuffer = 
    destination.name.includes("Reserve") || 
    destination.name.includes("Rainforest") || 
    destination.name.includes("Peak") ||
    destination.name.includes("Corbett") ||
    destination.name.includes("Wayanad");

  const categoryFallback = destination.primary_category.includes("Heritage") 
    ? "https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=800&q=80"
    : destination.primary_category.includes("Trek")
    ? "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80"
    : "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=800&q=80";

  return (
    <div className="editorial-card" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Card Image */}
      <div style={{ position: 'relative', height: '200px', overflow: 'hidden' }}>
        <img
          src={destination.image_url || categoryFallback}
          alt={destination.name}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          loading="lazy"
          onError={(e) => {
            const target = e.currentTarget as HTMLImageElement;
            if (target.src !== categoryFallback) {
              target.src = categoryFallback;
            }
          }}
        />
        <div style={{
          position: 'absolute',
          top: '12px',
          left: '12px',
          display: 'flex',
          gap: '6px'
        }}>
          <span style={{
            fontSize: '0.72rem',
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            background: 'var(--bg-surface)',
            color: 'var(--color-ink)',
            padding: '3px 8px',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-hairline)'
          }}>
            {destination.primary_category}
          </span>
        </div>

        <div style={{
          position: 'absolute',
          bottom: '12px',
          right: '12px',
          background: 'rgba(13, 18, 16, 0.75)',
          color: '#FAF7F2',
          padding: '2px 8px',
          borderRadius: 'var(--radius-sm)',
          fontSize: '0.75rem',
          fontWeight: 600,
          backdropFilter: 'blur(4px)'
        }}>
          {destination.estimated_entry_cost_inr !== null
            ? (destination.estimated_entry_cost_inr === 0 ? "Free Entry" : `₹${destination.estimated_entry_cost_inr}`)
            : "Fee Unconfirmed"}
        </div>
      </div>

      {/* Card Body */}
      <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', flex: 1, gap: '10px' }}>
        <div>
          <h3 style={{ fontSize: '1.2rem', marginBottom: '4px' }}>{destination.name}</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.84rem', color: 'var(--color-ink-muted)' }}>
            <MapPin size={14} strokeWidth={1.5} color="var(--color-moss)" />
            <span>{destination.region}, {destination.state}</span>
          </div>
        </div>

        <p style={{ fontSize: '0.86rem', color: 'var(--color-ink-muted)', lineHeight: 1.5, flex: 1 }}>
          {destination.short_description}
        </p>

        {/* Environmental Guard Status Chip */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          fontSize: '0.78rem',
          padding: '6px 10px',
          borderRadius: 'var(--radius-sm)',
          background: isProtectedBuffer ? 'var(--color-caution-tint)' : 'var(--color-primary-tint)',
          color: isProtectedBuffer ? 'var(--color-caution)' : 'var(--color-primary)',
          border: `1px solid ${isProtectedBuffer ? 'rgba(180, 83, 9, 0.2)' : 'var(--border-hairline)'}`
        }}>
          {isProtectedBuffer ? (
            <>
              <AlertTriangle size={14} strokeWidth={1.5} />
              <span>Wildlife Corridor Buffer • Night Curfew Active</span>
            </>
          ) : (
            <>
              <ShieldCheck size={14} strokeWidth={1.5} />
              <span>Direct Rail Corridor Verified Baseline</span>
            </>
          )}
        </div>

        {/* Action Buttons */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: '6px',
          paddingTop: '12px',
          borderTop: '1px solid var(--border-hairline)'
        }}>
          <button
            onClick={() => onSelect(destination)}
            className="btn-tertiary"
            style={{ height: '36px', padding: '0 10px', fontSize: '0.82rem' }}
          >
            <Eye size={14} strokeWidth={1.5} />
            <span>Details</span>
          </button>

          <button
            onClick={() => onPlanTrip(destination)}
            className="btn-primary"
            style={{ height: '36px', padding: '0 14px', fontSize: '0.82rem' }}
          >
            <span>Plan Route</span>
            <ArrowRight size={14} strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </div>
  );
};
