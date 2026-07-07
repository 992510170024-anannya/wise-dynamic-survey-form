import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { NavLink } from 'react-router-dom';
import { useRole } from '../../hooks/useRole.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';

function getShortLabel(label) {
  return label
    .split(' ')
    .map((part) => part.slice(0, 1))
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function Sidebar({ collapsed, onToggle }) {
  const { user, logout } = useAuth();
  const { isRB, isNR, isWS } = useRole();
  const { t } = useLanguage();
  const [theme, setTheme] = useState(() => window.localStorage.getItem('wise-theme') || 'light');
  const links = [
    { to: '/dashboard', label: t('sidebar.dashboard') },
    { to: '/templates', label: isNR ? t('sidebar.zoneTemplates') : t('sidebar.templates'), hidden: isWS },
    { to: '/forms', label: t('sidebar.assignedForms'), hidden: !isWS },
    { to: '/submissions', label: t('sidebar.submissions') },
    { to: '/reports', label: t('sidebar.reports'), hidden: isWS },
    { to: '/audit', label: t('sidebar.auditLog'), hidden: !isRB },
    { to: '/admin/orgs', label: isRB ? t('sidebar.workshops') : t('sidebar.workshopDirectory'), hidden: !isRB && !isNR },
    { to: '/admin/users', label: t('sidebar.userDesk'), hidden: !isRB },
  ];

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem('wise-theme', theme);
  }, [theme]);

  function toggleTheme() {
    setTheme((currentTheme) => (currentTheme === 'dark' ? 'light' : 'dark'));
  }

  return (
    <aside className={`sidebar ${collapsed ? 'is-collapsed' : ''}`.trim()}>
      <div className="sidebar-controls">
        <button
          type="button"
          className="sidebar-collapse-button"
          onClick={onToggle}
          aria-label={collapsed ? t('sidebar.expandSidebar') : t('sidebar.collapseSidebar')}
          title={collapsed ? t('sidebar.expandSidebar') : t('sidebar.collapseSidebar')}
        >
          {collapsed ? '>' : '<'}
        </button>
      </div>

      <div className="brand-panel">
        <div className="brand-topline">
          <button
            type="button"
            className="brand-mark theme-logo-toggle"
            onClick={toggleTheme}
            title={theme === 'dark' ? t('sidebar.switchToLightMode') : t('sidebar.switchToDarkMode')}
            aria-label={theme === 'dark' ? t('sidebar.switchToLightMode') : t('sidebar.switchToDarkMode')}
          >
            <img className="brand-logo-image" src="/brand-rail-logo.png" alt="" aria-hidden="true" />
            <span className="theme-logo-indicator">{theme === 'dark' ? 'L' : 'D'}</span>
          </button>
          <span className="theme-logo-copy">{theme === 'dark' ? t('sidebar.lightMode') : t('sidebar.darkMode')}</span>
        </div>
        <h2>WISE</h2>
        <p>{isRB ? t('sidebar.railwayBoard') : isNR ? user?.orgDesc || t('sidebar.zoneOffice') : user?.orgDesc || t('sidebar.workshopUnit')}</p>
        <span className="sidebar-tagline">{t('sidebar.brandTagline')}</span>
      </div>
      <div className="sidebar-section-label">{t('sidebar.operations')}</div>
      <nav className="nav-list">
        {links.filter((link) => !link.hidden).map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            title={link.label}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`.trim()}
          >
            <span className="nav-short" aria-hidden="true">{getShortLabel(link.label)}</span>
            <span className="nav-label">{link.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="user-chip">
          <span className="user-avatar">{(user?.fullName || user?.username || 'W').slice(0, 1).toUpperCase()}</span>
          <div>
            <strong>{user?.fullName || user?.username || t('sidebar.wiseUser')}</strong>
            <span>{user?.roleName || user?.roleLevel || t('sidebar.session')}</span>
          </div>
        </div>
        <button type="button" className="sidebar-logout" onClick={logout}>{t('sidebar.logout')}</button>
      </div>
    </aside>
  );
}

Sidebar.propTypes = {
  collapsed: PropTypes.bool.isRequired,
  onToggle: PropTypes.func.isRequired,
};

export default Sidebar;
