import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { CheckCircle2, AlertCircle, RotateCcw } from 'lucide-react';

const DEFAULT_FACTORS = [
  { mode_id: "electric_rail", display_name: "Electric Train (Indian Railways / Vande Bharat)", factor_co2e_kg: 0.0285, unit: "kg CO2e / pkm", factor_type: "pkm", source_attribution: "CEA Grid Baseline v19.0 / Indian Railways SEC" },
  { mode_id: "diesel_rail", display_name: "Diesel Train (Secondary / Heritage lines)", factor_co2e_kg: 0.0382, unit: "kg CO2e / pkm", factor_type: "pkm", source_attribution: "Indian Railways Environmental Directorate" },
  { mode_id: "bus_electric", display_name: "Intercity Electric Bus", factor_co2e_kg: 0.0320, unit: "kg CO2e / pkm", factor_type: "pkm", source_attribution: "CEA Grid Baseline v19.0 (0.716 kg/kWh national average)" },
  { mode_id: "bus_diesel", display_name: "Intercity Express Bus (Diesel / BS-VI)", factor_co2e_kg: 0.0540, unit: "kg CO2e / pkm", factor_type: "pkm", source_attribution: "ARAI Automotive Research Association of India" },
  { mode_id: "ev_car", display_name: "Electric Car (Tata Nexon EV / Curvv EV)", factor_co2e_kg: 0.0980, unit: "kg CO2e / vkm", factor_type: "vkm", source_attribution: "CEA Grid v19.0 (0.137 kWh/km fleet average)" },
  { mode_id: "petrol_car", display_name: "Petrol Hatchback / Sedan (BS-VI)", factor_co2e_kg: 0.1780, unit: "kg CO2e / vkm", factor_type: "vkm", source_attribution: "ARAI / MoPNG Subcontinent Highway Baseline" },
  { mode_id: "diesel_suv", display_name: "Diesel SUV (7-Seater / Commercial)", factor_co2e_kg: 0.2240, unit: "kg CO2e / vkm", factor_type: "vkm", source_attribution: "ARAI Heavy Passenger Vehicle Standard" },
  { mode_id: "domestic_flight", display_name: "Domestic Short-Haul Flight (A320 / B737)", factor_co2e_kg: 0.2540, unit: "kg CO2e / pkm", factor_type: "pkm", source_attribution: "DGCA / ICAO Subcontinent Flight Corridor Average" }
];

const BENCHMARK_WEIGHTS: Record<string, number> = {
  environmental_impact: 0.30,
  preference_match: 0.25,
  biodiversity_sensitivity: 0.15,
  weather_suitability: 0.10,
  local_community_benefit: 0.10,
  affordability: 0.05,
  travel_time_convenience: 0.05
};

