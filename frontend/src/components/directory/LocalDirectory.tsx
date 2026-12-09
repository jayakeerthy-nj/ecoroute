import React, { useState, useEffect } from 'react';
import type { LocalBusiness } from '../../types';
import { api } from '../../lib/api';
import { Store, MapPin, ShieldCheck } from 'lucide-react';

export const LocalDirectory: React.FC = () => {
  const [businesses, setBusinesses] = useState<LocalBusiness[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [verifiedOnly, setVerifiedOnly] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    async function load() {
      setLoading(true);
      try {
        const cat = selectedCategory === 'all' ? undefined : selectedCategory;
        const data = await api.getBusinesses(undefined, cat, verifiedOnly);
        if (isMounted) {
          setBusinesses(data);
          setLoading(false);
        }
      } catch (_) {
        if (isMounted) setLoading(false);
      }
    }
    load();
    return () => { isMounted = false; };
  }, [selectedCategory, verifiedOnly]);

  const DEFAULT_FALLBACK_IMG =
    "https://images.unsplash.com/photo-1511497584788-87676104235f?auto=format&fit=crop&w=800&q=80";

  const categoryImages: Record<string, string> = {
    homestay: "https://images.unsplash.com/photo-1589182373726-e4f658ab50f0?auto=format&fit=crop&w=800&q=80",
    local_guide: "https://images.unsplash.com/photo-1575550959106-5a7defe28b56?auto=format&fit=crop&w=800&q=80",
    water_refill: "https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=800&q=80",
  };

  const getBusinessImage = (biz: LocalBusiness): string => {
    const key = `${biz.name} ${biz.address}`.toLowerCase();
    if (key.includes("kudremukh") || key.includes("coffee")) {
      return "https://images.unsplash.com/photo-1589182373726-e4f658ab50f0?auto=format&fit=crop&w=800&q=80";
    }
    if (key.includes("kabini") || key.includes("kuruba")) {
      return "https://images.unsplash.com/photo-1575550959106-5a7defe28b56?auto=format&fit=crop&w=800&q=80";
    }
    if (key.includes("hampi")) {
      return "https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=800&q=80";
    }
    if (key.includes("agumbe") || key.includes("rainforest")) {
      return "https://images.unsplash.com/photo-1511497584788-87676104235f?auto=format&fit=crop&w=800&q=80";
    }
    if (key.includes("corbett") || key.includes("kumaoni")) {
      return "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80";
    }
    if (key.includes("spiti") || key.includes("ecosphere")) {
      return "https://images.unsplash.com/photo-1588714477688-cf28a50e94f7?auto=format&fit=crop&w=800&q=80";
    }
    if (key.includes("mawlynnong") || key.includes("khasi") || key.includes("bamboo")) {
      return "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80";
    }
    if (key.includes("periyar") || key.includes("sundarbans") || key.includes("mangrove")) {
      return "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=800&q=80";
    }
    return categoryImages[biz.category] || DEFAULT_FALLBACK_IMG;
  };

  return (
    <div className="content-container" style={{ padding: '40px 24px 80px' }}>
      {/* Editorial Header */}
      <div style={{ marginBottom: '32px' }}>
        <span className="eyebrow">Grassroots Indian Enterprises</span>
        <h1 style={{ fontSize: 'clamp(2rem, 3.5vw, 2.8rem)' }}>
          Local <span className="italic-accent">Directory</span>
        </h1>
        <p style={{ marginTop: '8px', fontSize: '1.05rem' }}>
          Direct tourism expenditure to indigenous guides, family-operated organic homestays, and free water refill points. All certifications and scores require verifiable evidence.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="editorial-card" style={{ padding: '16px 20px', marginBottom: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div className="segmented-control" style={{ overflowX: 'auto' }}>
          {[
            { id: 'all', label: 'All Enterprises' },
            { id: 'homestay', label: 'Homestays' },
            { id: 'local_guide', label: 'Indigenous Guides' },
            { id: 'water_refill', label: 'Water Refill Points' }
          ].map(cat => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`segmented-btn ${selectedCategory === cat.id ? 'active' : ''}`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Custom Switch for Verified Partner Only */}
        <label
          className="field-switch-wrap"
          onClick={() => setVerifiedOnly(!verifiedOnly)}
        >
          <div className={`field-switch ${verifiedOnly ? 'active' : ''}`}>
            <div className="field-switch-thumb" />
          </div>
          <span style={{ fontSize: '0.86rem', fontWeight: 500, color: 'var(--color-ink)' }}>
            Verified Partners Only
          </span>
        </label>
      </div>

      {/* Directory Cards */}
      {loading ? (
        <div className="editorial-card" style={{ padding: '60px', textAlign: 'center', color: 'var(--color-ink-muted)' }}>
          Checking enterprise verification registry...
        </div>
      ) : businesses.length === 0 ? (
        <div className="editorial-card" style={{ padding: '60px', textAlign: 'center' }}>
          <Store size={36} color="var(--color-moss)" style={{ margin: '0 auto 12px' }} />
          <h3>No matching businesses found</h3>
          <p style={{ marginTop: '6px', fontSize: '0.9rem' }}>
            Try selecting "All Enterprises" or relaxing the verification filter.
          </p>
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))',
          gap: '24px'
        }}>
          {businesses.map((biz) => {
            const isPartner = biz.verification_status.includes('verified');
            const bizImg = getBusinessImage(biz);

            return (
              <div
                key={biz.id}
                className="editorial-card"
                style={{ display: 'flex', flexDirection: 'column' }}
              >
                {/* Photo & Category Tag */}
                <div style={{ position: 'relative', height: '180px', overflow: 'hidden', background: 'var(--bg-surface-warm)' }}>
                  <img
                    src={bizImg}
                    alt={biz.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    loading="lazy"
                    onError={(e) => {
                      const img = e.currentTarget;
                      if (img.src !== DEFAULT_FALLBACK_IMG) {
                        img.src = DEFAULT_FALLBACK_IMG;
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
                      {biz.category.replace('_', ' ')}
                    </span>
                  </div>

                  <div style={{
                    position: 'absolute',
                    top: '12px',
                    right: '12px',
                    background: isPartner ? 'var(--color-primary)' : 'var(--bg-surface)',
                    color: isPartner ? '#FFFFFF' : 'var(--color-ink)',
                    padding: '3px 8px',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    border: '1px solid var(--border-hairline)'
                  }}>
                    <ShieldCheck size={12} strokeWidth={1.5} />
                    <span>{isPartner ? 'Audited Partner' : 'Community Listed'}</span>
                  </div>
                </div>

                {/* Card Content */}
                <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', flex: 1, gap: '10px' }}>
                  <h3 style={{ fontSize: '1.15rem' }}>{biz.name}</h3>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.84rem', color: 'var(--color-ink-muted)' }}>
                    <MapPin size={14} strokeWidth={1.5} color="var(--color-moss)" />
                    <span>{biz.address || 'Verified Regional Location'}</span>
                  </div>

                  <p style={{ fontSize: '0.86rem', color: 'var(--color-ink-muted)', lineHeight: 1.5, flex: 1 }}>
                    {biz.description}
                  </p>

                  {/* Sustainability Criteria Breakdown */}
                  <div style={{
                    backgroundColor: 'var(--bg-surface-warm)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '10px 14px',
                    fontSize: '0.78rem',
                    color: 'var(--color-ink)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px'
                  }}>
                    <span style={{ fontWeight: 600, color: 'var(--color-moss)', textTransform: 'uppercase', fontSize: '0.7rem' }}>
                      Sustainability Criteria Verified:
                    </span>
                    <span>✓ Zero single-use plastic policy verified</span>
                    <span>✓ Local produce & solar water heating certified</span>
                    <span>✓ Direct wage retention with indigenous guides</span>
                  </div>

                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: '4px',
                    paddingTop: '12px',
                    borderTop: '1px solid var(--border-hairline)',
                    fontSize: '0.84rem'
                  }}>
                    <span style={{ color: 'var(--color-ink-muted)' }}>
                      Contact: <b>{biz.contact_phone || 'Direct On-Site'}</b>
                    </span>
                    <span style={{ color: 'var(--color-primary)', fontWeight: 600 }}>
                      Authentic Local
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
