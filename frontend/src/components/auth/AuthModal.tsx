import React, { useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../../lib/api';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  currentUser: any | null;
  onLoginSuccess: (user: any) => void;
  onLogout: () => void;
}

export const AuthModal: React.FC<Props> = ({
  isOpen,
  onClose,
  currentUser,
  onLoginSuccess,
  onLogout
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [fullName, setFullName] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleFastLogin = async (fastEmail: string, fastPass: string) => {
    setEmail(fastEmail);
    setPassword(fastPass);
    setErrorMsg('');
    setLoading(true);

    try {
      const res = await api.login({ email: fastEmail, password: fastPass });
      localStorage.setItem('ecoroute_token', res.access_token);
      localStorage.setItem('ecoroute_user', JSON.stringify(res.user));
      setSuccessMsg(`Welcome, ${res.user.full_name}!`);
      setTimeout(() => {
        onLoginSuccess(res.user);
        onClose();
      }, 500);
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);

    try {
      if (mode === 'login') {
        const res = await api.login({ email, password });
        localStorage.setItem('ecoroute_token', res.access_token);
        localStorage.setItem('ecoroute_user', JSON.stringify(res.user));
        setSuccessMsg(`Welcome, ${res.user.full_name}!`);
        setTimeout(() => {
          onLoginSuccess(res.user);
          onClose();
        }, 500);
      } else {
        const res = await api.register({ email, password, full_name: fullName });
        localStorage.setItem('ecoroute_token', res.access_token);
        localStorage.setItem('ecoroute_user', JSON.stringify(res.user));
        setSuccessMsg(`Account created! Welcome, ${res.user.full_name}!`);
        setTimeout(() => {
          onLoginSuccess(res.user);
          onClose();
        }, 500);
      }
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="slide-drawer-backdrop" onClick={onClose} style={{ alignItems: 'center', justifyContent: 'center' }}>
      <div
        className="editorial-card"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '460px',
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
          alignItems: 'center'
        }}>
          <div>
            <span className="eyebrow" style={{ margin: 0 }}>
              {currentUser ? 'Traveler Session' : 'Member Access'}
            </span>
            <h3 style={{ fontSize: '1.3rem', marginTop: '4px' }}>
              {currentUser ? 'Traveler Profile' : mode === 'login' ? 'Sign In to EcoRoute' : 'Create Member Account'}
            </h3>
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
        <div style={{ padding: '28px' }}>
          {currentUser ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                padding: '16px',
                backgroundColor: 'var(--bg-surface-warm)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-hairline)'
              }}>
                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--color-primary)',
                  color: 'var(--color-primary-contrast)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.2rem',
                  fontWeight: 700
                }}>
                  {currentUser.full_name ? currentUser.full_name[0].toUpperCase() : 'U'}
                </div>
                <div>
                  <h4 style={{ fontSize: '1.05rem' }}>{currentUser.full_name}</h4>
                  <div style={{ fontSize: '0.84rem', color: 'var(--color-ink-muted)' }}>{currentUser.email}</div>
                  <span style={{
                    display: 'inline-block',
                    marginTop: '4px',
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    color: 'var(--color-primary)'
                  }}>
                    {currentUser.is_admin ? 'Admin Credential' : 'Verified Traveler'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onLogout();
                  onClose();
                }}
                className="btn-secondary"
                style={{ width: '100%' }}
              >
                Sign Out
              </button>
            </div>
          ) : (
            <div>
              {/* Fast Demo Logins */}
              <div style={{
                marginBottom: '24px',
                padding: '16px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-surface-warm)',
                border: '1px solid var(--border-hairline)'
              }}>
                <span className="eyebrow" style={{ marginBottom: '8px' }}>
                  Fast-Access Demo Accounts
                </span>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => handleFastLogin('admin@ecoroute.in', 'Admin@EcoRoute2026')}
                    className="btn-secondary"
                    style={{ height: '38px', fontSize: '0.82rem', padding: '0 8px' }}
                    disabled={loading}
                  >
                    Admin Demo
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFastLogin('aarav.sharma@gmail.com', 'AaravEco@2026')}
                    className="btn-secondary"
                    style={{ height: '38px', fontSize: '0.82rem', padding: '0 8px' }}
                    disabled={loading}
                  >
                    Traveler Demo
                  </button>
                </div>
              </div>

              {/* Mode Toggle */}
              <div className="segmented-control" style={{ width: '100%', marginBottom: '20px' }}>
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className={`segmented-btn ${mode === 'login' ? 'active' : ''}`}
                  style={{ flex: 1 }}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className={`segmented-btn ${mode === 'register' ? 'active' : ''}`}
                  style={{ flex: 1 }}
                >
                  Create Account
                </button>
              </div>

              {errorMsg && (
                <div style={{
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--color-caution-tint)',
                  color: 'var(--color-caution)',
                  fontSize: '0.84rem',
                  marginBottom: '16px'
                }}>
                  {errorMsg}
                </div>
              )}

              {successMsg && (
                <div style={{
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--color-primary-tint)',
                  color: 'var(--color-primary)',
                  fontSize: '0.84rem',
                  marginBottom: '16px'
                }}>
                  {successMsg}
                </div>
              )}

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {mode === 'register' && (
                  <div className="field-input-group">
                    <label className="field-label">Full Name</label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Diya Sengupta"
                      className="field-input"
                    />
                  </div>
                )}

                <div className="field-input-group">
                  <label className="field-label">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. traveler@ecoroute.in"
                    className="field-input"
                  />
                </div>

                <div className="field-input-group">
                  <label className="field-label">Password</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="field-input"
                  />
                </div>

                <button
                  type="submit"
                  className="btn-primary"
                  style={{ width: '100%', marginTop: '8px' }}
                  disabled={loading}
                >
                  {loading ? 'Authenticating...' : mode === 'login' ? 'Sign In' : 'Register Account'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
