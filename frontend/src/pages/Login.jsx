import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/shared/Button.jsx';
import LanguageSelector from '../components/layout/LanguageSelector.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useLanguage } from '../contexts/LanguageContext.jsx';

/**
 * Renders the split login screen.
 * @returns {JSX.Element}
 */
function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { t } = useLanguage();
  const [form, setForm] = useState({ username: '', password: '' });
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
      const user = await login(form);

    if (user.mustChangePassword) {
      navigate('/force-change-password');
    } else {
      navigate('/');
    } }catch (requestError) {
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
              <h1>{t('login.title')}</h1>
              <p>{t('login.subtitle')}</p>
            </div>
          </div>
          <div className="portal-ministry-copy">
            <span>Government of India</span>
            <strong>Ministry of Railways</strong>
            <small>CRIS · Centre for Railway Information Systems</small>
          </div>
        </div>
        <nav className="portal-nav">
          <a className="active" href="/">{t('login.home')}</a>
          <a href="/">{t('login.about')}</a>
          <a href="/">{t('login.circulars')}</a>
          <a href="/">{t('login.helpDesk')}</a>
          <a href="/">{t('login.contact')}</a>
          <LanguageSelector />
        </nav>
      </header>

      <main className="portal-login-main">
        <section className="portal-intro">
          <span className="portal-version">Survey · V2.0</span>
          <h2>{t('login.welcomeTitle')}</h2>
          <p>{t('login.welcomeCopy')}</p>
          <div className="portal-feature-tags">
            {t('login.featureTags').map((tag) => <span key={tag}>{tag}</span>)}
          </div>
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
                <strong>Secure connection</strong>
                <span>All activity is monitored and logged</span>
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
