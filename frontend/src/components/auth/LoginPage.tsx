import React, { useState } from 'react';
import { api } from '../../lib/api';

interface Props {
  currentUser: any | null;
  onLoginSuccess: (user: any) => void;
  onLogout: () => void;
  onNavigateHome: () => void;
}

export const LoginPage: React.FC<Props> = ({
  currentUser,
  onLoginSuccess,
  onLogout,
  onNavigateHome
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [fullName, setFullName] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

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
        onNavigateHome();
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
        setSuccessMsg(`Welcome back, ${res.user.full_name}!`);
        setTimeout(() => {
          onLoginSuccess(res.user);
          onNavigateHome();
        }, 500);
      } else {
        const res = await api.register({ email, password, full_name: fullName });
        localStorage.setItem('ecoroute_token', res.access_token);
        localStorage.setItem('ecoroute_user', JSON.stringify(res.user));
        setSuccessMsg(`Account created! Welcome, ${res.user.full_name}!`);
        setTimeout(() => {
          onLoginSuccess(res.user);
          onNavigateHome();
        }, 500);
      }
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="content-container" style={{ padding: '48px 20px 80px', maxWidth: '1000px' }}>
      <div className="editorial-card login-split-grid">
        {/* Left Column: Evocative Indian Photography & Editorial Quote */}
        <div style={{
          position: 'relative',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundImage: "url('https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1000&q=80')",
          padding: '40px 32px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          color: '#FAF7F2'
        }}>
          {/* Dark scrim */}
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'linear-gradient(180deg, rgba(13, 18, 16, 0.45) 0%, rgba(13, 18, 16, 0.85) 100%)',
            zIndex: 1
          }} />

          <div style={{ position: 'relative', zIndex: 2 }}>
            <span style={{
              fontSize: '0.78rem',
              fontWeight: 500,
              letterSpacing: '0.02em',
              color: '#8FB59A'
            }}>
              Field Journal · EcoRoute AI
            </span>
            <h2 style={{ fontSize: '1.8rem', color: '#FFFFFF', marginTop: '8px' }}>
              To travel lighter is to notice <span className="italic-accent" style={{ color: '#8FB59A' }}>more</span>
            </h2>
          </div>

          <div style={{ position: 'relative', zIndex: 2 }}>
            <p style={{ fontSize: '0.86rem', color: '#E4DDD0', lineHeight: 1.6, maxWidth: '38ch' }}>
              Sign in to record low-carbon routes, manage participation entries in your Impact Passport, and discover verified local stays.
            </p>
          </div>
        </div>

        {/* Right Column: Form & Demo Access */}
        <div style={{ padding: '40px 36px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          {currentUser ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div>
                <span className="eyebrow">Active Session</span>
                <h2 style={{ fontSize: '1.6rem', marginTop: '4px' }}>Traveler Profile</h2>
              </div>

              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                padding: '20px',
                backgroundColor: 'var(--bg-surface-warm)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-hairline)'
              }}>
                <div style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--color-primary)',
                  color: 'var(--color-primary-contrast)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.3rem',
                  fontWeight: 700
                }}>
                  {currentUser.full_name ? currentUser.full_name[0].toUpperCase() : 'U'}
                </div>
                <div>
                  <h4 style={{ fontSize: '1.15rem' }}>{currentUser.full_name}</h4>
                  <div style={{ fontSize: '0.86rem', color: 'var(--color-ink-muted)' }}>{currentUser.email}</div>
                  <span style={{
                    display: 'inline-block',
                    marginTop: '6px',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    letterSpacing: '0.04em',
                    textTransform: 'uppercase',
                    color: 'var(--color-primary)',
                    backgroundColor: 'var(--color-primary-tint)',
                    padding: '2px 8px',
                    borderRadius: 'var(--radius-sm)'
                  }}>
                    {currentUser.is_admin ? 'Admin Access' : 'Verified Traveler'}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  type="button"
                  onClick={onNavigateHome}
                  className="btn-primary"
                  style={{ flex: 1 }}
                >
                  Return to Journal
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="btn-secondary"
                  style={{ color: 'var(--color-terracotta)' }}
                >
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <div>
              {/* Fast 1-Click Demo Accounts */}
              <div style={{
                marginBottom: '24px',
                padding: '16px 20px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-surface-warm)',
                border: '1px solid var(--border-hairline)'
              }}>
                <span className="eyebrow" style={{ marginBottom: '8px' }}>
                  Instant Fast-Access Demo Logins
                </span>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => handleFastLogin('admin@ecoroute.in', 'Admin@EcoRoute2026')}
                    className="btn-secondary"
                    style={{ height: '38px', fontSize: '0.82rem', padding: '0 10px' }}
                    disabled={loading}
                  >
                    Admin Access Demo
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFastLogin('aarav.sharma@gmail.com', 'AaravEco@2026')}
                    className="btn-secondary"
                    style={{ height: '38px', fontSize: '0.82rem', padding: '0 10px' }}
                    disabled={loading}
                  >
                    Traveler Account Demo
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
                  style={{ width: '100%', marginTop: '6px' }}
                  disabled={loading}
                >
                  {loading ? 'Authenticating...' : mode === 'login' ? 'Sign In to EcoRoute' : 'Register Account'}
                </button>

                <div style={{ textAlign: 'center', marginTop: '10px' }}>
                  <button
                    type="button"
                    onClick={onNavigateHome}
                    style={{ fontSize: '0.82rem', color: 'var(--color-ink-muted)', textDecoration: 'underline' }}
                  >
                    Continue exploring as guest
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
