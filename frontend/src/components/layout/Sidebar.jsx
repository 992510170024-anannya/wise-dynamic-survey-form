import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { NavLink } from 'react-router-dom';
import { useRole } from '../../hooks/useRole.js';
import { useAuth } from '../../contexts/AuthContext.jsx';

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
  const [theme, setTheme] = useState(() => window.localStorage.getItem('wise-theme') || 'light');
  const links = [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/templates', label: isNR ? 'Zone Templates' : 'Templates', hidden: isWS },
    { to: '/forms', label: 'Assigned Forms', hidden: !isWS },
    { to: '/submissions', label: 'Submissions' },
    { to: '/reports', label: 'Reports', hidden: isWS },
    { to: '/audit', label: 'Audit Log', hidden: !isRB },
    { to: '/admin/orgs', label: isRB ? 'Workshops' : 'Workshop Directory', hidden: !isRB && !isNR },
    { to: '/admin/users', label: 'User Desk', hidden: !isRB },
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
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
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
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            <img className="brand-logo-image" src="/brand-rail-logo.png" alt="" aria-hidden="true" />
            <span className="theme-logo-indicator">{theme === 'dark' ? 'L' : 'D'}</span>
          </button>
          <span className="theme-logo-copy">{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
        </div>
        <h2>WISE</h2>
        <p>{isRB ? 'Railway Board' : isNR ? user?.orgDesc || 'Zone Office' : user?.orgDesc || 'Workshop Unit'}</p>
        <span className="sidebar-tagline">Keeping every workshop return on the right track.</span>
      </div>

      <div className="sidebar-section-label">Operations</div>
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
        <button type="button" className="sidebar-logout" onClick={logout}>Logout</button>
      </div>
    </aside>
  );
}

Sidebar.propTypes = {
  collapsed: PropTypes.bool.isRequired,
  onToggle: PropTypes.func.isRequired,
};

export default Sidebar;