export const MethodologyPage: React.FC = () => {
  const [factors, setFactors] = useState<any[]>(DEFAULT_FACTORS);
  const [weights, setWeights] = useState<Record<string, number>>(BENCHMARK_WEIGHTS);
  const [activeSection, setActiveSection] = useState<string>('pkm-vs-vkm');

  useEffect(() => {
    // Scroll to top on mount
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });

    async function loadConfig() {
      try {
        const cfg = await api.getPublicConfig();
        if (cfg && cfg.verified_emission_factors && cfg.verified_emission_factors.length > 0) {
          setFactors(cfg.verified_emission_factors);
        }
      } catch (e) {
        console.warn("Using verified fallback emission factors:", e);
      }
    }
    loadConfig();
  }, []);

  const totalWeight = Object.values(weights).reduce((a, b) => a + b, 0);
  const isValidWeightSum = Math.abs(totalWeight - 1.0) < 0.001;

  const handleWeightChange = (key: string, val: number) => {
    setWeights(prev => ({ ...prev, [key]: Math.round(val * 100) / 100 }));
  };

  const handleResetWeights = () => {
    setWeights(BENCHMARK_WEIGHTS);
  };

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    const el = document.getElementById(id);
    if (el) {
      const yOffset = -90;
      const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  return (
    <div className="content-container" style={{ padding: '40px 24px 80px' }}>
      {/* Header */}
      <div style={{ marginBottom: '40px', maxWidth: '840px' }}>
        <span className="eyebrow">Scientific Integrity Standard</span>
        <h1 style={{ fontSize: 'clamp(2.2rem, 4vw, 3.2rem)' }}>
          Transparent <span className="italic-accent">Methodology</span> & Emission Standards
        </h1>
        <p style={{ marginTop: '12px', fontSize: '1.08rem', lineHeight: 1.7 }}>
          EcoRoute AI calculates transit footprints strictly from empirical routing distances and standardized Indian emissions factors. We reject black-box estimates and opaque carbon offset claims.
        </p>
      </div>

      {/* Two-Column Layout: Sticky TOC on Left, Long-form on Right */}
      <div className="methodology-layout">
        {/* Sticky Table of Contents */}
        <aside style={{ position: 'sticky', top: '88px' }}>
          <div className="editorial-card" style={{ padding: '20px' }}>
            <span style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-ink-muted)', display: 'block', marginBottom: '14px' }}>
              Contents Navigation
            </span>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {[
                { id: 'pkm-vs-vkm', label: '1. Pkm vs Vkm Accounting' },
                { id: 'formula-callouts', label: '2. Transit Distance Formulas' },
                { id: 'cea-grid', label: '3. Indian CEA Grid Factors' },
                { id: 'weights-simulator', label: '4. Scoring Weights Simulator' },
                { id: 'sources', label: '5. Audited Source References' }
              ].map(item => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => scrollToSection(item.id)}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      textAlign: 'left',
                      padding: '6px 0',
                      color: activeSection === item.id ? 'var(--color-primary)' : 'var(--color-ink-muted)',
                      fontWeight: activeSection === item.id ? 700 : 500,
                      fontSize: '0.88rem',
                      display: 'block',
                      width: '100%',
                      transition: 'color var(--transition-fast)'
                    }}
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        {/* Long-Form Article Layout */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '36px' }}>
          {/* Section 1 */}
          <section id="pkm-vs-vkm" className="editorial-card" style={{ padding: '32px' }}>
            <span className="eyebrow">Principle 01</span>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '16px' }}>
              Passenger-Kilometre vs. Vehicle-Kilometre Accounting
            </h2>
            <p style={{ marginBottom: '16px' }}>
              A frequent flaw in consumer carbon calculators is misapplying vehicle passenger division to public transit. Under EcoRoute AI's protocol:
            </p>
            <div style={{
              backgroundColor: 'var(--bg-surface-warm)',
              borderLeft: '3px solid var(--color-primary)',
              padding: '16px 20px',
              borderRadius: 'var(--radius-sm)',
              marginBottom: '16px',
              fontSize: '0.9rem',
              color: 'var(--color-ink)'
            }}>
              <b>Formula 1 (Public Transport):</b><br />
              <code style={{ fontSize: '0.95rem' }}>Emissions (kg CO₂e) = Distance (km) × Factor_pkm</code><br />
              <span style={{ fontSize: '0.8rem', color: 'var(--color-ink-muted)' }}>
                *No occupancy division is permitted because the factor already reflects per-passenger seat occupation.
              </span>
            </div>

            <div style={{
              backgroundColor: 'var(--bg-surface-warm)',
              borderLeft: '3px solid var(--color-terracotta)',
              padding: '16px 20px',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.9rem',
              color: 'var(--color-ink)'
            }}>
              <b>Formula 2 (Private Automobiles):</b><br />
              <code style={{ fontSize: '0.95rem' }}>Emissions (kg CO₂e) = [Distance (km) × Factor_vkm] ÷ Verified_Occupancy</code><br />
              <span style={{ fontSize: '0.8rem', color: 'var(--color-ink-muted)' }}>
                *Apportioned strictly across confirmed passenger count.
              </span>
            </div>
          </section>

          {/* Section 2 */}
          <section id="formula-callouts" className="editorial-card" style={{ padding: '32px' }}>
            <span className="eyebrow">Principle 02</span>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '16px' }}>
              Empirical Routing vs Great-Circle Distortion
            </h2>
            <p style={{ marginBottom: '16px' }}>
              Most calculators multiply straight-line (Euclidean) distance by an arbitrary detour factor (such as 1.2×). In the Indian subcontinent - where ghat roads, mountain passes, and river crossings can exceed 1.8× the straight-line distance - this introduces severe errors.
            </p>
            <p>
              EcoRoute AI queries OpenRouteService highway graphs to compute the exact turn-by-turn road distance across state boundaries and national highways before applying emission factors.
            </p>
          </section>

          {/* Section 3: Verified Factor Database */}
          <section id="cea-grid" className="editorial-card" style={{ padding: '32px' }}>
            <span className="eyebrow">Principle 03</span>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '16px' }}>
              Subcontinent Verified Emission Factors
            </h2>
            <p style={{ marginBottom: '16px' }}>
              The factors below are audited against the Central Electricity Authority User Guide v19.0 and Indian Railways Annual Statistical Statements.
            </p>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-hairline)', textAlign: 'left' }}>
                    <th style={{ padding: '12px 10px', color: 'var(--color-ink-muted)' }}>Mode</th>
                    <th style={{ padding: '12px 10px', color: 'var(--color-ink-muted)' }}>Factor (kg CO₂e)</th>
                    <th style={{ padding: '12px 10px', color: 'var(--color-ink-muted)' }}>Type</th>
                    <th style={{ padding: '12px 10px', color: 'var(--color-ink-muted)' }}>Standard Reference</th>
                  </tr>
                </thead>
                <tbody>
                  {factors.map((f: any, idx: number) => {
                    const modeLabel = f.display_name || (f.mode_id || f.mode || 'Transit').toString().replace(/_/g, ' ').toUpperCase();
                    const factorVal = f.factor_co2e_kg !== undefined ? f.factor_co2e_kg : (f.factor_kg_co2e !== undefined ? f.factor_kg_co2e : '0.00');
                    const unitVal = (f.unit || f.factor_type || f.unit_type || 'pkm').toString().toUpperCase();
                    const sourceVal = f.source_attribution || f.source || 'CEA Baseline';
                    return (
                      <tr key={idx} style={{ borderBottom: '1px solid var(--border-hairline)' }}>
                        <td style={{ padding: '12px 10px', fontWeight: 600 }}>{modeLabel}</td>
                        <td style={{ padding: '12px 10px', color: 'var(--color-primary)', fontWeight: 700 }}>{factorVal}</td>
                        <td style={{ padding: '12px 10px' }}>{unitVal}</td>
                        <td style={{ padding: '12px 10px', color: 'var(--color-ink-muted)' }}>{sourceVal}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Section 4: Interactive Scoring Weights Simulator */}
          <section id="weights-simulator" className="editorial-card" style={{ padding: '32px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
              <div>
                <span className="eyebrow">Interactive Transparency</span>
                <h2 style={{ fontSize: '1.4rem' }}>
                  Multi-Attribute Recommendation Weights
                </h2>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <button
                  type="button"
                  onClick={handleResetWeights}
                  className="btn-secondary"
                  style={{ height: '34px', padding: '0 10px', fontSize: '0.78rem' }}
                  title="Reset to benchmark standard"
                >
                  <RotateCcw size={14} strokeWidth={1.5} />
                  <span>Reset Weights</span>
                </button>

                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '6px 14px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: isValidWeightSum ? 'var(--color-primary-tint)' : 'var(--color-caution-tint)',
                  color: isValidWeightSum ? 'var(--color-primary)' : 'var(--color-caution)',
                  fontWeight: 600,
                  fontSize: '0.84rem'
                }}>
                  {isValidWeightSum ? <CheckCircle2 size={16} strokeWidth={1.5} /> : <AlertCircle size={16} strokeWidth={1.5} />}
                  <span>Total: {Math.round(totalWeight * 100)}% {isValidWeightSum ? '(Balanced)' : '(Must total 100%)'}</span>
                </div>
              </div>
            </div>

            <p style={{ marginBottom: '24px', fontSize: '0.9rem' }}>
              Adjust the sliders below to see how our explainable ranking function weighs environmental stewardship against travel convenience and community benefits.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '18px' }}>
              {Object.entries(weights).map(([key, val]) => (
                <div key={key} style={{ backgroundColor: 'var(--bg-surface-warm)', padding: '14px 18px', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 600, marginBottom: '8px' }}>
                    <span>{key.replace(/_/g, ' ').toUpperCase()}</span>
                    <span style={{ color: 'var(--color-primary)' }}>{Math.round(val * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="0.6"
                    step="0.05"
                    value={val}
                    onChange={(e) => handleWeightChange(key, parseFloat(e.target.value))}
                    className="field-slider"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Section 5: Footnoted Sources */}
          <section id="sources" className="editorial-card" style={{ padding: '32px' }}>
            <span className="eyebrow">Audit & Verification</span>
            <h2 style={{ fontSize: '1.4rem', marginBottom: '16px' }}>
              Footnoted Empirical Sources
            </h2>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.88rem' }}>
              <li style={{ paddingBottom: '12px', borderBottom: '1px solid var(--border-hairline)' }}>
                <b>[1] Central Electricity Authority (CEA) User Guide v19.0:</b> CO₂ Baseline Database for the Indian Power Sector, New Delhi (Grid Emission Factor: 0.716 tCO₂/MWh).
              </li>
              <li style={{ paddingBottom: '12px', borderBottom: '1px solid var(--border-hairline)' }}>
                <b>[2] Indian Railways Annual Statistical Statement:</b> Specific energy consumption for electric traction (passenger services).
              </li>
              <li style={{ paddingBottom: '12px', borderBottom: '1px solid var(--border-hairline)' }}>
                <b>[3] Wildlife Institute of India (WII) Dehradun:</b> Protected Area & Tiger Corridor Buffer Mapping layer (104 National Parks, 573 Wildlife Sanctuaries).
              </li>
              <li>
                <b>[4] OpenRouteService (Heidelberg Institute for Geoinformation Technology):</b> Dynamic open-source graph routing for the Indian subcontinent.
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
};
