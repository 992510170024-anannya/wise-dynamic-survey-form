import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../components/shared/Button.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';

const NAV_ITEMS = ['Home', 'About WISE', 'Circulars', 'Help Desk', 'Contact'];

const FEATURE_TAGS = [
  'Railway Board',
  'Zonal Railways',
  'Workshops',
  'Secured Access',
  'Dynamic Forms',
];

const MARQUEE_MESSAGES = [
  'Survey windows for workshops, zones, and Railway Board cells are now active.',
  'Keep monthly submissions updated to maintain audit-ready reporting across Indian Railways.',
];

function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    try {
      await login(form);
      navigate('/');
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message || 'Unable to sign in.');
    }
  }

  return (
    <div className="portal-login-page">
      <header className="portal-login-header">
        <div className="portal-header-top">
          <div className="portal-brand">
            <img className="portal-brand-logo" src="/indian-railways-seal.png" alt="Indian Railways logo" />
            <div>
              <h1>Indian Railways - Workshop Survey Form</h1>
              <p>Workshop Survey System for e-Governance</p>
            </div>
          </div>
          <div className="portal-ministry-copy">
            <span>Government of India</span>
            <strong>Ministry of Railways</strong>
            <small>CRIS - Centre for Railway Information Systems</small>
          </div>
        </div>
        <nav className="portal-nav">
          {NAV_ITEMS.map((item, index) => (
            <Link key={item} className={index === 0 ? 'active' : ''} to="/login">
              {item}
            </Link>
          ))}
        </nav>
      </header>

      <div className="portal-marquee-shell" aria-label="portal updates">
        <div className="portal-marquee-track">
          {MARQUEE_MESSAGES.map((message) => (
            <div key={message} className="portal-marquee-item">
              <span className="portal-carriage" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
              <span>{message}</span>
            </div>
          ))}
        </div>
      </div>

      <main className="portal-login-main">
        <section className="portal-intro">
          <span className="portal-version">Survey - V2.0</span>
          <h2>Workshop Survey Form</h2>
          <p>
            A centralized platform for workshop surveys, zonal review, and Railway Board reporting across Indian Railways.
          </p>
          <div className="portal-feature-tags">
            {FEATURE_TAGS.map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>
        </section>

        <section className="portal-login-card-wrap">
          <form className="portal-login-card" onSubmit={handleSubmit}>
            <div className="portal-login-card-head">
              <h3>Sign In to Survey Portal</h3>
              <p>Authorized personnel only</p>
            </div>

            <div className="portal-login-card-body">
              <label>
                Employee ID / Username
                <input
                  autoComplete="username"
                  required
                  value={form.username}
                  onChange={(event) => setForm({ ...form, username: event.target.value })}
                  placeholder="Enter your employee ID"
                />
              </label>
              <label>
                Password
                <input
                  autoComplete="current-password"
                  required
                  type="password"
                  value={form.password}
                  onChange={(event) => setForm({ ...form, password: event.target.value })}
                  placeholder="Enter your password"
                />
              </label>
              {error ? <p className="form-error">{error}</p> : null}
              <Button type="submit">Sign In</Button>
              <p className="portal-help-copy">Forgot password? Contact IT Help Desk</p>
            </div>

            <div className="portal-login-card-foot">
              <span className="portal-status-dot" />
              <div>
                <strong>Secure connection</strong>
                <span>All activity is monitored and logged</span>
              </div>
            </div>
          </form>

          <div className="portal-demo-strip">
            <strong>Demo access</strong>
            <span className="mono">demo_admin / password123</span>
          </div>
        </section>
      </main>

      <footer className="portal-login-footer">
        <span>&copy; 2026 Centre for Railway Information Systems (CRIS). All rights reserved.</span>
        <div>
          <Link to="/login">NIC</Link>
          <Link to="/login">Privacy Policy</Link>
          <Link to="/login">Terms of Use</Link>
          <Link to="/login">Accessibility</Link>
        </div>
      </footer>
    </div>
  );
}

export default Login;
