import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/shared/Button.jsx';
import LanguageSelector from '../components/layout/LanguageSelector.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useLanguage } from '../contexts/LanguageContext.jsx';

function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { t } = useLanguage();
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [activeSection, setActiveSection] = useState('home');
  const portalSections = {
    about: {
      title: t('login.about'),
      summary: t('ui.aboutSummary'),
      items: [t('ui.aboutItem1'), t('ui.aboutItem2'), t('ui.aboutItem3')],
    },
    help: {
      title: t('login.helpDesk'),
      summary: t('ui.helpSummary'),
      items: [t('ui.helpItem1'), t('ui.helpItem2'), t('ui.helpItem3')],
    },
    contact: {
      title: t('login.contact'),
      summary: t('ui.contactSummary'),
      items: [t('ui.contactItem1'), t('ui.contactItem2'), t('ui.contactItem3')],
    },
  };
  const section = portalSections[activeSection];

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    try {
      await login(form);
      navigate('/');
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message || t('login.unableSignIn'));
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
            <img className="portal-brand-logo" src="/indian-railways-seal.png" alt={t('login.railwaysLogoAlt')} />
            <div>
              <h1>{t('login.title')}</h1>
              <p>{t('login.subtitle')}</p>
            </div>
          </div>
          <div className="portal-ministry-copy">
            <span>{t('ui.government')}</span>
            <strong>{t('ui.ministry')}</strong>
            <small>{t('ui.cris')}</small>
          </div>
        </div>
        <nav className="portal-nav" aria-label={t('login.portalInformation')}>
          {renderNavButton('home', t('login.home'))}
          {renderNavButton('about', t('login.about'))}
          {renderNavButton('help', t('login.helpDesk'))}
          {renderNavButton('contact', t('login.contact'))}
          <LanguageSelector />
        </nav>
      </header>

      <main className="portal-login-main">
        <section className="portal-intro">
          <span className="portal-version">{t('ui.portalVersion')}</span>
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
          <a href="/">{t('ui.nic')}</a>
          <a href="/">{t('ui.privacyPolicy')}</a>
          <a href="/">{t('ui.termsOfUse')}</a>
          <a href="/">{t('ui.accessibility')}</a>
        </div>
      </footer>
    </div>
  );
}

export default Login;
