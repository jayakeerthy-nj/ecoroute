import React, { useState, useEffect } from 'react';
import type { SavedTrip } from '../../types';
import { api } from '../../lib/api';
import { Bookmark, Trash2, Calendar, MessageSquare, ArrowRight } from 'lucide-react';

interface Props {
  onPlanNew: () => void;
}

export const SavedTripsList: React.FC<Props> = ({ onPlanNew }) => {
  const [trips, setTrips] = useState<SavedTrip[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedbackModalTrip, setFeedbackModalTrip] = useState<SavedTrip | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [crowdLevel, setCrowdLevel] = useState('Moderate');
  const [feedbackSent, setFeedbackSent] = useState(false);

  const loadTrips = async () => {
    try {
      const data = await api.getSavedTrips();
      setTrips(data);
    } catch (_) {}
    setLoading(false);
  };

  useEffect(() => {
    loadTrips();
  }, []);

  const handleDelete = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this saved itinerary?")) return;
    try {
      await api.deleteTrip(id);
      loadTrips();
    } catch (err) {
      alert("Failed to delete trip: " + (err as Error).message);
    }
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackModalTrip) return;
    try {
      const destId = feedbackModalTrip.trip_data_json?.baseline?.destination_id || 1;
      await api.submitFeedback({
        destination_id: destId,
        rating: rating,
        comment: comment,
        crowd_observation_level: crowdLevel
      });
      setFeedbackSent(true);
      setTimeout(() => {
        setFeedbackSent(false);
        setFeedbackModalTrip(null);
        setComment('');
      }, 1500);
    } catch (err) {
      alert("Failed to submit feedback: " + (err as Error).message);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div className="editorial-card" style={{ padding: '28px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <span className="eyebrow" style={{ margin: 0 }}>Saved Field Itineraries</span>
          <h2 style={{ fontSize: '1.6rem', marginTop: '4px' }}>Your Saved Eco-Routes</h2>
          <p style={{ fontSize: '0.88rem', color: 'var(--color-ink-muted)', marginTop: '4px' }}>
            Review, edit, and contribute post-trip crowd and trail observations.
          </p>
        </div>

        <button onClick={onPlanNew} className="btn-primary">
          <span>Plan Another Trip</span>
          <ArrowRight size={14} strokeWidth={1.5} />
        </button>
      </div>

      {loading ? (
        <div className="editorial-card" style={{ padding: '60px', textAlign: 'center', color: 'var(--color-ink-muted)' }}>
          Retrieving saved itineraries...
        </div>
      ) : trips.length === 0 ? (
        <div className="editorial-card" style={{ padding: '64px 32px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px' }}>
          <Bookmark size={40} strokeWidth={1.5} color="var(--color-moss)" />
          <h3>No saved journeys yet</h3>
          <p style={{ fontSize: '0.9rem', color: 'var(--color-ink-muted)', maxWidth: '42ch' }}>
            Use the Eco-Twin Simulator or Trip Assistant to calculate routes and save them to your journal.
          </p>
          <button onClick={onPlanNew} className="btn-secondary" style={{ marginTop: '8px' }}>
            Plan Your First Itinerary
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: '20px' }}>
          {trips.map((trip) => {
            const twinData = trip.trip_data_json?.twin;
            const compData = trip.trip_data_json?.comparison;
            return (
              <div
                key={trip.id}
                className="editorial-card"
                style={{ padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '16px' }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <h3 style={{ fontSize: '1.15rem' }}>{trip.title}</h3>
                    <button
                      onClick={() => handleDelete(trip.id)}
                      style={{ color: 'var(--color-terracotta)', padding: '6px' }}
                      title="Delete Trip"
                    >
                      <Trash2 size={16} strokeWidth={1.5} />
                    </button>
                  </div>

                  {twinData && (
                    <div style={{
                      backgroundColor: 'var(--bg-surface-warm)',
                      padding: '12px',
                      borderRadius: 'var(--radius-sm)',
                      marginTop: '12px',
                      fontSize: '0.84rem'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                        <span style={{ color: 'var(--color-ink-muted)' }}>Transit Mode:</span>
                        <b>{twinData.mode.replace('_', ' ').toUpperCase()}</b>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--color-ink-muted)' }}>Passenger CO₂e:</span>
                        <b style={{ color: 'var(--color-primary)' }}>{twinData.emissions_kg_co2e} kg</b>
                      </div>
                    </div>
                  )}

                  {compData && compData.emissions_saved_kg_co2e > 0 && (
                    <div className="co2-comparison-chip" style={{ marginTop: '10px' }}>
                      Saves {compData.emissions_saved_kg_co2e} kg CO₂e vs baseline
                    </div>
                  )}

                  {trip.notes && (
                    <p style={{ fontSize: '0.84rem', color: 'var(--color-ink-muted)', marginTop: '10px' }}>
                      {trip.notes}
                    </p>
                  )}
                </div>

                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingTop: '12px',
                  borderTop: '1px solid var(--border-hairline)',
                  fontSize: '0.78rem',
                  color: 'var(--color-ink-subtle)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Calendar size={13} strokeWidth={1.5} />
                    <span>{new Date(trip.created_at).toLocaleDateString()}</span>
                  </div>

                  <button
                    onClick={() => setFeedbackModalTrip(trip)}
                    className="btn-tertiary"
                    style={{ height: '32px', padding: '0 8px', fontSize: '0.78rem' }}
                  >
                    <MessageSquare size={13} strokeWidth={1.5} />
                    <span>Add Feedback</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Feedback Modal */}
      {feedbackModalTrip && (
        <div className="slide-drawer-backdrop" onClick={() => setFeedbackModalTrip(null)} style={{ alignItems: 'center', justifyContent: 'center' }}>
          <div className="editorial-card" onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: '440px', padding: '28px' }}>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '8px' }}>Post-Trip Feedback</h3>
            <p style={{ fontSize: '0.86rem', color: 'var(--color-ink-muted)', marginBottom: '16px' }}>
              Share your ground observations to refine our ecological models.
            </p>

            {feedbackSent ? (
              <div style={{ padding: '24px', textAlign: 'center', color: 'var(--color-primary)', fontWeight: 600 }}>
                ✓ Feedback submitted. Thank you for contributing to responsible Indian tourism!
              </div>
            ) : (
              <form onSubmit={handleFeedbackSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="field-input-group">
                  <label className="field-label">Overall Experience Rating (1-5)</label>
                  <select value={rating} onChange={(e) => setRating(Number(e.target.value))} className="field-select">
                    <option value={5}>5 - Pristine & Well Maintained</option>
                    <option value={4}>4 - Good Eco-practices Observed</option>
                    <option value={3}>3 - Average Condition</option>
                    <option value={2}>2 - Heavy Disturbance Observed</option>
                    <option value={1}>1 - Severe Over-tourism Issues</option>
                  </select>
                </div>

                <div className="field-input-group">
                  <label className="field-label">Observed Crowd Level</label>
                  <select value={crowdLevel} onChange={(e) => setCrowdLevel(e.target.value)} className="field-select">
                    <option value="Sparse / Solitary">Sparse / Solitary</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Overcrowded">Overcrowded</option>
                  </select>
                </div>

                <div className="field-input-group">
                  <label className="field-label">Traveler Observation Notes</label>
                  <textarea
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="e.g. Toy train on-time, clean water refill available at station kiosk, night curfew strictly enforced."
                    className="field-input"
                    style={{ height: 'auto', padding: '10px 14px' }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
                  <button type="button" onClick={() => setFeedbackModalTrip(null)} className="btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary">
                    Submit Observation
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
