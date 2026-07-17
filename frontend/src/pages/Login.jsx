import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/shared/Button.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';

const PORTAL_SECTIONS = {
  about: {
    title: 'About WISE',
    summary: 'WISE enables structured workshop reporting, zonal review, and Railway Board monitoring through secure dynamic forms and analytics.',
    items: [
      'Standardised reporting workflows for Railway Board, zonal offices, and workshops.',
      'Secure monthly returns with searchable submissions and audit-backed activity tracking.',
      'Operational analytics for production, safety, attendance, energy, inventory, and maintenance reporting.',
    ],
  },
  help: {
    title: 'Help Desk',
    summary: 'For login, role access, and data submission support, contact the designated WISE support desk.',
    items: [
      'Email: wise.support@cris.example',
      'Phone: 011-0000-0000, Monday to Friday, 09:30 to 18:00',
      'Use your assigned username, select the correct month/year, and save drafts before final submission.',
    ],
  },
  contact: {
    title: 'Contact',
    summary: 'Official coordination channels for CRIS and Ministry of Railways project teams.',
    items: [
      'Centre for Railway Information Systems, Chanakyapuri, New Delhi',
      'Ministry of Railways, Rail Bhavan, New Delhi',
      'For administrative changes, contact your nominated zonal WISE coordinator.',
    ],
  },
};

/**
 * Renders the split login screen.
 * @returns {JSX.Element}
 */
function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [activeSection, setActiveSection] = useState('home');
  const section = PORTAL_SECTIONS[activeSection];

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

  function renderNavButton(key, label) {
    return (
      <button
        key={key}
        type="button"
        className={activeSection === key ? 'active' : ''}
        onClick={() => setActiveSection(key)}
      >
        {label}
      </button>
    );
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
            <small>CRIS - Centre for Railway Information Systems</small>
          </div>
        </div>
        <nav className="portal-nav" aria-label="Portal information">
          {renderNavButton('home', 'Home')}
          {renderNavButton('about', 'About WISE')}
          {renderNavButton('help', 'Help Desk')}
          {renderNavButton('contact', 'Contact')}
        </nav>
      </header>

      <main className="portal-login-main">
        <section className="portal-intro">
          <h2>Workshop Dynamic Survey Form</h2>
          <p>
            Secure dynamic reporting for Indian Railway workshops, zonal offices, and Railway Board monitoring.
          </p>
          <div className="portal-feature-tags">
            <span>Railway Board</span>
            <span>Zonal Railways</span>
            <span>Workshops</span>
            <span>Secured Access</span>
            <span>Dynamic Forms</span>
          </div>

          {section ? (
            <div className="portal-info-panel" id={`portal-${activeSection}`}>
              <h3>{section.title}</h3>
              <p>{section.summary}</p>
              <ul>
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ) : null}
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
                <input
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