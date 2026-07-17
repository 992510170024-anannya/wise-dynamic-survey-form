import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Badge from '../shared/Badge.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';

const LANGUAGE_OPTIONS = [
  { value: 'en', label: 'English', htmlLang: 'en' },
  { value: 'hi', label: 'हिन्दी', htmlLang: 'hi' },
];

function getRoleTitle(roleLevel) {
  if (roleLevel === 'RB') return 'Railway Board Command Centre';
  if (roleLevel === 'NR') return 'Zonal Operations Desk';
  return 'Workshop Response Console';
}

function TopBar() {
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState(() => (
    window.localStorage.getItem('wise-language') || 'en'
  ));

  useEffect(() => {
    const selectedLanguage = LANGUAGE_OPTIONS.find((option) => option.value === language)
      || LANGUAGE_OPTIONS[0];

    window.localStorage.setItem('wise-language', selectedLanguage.value);
    document.documentElement.lang = selectedLanguage.htmlLang;
    window.dispatchEvent(new CustomEvent('wise-language-change', {
      detail: { language: selectedLanguage.value },
    }));
  }, [language]);

  return (
    <div className="topbar">
      <div>
        <div className="topbar-title">{getRoleTitle(user?.roleLevel)}</div>
        <div className="topbar-caption">
          {user?.orgDesc || user?.orgCode} / operational reporting access
        </div>
      </div>

      <div className="topbar-actions">
        <div className="topbar-profile-menu-wrap">
          <button
            type="button"
            className="topbar-profile-trigger"
            onClick={() => setOpen(!open)}
            aria-haspopup="menu"
            aria-expanded={open}
          >
            <Badge
              label={`${user?.roleName || user?.roleLevel || 'WISE'} - ${user?.orgCode || 'ORG'} v`}
              tone="default"
            />
          </button>

          {open && (
            <div
              className="topbar-menu"
              role="menu"
            >
              <div className="topbar-menu-section">
                <span className="topbar-menu-label">Language</span>
                <div className="language-toggle" role="group" aria-label="Language">
                  {LANGUAGE_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      className={language === option.value ? 'active' : ''}
                      onClick={() => setLanguage(option.value)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="topbar-menu-divider" />

              <button
                onClick={() => {
                  setOpen(false);
                  navigate('/submissions');
                }}
                className="topbar-menu-button"
              >
                Profile
              </button>

              <button
                onClick={() => {
                  setOpen(false);
                  navigate('/change-password');
                }}
                className="topbar-menu-button"
              >
                Change Password
              </button>

              <button
                onClick={() => {
                  setOpen(false);
                  logout();
                }}
                className="topbar-menu-button danger"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default TopBar;
