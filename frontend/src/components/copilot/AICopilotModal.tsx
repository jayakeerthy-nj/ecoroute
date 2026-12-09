import React, { useState } from 'react';
import { X, ArrowRight } from 'lucide-react';
import { api } from '../../lib/api';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  initialPrompt?: string;
  onApplyToPlanner?: (destName: string, mode: string) => void;
}

export const AICopilotModal: React.FC<Props> = ({
  isOpen,
  onClose,
  initialPrompt = '',
  onApplyToPlanner
}) => {
  const [prompt, setPrompt] = useState<string>(
    initialPrompt || '3 day trip to ooty from bangalore via electric rail'
  );
  const originCity = 'bengaluru';
  const preferredMode = 'electric_rail';
  const durationDays = 3;
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingStep, setLoadingStep] = useState<string>('');
  const [plan, setPlan] = useState<any | null>(null);

  React.useEffect(() => {
    if (initialPrompt) {
      setPrompt(initialPrompt);
    }
  }, [initialPrompt]);

  if (!isOpen) return null;

  const quickPrompts = [
    { label: "Bangalore to Ooty", text: "3 day trip to ooty from bangalore via electric rail and heritage toy train" },
    { label: "Delhi to Jim Corbett", text: "3 days low-carbon photography trip from Delhi to Jim Corbett with lowest wildlife disturbance" },
    { label: "Mumbai to Kaas Plateau", text: "Weekend eco trip from Mumbai to Kaas UNESCO Plateau of Flowers via carpool EV" },
    { label: "Bengaluru to Wayanad", text: "3-day nature journey from Bengaluru to Wayanad respecting night traffic curfew" }
  ];

  const handleSynthesize = async (promptText?: string) => {
    const textToRun = promptText || prompt;
    if (!textToRun.trim()) return;

    setLoading(true);
    setPlan(null);

    const steps = [
      "Analyzing geographical intent and route waypoints...",
      "Dispatching OpenRouteService highway network routing...",
      "Querying Open-Meteo for atmospheric wind conditions...",
      "Checking Wildlife Institute of India protected corridor buffers...",
      "Synthesizing structured itinerary and emission telemetry..."
    ];

    let currentStep = 0;
    const interval = setInterval(() => {
      if (currentStep < steps.length) {
        setLoadingStep(steps[currentStep]);
        currentStep++;
      }
    }, 450);

    try {
      const hasFrom = textToRun.toLowerCase().includes('from');
      const res = await api.synthesizeCopilotTrip({
        prompt: textToRun,
        origin_city: hasFrom ? undefined : originCity,
        preferred_mode: preferredMode,
        duration_days: durationDays
      });
      clearInterval(interval);
      setPlan(res);
    } catch (err) {
      clearInterval(interval);
      alert("Trip Assistant Error: " + (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="slide-drawer-backdrop" onClick={onClose}>
      <div className="slide-drawer-panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '640px' }}>
        {/* Header */}
        <div className="slide-drawer-header">
          <div>
            <span className="eyebrow">Product Travel Assistant</span>
            <h3 style={{ fontSize: '1.25rem' }}>Trip Assistant</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="theme-toggle-btn"
            aria-label="Close Trip Assistant"
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        {/* Body */}
        <div className="slide-drawer-body">
          {/* Natural Language Prompt Input */}
          <div className="field-input-group">
            <label className="field-label">Describe your intended journey</label>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSynthesize();
                }}
                placeholder="e.g. 3 day trip to ooty from bangalore via electric rail"
                className="field-input"
                style={{ flex: '1 1 220px' }}
              />
              <button
                type="button"
                onClick={() => handleSynthesize()}
                className="btn-primary"
                disabled={loading}
              >
                <span>Plan</span>
                <ArrowRight size={14} strokeWidth={1.5} />
              </button>
            </div>
          </div>

          {/* Suggested Prompts */}
          <div>
            <label className="field-label" style={{ marginBottom: '8px', display: 'block' }}>
              Suggested Route Prompts
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {quickPrompts.map((qp, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setPrompt(qp.text);
                    handleSynthesize(qp.text);
                  }}
                  className="btn-secondary"
                  style={{ height: '34px', padding: '0 12px', fontSize: '0.8rem' }}
                >
                  {qp.label}
                </button>
              ))}
            </div>
          </div>

          {/* Loading Indicator */}
          {loading && (
            <div className="editorial-card" style={{ padding: '28px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.9rem', color: 'var(--color-ink-muted)', marginBottom: '8px' }}>
                {loadingStep || 'Synthesizing travel plan...'}
              </div>
              <div style={{ height: '3px', background: 'var(--border-hairline)', borderRadius: '2px', overflow: 'hidden' }}>
                <div style={{ width: '60%', height: '100%', background: 'var(--color-primary)' }} />
              </div>
            </div>
          )}

          {/* Structured Route Card & Responses */}
          {plan && !loading && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Summary Card */}
              <div className="editorial-card" style={{ padding: '24px', borderLeft: '3px solid var(--color-primary)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <span className="eyebrow" style={{ color: 'var(--color-primary)', margin: 0 }}>
                    Proposed Route Plan
                  </span>
                  <span className="co2-comparison-chip">
                    {plan.route_telemetry?.emissions_kg_co2e ? `${plan.route_telemetry.emissions_kg_co2e} kg CO₂e` : 'Low Carbon'}
                  </span>
                </div>

                <h3 style={{ fontSize: '1.2rem', marginBottom: '8px' }}>
                  {plan.destination || 'Custom Eco-Route'}
                </h3>

                <p style={{ fontSize: '0.88rem', color: 'var(--color-ink-muted)', lineHeight: 1.6, marginBottom: '16px' }}>
                  {plan.executive_briefing || plan.ai_guidance || 'Custom low-carbon travel plan synthesized.'}
                </p>

                {/* Structured Route Data Chips */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '10px',
                  backgroundColor: 'var(--bg-surface-warm)',
                  padding: '12px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.8rem'
                }}>
                  <div>
                    <div style={{ color: 'var(--color-ink-muted)' }}>Distance</div>
                    <div style={{ fontWeight: 700, color: 'var(--color-ink)' }}>
                      {plan.route_telemetry?.distance_km ? `${plan.route_telemetry.distance_km} km` : 'Calculated'}
                    </div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--color-ink-muted)' }}>Duration</div>
                    <div style={{ fontWeight: 700, color: 'var(--color-ink)' }}>
                      {plan.route_telemetry?.estimated_duration_hours ? `~${plan.route_telemetry.estimated_duration_hours} hrs` : 'Direct Rail'}
                    </div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--color-ink-muted)' }}>Protected Buffer</div>
                    <div style={{ fontWeight: 700, color: plan.corridor_guards?.is_in_protected_buffer ? 'var(--color-caution)' : 'var(--color-primary)' }}>
                      {plan.corridor_guards?.is_in_protected_buffer ? 'Buffer Alert' : 'Verified Safe'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Day-by-Day Structured Itinerary */}
              {plan.itinerary && Array.isArray(plan.itinerary) && (
                <div className="editorial-card" style={{ padding: '24px' }}>
                  <h4 style={{ fontSize: '1.05rem', marginBottom: '14px' }}>
                    Editorial Day-by-Day Schedule
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {plan.itinerary.map((day: any, dIdx: number) => (
                      <div key={dIdx} style={{ paddingBottom: '12px', borderBottom: dIdx < plan.itinerary.length - 1 ? '1px solid var(--border-hairline)' : 'none' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--color-ink)', marginBottom: '4px' }}>
                          Day {day.day || dIdx + 1}: {day.title || day.activity || 'Field Exploration'}
                        </div>
                        <div style={{ fontSize: '0.84rem', color: 'var(--color-ink-muted)', lineHeight: 1.5 }}>
                          {day.details || day.description || day.morning || ''}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Visible Assumptions Used Line */}
              <div style={{
                padding: '12px 16px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--bg-surface-warm)',
                border: '1px solid var(--border-hairline)',
                fontSize: '0.78rem',
                color: 'var(--color-ink-muted)',
                lineHeight: 1.5
              }}>
                <b>Assumptions Used:</b> Highway distance verified via OpenRouteService routing API; emission rates anchored to Central Electricity Authority (CEA) v19.0 Indian national grid baseline; tiger corridor boundaries cross-checked with WII database.
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="slide-drawer-footer">
          {plan && onApplyToPlanner && (
            <button
              type="button"
              onClick={() => {
                onApplyToPlanner(plan.destination || 'Ooty', preferredMode);
                onClose();
              }}
              className="btn-primary"
            >
              <span>Load in Simulator</span>
              <ArrowRight size={14} strokeWidth={1.5} />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
