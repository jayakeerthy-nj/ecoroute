import React, { useState, useEffect } from 'react';
import type { ImpactAction } from '../../types';
import { api } from '../../lib/api';
import { 
  Award, CheckCircle2, Plus, Info, X, 
  Train, Droplet, Home, Shield
} from 'lucide-react';

export const ImpactPassport: React.FC = () => {
  const [actions, setActions] = useState<ImpactAction[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'stamps' | 'timeline'>('stamps');
  
  // New Action Form State
  const [actionType, setActionType] = useState('public_transport_journey');
  const [actionTitle, setActionTitle] = useState('Intercity Electric Train Journey');
  const [actionDate, setActionDate] = useState(new Date().toISOString().split('T')[0]);
  const [actionDesc, setActionDesc] = useState('');
  const [verificationToken, setVerificationToken] = useState('');

  const loadActions = async () => {
    try {
      const data = await api.getImpactActions();
      setActions(data);
    } catch (_) {}
    setLoading(false);
  };

  useEffect(() => {
    loadActions();
  }, []);

  const handleRecordAction = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.recordImpactAction({
        action_type: actionType,
        title: actionTitle,
        description: `${actionDesc} • Date: ${actionDate}`,
        verification_token: verificationToken.trim() || undefined
      });
      setIsDrawerOpen(false);
      setVerificationToken('');
      setActionDesc('');
      loadActions();
    } catch (err) {
      alert("Error recording action: " + (err as Error).message);
    }
  };

  const handleSimulatePartnerQr = async () => {
    try {
      const res = await api.generatePartnerToken("kudremukh-organic-homestay", "verified_homestay_stay");
      setVerificationToken(res.token);
    } catch (err) {
      alert("Error generating partner token: " + (err as Error).message);
    }
  };

  const totalPoints = actions.reduce((sum, a) => sum + (a.participation_points || 0), 0);
  const verifiedCount = actions.filter(a => a.verification_status === 'Partner verified').length;

  return (
    <div className="content-container page-section-pad">
      {/* Editorial Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        flexWrap: 'wrap',
        gap: '24px',
        marginBottom: '32px'
      }}>
        <div>
          <span className="eyebrow">Participation Index</span>
          <h1 style={{ fontSize: 'clamp(2rem, 3.5vw, 2.8rem)' }}>
            Impact <span className="italic-accent">Passport</span>
          </h1>
          <p style={{ marginTop: '8px', fontSize: '1.05rem' }}>
            A verified record of personal low-carbon transits, refill station uses, and certified community stays.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          {/* Index Badges */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-hairline)',
            borderRadius: 'var(--radius-md)',
            padding: '8px 16px'
          }}>
            <div>
              <div style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--color-ink)' }}>{totalPoints}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--color-ink-muted)', textTransform: 'uppercase' }}>Index Points</div>
            </div>
            <div style={{ width: '1px', height: '28px', backgroundColor: 'var(--border-hairline)' }} />
            <div>
              <div style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--color-primary)' }}>{verifiedCount}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--color-ink-muted)', textTransform: 'uppercase' }}>Verified</div>
            </div>
          </div>

          <button
            onClick={() => setIsDrawerOpen(true)}
            className="btn-primary"
          >
            <Plus size={16} strokeWidth={1.5} />
            <span>Record Action</span>
          </button>
        </div>
      </div>

      {/* Calm Inline Integrity Note (Replaces loud banner) */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        padding: '12px 18px',
        borderRadius: 'var(--radius-md)',
        backgroundColor: 'var(--bg-surface-warm)',
        border: '1px solid var(--border-hairline)',
        fontSize: '0.84rem',
        color: 'var(--color-ink-muted)',
        marginBottom: '32px'
      }}>
        <Info size={16} strokeWidth={1.5} color="var(--color-moss)" style={{ flexShrink: 0 }} />
        <span>
          <b>Integrity Disclosure:</b> Points are a participation index to recognize responsible choices, <em>not</em> carbon offsets or tree planting claims.
        </span>
      </div>

      {/* View Switcher: Stamp Grid vs Timeline */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <h3 style={{ fontSize: '1.15rem' }}>Passport Activity Stamps</h3>
        <div className="segmented-control">
          <button
            onClick={() => setViewMode('stamps')}
            className={`segmented-btn ${viewMode === 'stamps' ? 'active' : ''}`}
          >
            Stamp Grid
          </button>
          <button
            onClick={() => setViewMode('timeline')}
            className={`segmented-btn ${viewMode === 'timeline' ? 'active' : ''}`}
          >
            Timeline View
          </button>
        </div>
      </div>

      {/* Empty State vs Stamp Display */}
      {loading ? (
        <div className="editorial-card" style={{ padding: '60px', textAlign: 'center', color: 'var(--color-ink-muted)' }}>
          Retrieving passport stamp ledger...
        </div>
      ) : actions.length === 0 ? (
        /* Illustrated Empty State */
        <div className="editorial-card" style={{
          padding: '64px 32px',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '16px'
        }}>
          <div style={{
            width: '80px',
            height: '80px',
            borderRadius: '50%',
            border: '2px dashed var(--color-moss)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--color-moss)'
          }}>
            <Award size={36} strokeWidth={1.5} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.3rem', marginBottom: '6px' }}>Your field journal is blank</h3>
            <p style={{ maxWidth: '48ch', margin: '0 auto', fontSize: '0.92rem' }}>
              Log your first electric rail ticket, water bottle refill, or certified homestay stay to earn your first entry.
            </p>
          </div>
          <button
            onClick={() => setIsDrawerOpen(true)}
            className="btn-secondary"
            style={{ marginTop: '8px' }}
          >
            <Plus size={16} strokeWidth={1.5} />
            <span>Record Your First Action</span>
          </button>
        </div>
      ) : viewMode === 'stamps' ? (
        /* Stamp Grid */
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
          gap: '20px'
        }}>
          {actions.map((act) => (
            <div
              key={act.id}
              className="editorial-card"
              style={{
                padding: '24px',
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                borderStyle: 'dashed',
                borderWidth: '2px'
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                  <span style={{
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    color: 'var(--color-moss)',
                    letterSpacing: '0.04em'
                  }}>
                    {act.action_type.replace(/_/g, ' ')}
                  </span>
                  <span style={{
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    padding: '2px 8px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: act.verification_status === 'Partner verified' ? 'var(--color-primary-tint)' : 'var(--bg-surface-warm)',
                    color: act.verification_status === 'Partner verified' ? 'var(--color-primary)' : 'var(--color-ink-muted)'
                  }}>
                    {act.verification_status}
                  </span>
                </div>

                <h4 style={{ fontSize: '1.05rem', marginBottom: '8px' }}>{act.title}</h4>
                <p style={{ fontSize: '0.84rem', color: 'var(--color-ink-muted)', lineHeight: 1.5 }}>
                  {act.description}
                </p>
              </div>

              <div style={{
                marginTop: '20px',
                paddingTop: '14px',
                borderTop: '1px solid var(--border-hairline)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: 'var(--color-ink-subtle)' }}>
                  {act.date ? new Date(act.date).toLocaleDateString() : 'Active Entry'}
                </span>
                <span style={{ fontWeight: 700, color: 'var(--color-primary)', fontSize: '0.9rem' }}>
                  +{act.participation_points} pts
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Timeline View */
        <div className="editorial-card" style={{ padding: '28px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {actions.map((act, idx) => (
              <div key={act.id} style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--color-primary-tint)',
                  color: 'var(--color-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <CheckCircle2 size={18} strokeWidth={1.5} />
                </div>
                <div style={{ flex: 1, paddingBottom: '16px', borderBottom: idx < actions.length - 1 ? '1px solid var(--border-hairline)' : 'none' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h4 style={{ fontSize: '1.02rem' }}>{act.title}</h4>
                    <span style={{ fontWeight: 700, color: 'var(--color-primary)', fontSize: '0.88rem' }}>
                      +{act.participation_points} pts
                    </span>
                  </div>
                  <p style={{ fontSize: '0.84rem', color: 'var(--color-ink-muted)', marginTop: '4px' }}>
                    {act.description}
                  </p>
                  <div style={{ display: 'flex', gap: '16px', marginTop: '6px', fontSize: '0.76rem', color: 'var(--color-ink-subtle)' }}>
                    <span>Status: {act.verification_status}</span>
                    <span>Date: {act.date ? new Date(act.date).toLocaleDateString() : 'Recent'}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Side-Over Drawer for "Record Action" */}
      {isDrawerOpen && (
        <div className="slide-drawer-backdrop" onClick={() => setIsDrawerOpen(false)}>
          <div className="slide-drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="slide-drawer-header">
              <div>
                <span className="eyebrow">Field Journal Entry</span>
                <h3 style={{ fontSize: '1.3rem' }}>Record Travel Action</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                className="theme-toggle-btn"
                style={{ width: '36px', height: '36px' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleRecordAction} style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
              <div className="slide-drawer-body">
                {/* Verification Stepper Visual */}
                <div>
                  <label className="field-label" style={{ marginBottom: '10px', display: 'block' }}>
                    Verification Pipeline
                  </label>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 18px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-surface-warm)',
                    border: '1px solid var(--border-hairline)'
                  }}>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--color-ink-muted)' }}>1. SUBMISSION</div>
                      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-ink)' }}>Draft Log</div>
                    </div>
                    <div style={{ height: '1px', flex: 1, backgroundColor: 'var(--border-strong)', margin: '0 10px' }} />
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--color-moss)' }}>2. EVIDENCE</div>
                      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: verificationToken ? 'var(--color-primary)' : 'var(--color-ink-muted)' }}>
                        {verificationToken ? 'Token Applied' : 'Pending'}
                      </div>
                    </div>
                    <div style={{ height: '1px', flex: 1, backgroundColor: 'var(--border-strong)', margin: '0 10px' }} />
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--color-primary)' }}>3. AUDIT</div>
                      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-primary)' }}>Participation Pts</div>
                    </div>
                  </div>
                </div>

                {/* Icon-Led Action Type Picker */}
                <div className="field-input-group">
                  <label className="field-label">Action Category</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    {[
                      { id: 'public_transport_journey', label: 'Electric Rail / Transit', icon: Train, title: 'Intercity Electric Train Journey' },
                      { id: 'reusable_refill', label: 'Water Refill', icon: Droplet, title: 'Refill at Community Water Point' },
                      { id: 'verified_homestay_stay', label: 'Certified Homestay', icon: Home, title: 'Stay at Local Homestay' },
                      { id: 'local_guide_walk', label: 'Indigenous Nature Walk', icon: Shield, title: 'Guided Nature Conservation Trail' }
                    ].map(item => {
                      const Icon = item.icon;
                      const isSel = actionType === item.id;
                      return (
                        <button
                          type="button"
                          key={item.id}
                          onClick={() => {
                            setActionType(item.id);
                            setActionTitle(item.title);
                          }}
                          style={{
                            padding: '14px',
                            borderRadius: 'var(--radius-md)',
                            border: `1px solid ${isSel ? 'var(--color-primary)' : 'var(--border-hairline)'}`,
                            backgroundColor: isSel ? 'var(--color-primary-tint)' : 'var(--bg-surface)',
                            color: isSel ? 'var(--color-primary)' : 'var(--color-ink)',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'flex-start',
                            gap: '8px',
                            textAlign: 'left'
                          }}
                        >
                          <Icon size={20} strokeWidth={1.5} />
                          <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Title & Date */}
                <div className="field-input-group">
                  <label className="field-label">Activity Description Title</label>
                  <input
                    type="text"
                    value={actionTitle}
                    onChange={(e) => setActionTitle(e.target.value)}
                    required
                    className="field-input"
                  />
                </div>

                <div className="field-input-group">
                  <label className="field-label">Date of Activity</label>
                  <input
                    type="date"
                    value={actionDate}
                    onChange={(e) => setActionDate(e.target.value)}
                    required
                    className="field-input"
                  />
                </div>

                {/* Notes */}
                <div className="field-input-group">
                  <label className="field-label">Traveler Notes / Proof Description</label>
                  <textarea
                    rows={3}
                    placeholder="e.g. Travelled via Vande Bharat / Jan Shatabdi from Bengaluru to Mysuru; filled steel bottle at station kiosk."
                    value={actionDesc}
                    onChange={(e) => setActionDesc(e.target.value)}
                    className="field-input"
                    style={{ height: 'auto', padding: '10px 14px', resize: 'vertical' }}
                  />
                </div>

                {/* Proof Token or Partner QR Simulator */}
                <div className="field-input-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label className="field-label">Partner Verification Token (Optional)</label>
                    <button
                      type="button"
                      onClick={handleSimulatePartnerQr}
                      style={{ fontSize: '0.74rem', color: 'var(--color-primary)', fontWeight: 600, textDecoration: 'underline' }}
                    >
                      Simulate Partner QR Scan
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="e.g. PARTNER-VERIFY-HOMESTAY-XXXXX"
                    value={verificationToken}
                    onChange={(e) => setVerificationToken(e.target.value)}
                    className="field-input"
                  />
                </div>
              </div>

              <div className="slide-drawer-footer">
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                >
                  Record Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
