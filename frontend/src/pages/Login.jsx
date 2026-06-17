import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/shared/Button.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';

/**
 * Renders the split login screen.
 * @returns {JSX.Element}
 */
function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState({ username: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  /**
   * Submits the login form.
   * @param {import('react').FormEvent<HTMLFormElement>} event Form event.
   * @returns {Promise<void>}
   */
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
              <h1>Indian Railways - Workshop Information System Overview</h1>
              <p>Workshop Survey System for e-Governance</p>
            </div>
          </div>
          <div className="portal-ministry-copy">
            <span>Government of India</span>
            <strong>Ministry of Railways</strong>
            <small>CRIS · Centre for Railway Information Systems</small>
          </div>
        </div>
        <nav className="portal-nav">
          <a className="active" href="/">Home</a>
          <a href="/">About WISE</a>
          <a href="/">Circulars</a>
          <a href="/">Help Desk</a>
          <a href="/">Contact</a>
        </nav>
      </header>

      <main className="portal-login-main">
        <section className="portal-intro">
          <span className="portal-version">Survey · V2.0</span>
          <h2>Workshop Dynamic Survey Form</h2>
          <p>
            A centralized platform for workshop surveys, zonal review, and Railway Board reporting across Indian Railways.
          </p>
          <div className="portal-feature-tags">
            <span>Railway Board</span>
            <span>Zonal Railways</span>
            <span>Workshops</span>
            <span>Secured Access</span>
            <span>Dynamic Forms</span>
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
                  value={form.username}
                  onChange={(event) => setForm({ ...form, username: event.target.value })}
                  placeholder="Enter your employee ID"
                />
              </label>
              <label>
                Password
                <div className="password-input-wrapper">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={form.password}
                    onChange={(event) =>
                      setForm({ ...form, password: event.target.value })
                    }
                    placeholder="Enter your password"
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? "🙈" : "👁️"}
                  </button>
                </div>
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
          <a href="/">NIC</a>
          <a href="/">Privacy Policy</a>
          <a href="/">Terms of Use</a>
          <a href="/">Accessibility</a>
        </div>
      </footer>
    </div>

    
  );
}

export default Login;
