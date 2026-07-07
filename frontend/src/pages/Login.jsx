import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/shared/Button.jsx';
import LanguageSelector from '../components/layout/LanguageSelector.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useLanguage } from '../contexts/LanguageContext.jsx';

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

function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { t } = useLanguage();
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [activeSection, setActiveSection] = useState('home');
  const section = PORTAL_SECTIONS[activeSection];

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
              <h1>{t('login.title')}</h1>
              <p>{t('login.subtitle')}</p>
            </div>
          </div>
          <div className="portal-ministry-copy">
            <span>Government of India</span>
            <strong>Ministry of Railways</strong>
            <small>CRIS - Centre for Railway Information Systems</small>
          </div>
        </div>
        <nav className="portal-nav" aria-label="Portal information">
          {renderNavButton('home', t('login.home'))}
          {renderNavButton('about', t('login.about'))}
          {renderNavButton('help', t('login.helpDesk'))}
          {renderNavButton('contact', t('login.contact'))}
          <LanguageSelector />
        </nav>
      </header>

      <main className="portal-login-main">
        <section className="portal-intro">
          <span className="portal-version">Survey - V2.0</span>
          <h2>{t('login.welcomeTitle')}</h2>
          <p>{t('login.welcomeCopy')}</p>
          <div className="portal-feature-tags">
            {t('login.featureTags').map((tag) => <span key={tag}>{tag}</span>)}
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
              <h3>{t('login.signInTitle')}</h3>
              <p>{t('login.signInCaption')}</p>
            </div>

            <div className="portal-login-card-body">
              <label>
                {t('login.username')}
                <input
                  value={form.username}
                  onChange={(event) => setForm({ ...form, username: event.target.value })}
                  placeholder={t('login.placeholderUsername')}
                />
              </label>
              <label>
                {t('login.password')}
                <input
                  type="password"
                  value={form.password}
                  onChange={(event) => setForm({ ...form, password: event.target.value })}
                  placeholder={t('login.placeholderPassword')}
                />
              </label>
              {error ? <p className="form-error">{error}</p> : null}
              <Button type="submit">{t('login.signInButton')}</Button>
              <p className="portal-help-copy">{t('login.forgotPassword')}</p>
            </div>

            <div className="portal-login-card-foot">
              <span className="portal-status-dot" />
              <div>
                <strong>{t('login.secureConnection')}</strong>
                <span>{t('login.monitoredActivity')}</span>
              </div>
            </div>
          </form>

          <div className="portal-demo-strip">
            <strong>{t('login.demoAccess')}</strong>
            <span className="mono">{t('login.demoCredentials')}</span>
          </div>
        </section>
      </main>

      <footer className="portal-login-footer">
        <span>{t('login.copyright')}</span>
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
