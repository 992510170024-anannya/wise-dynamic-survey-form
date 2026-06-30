import { NavLink } from 'react-router-dom';
import { useRole } from '../../hooks/useRole.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';

function Sidebar() {
  const { user, logout } = useAuth();
  const { isRB, isNR, isWS } = useRole();
  const { t } = useLanguage();

  const links = [
    { to: '/dashboard', label: t('sidebar.dashboard') },
    { to: '/templates', label: isNR ? t('sidebar.zoneTemplates') : t('sidebar.templates'), hidden: isWS },
    { to: '/forms', label: t('sidebar.assignedForms'), hidden: !isWS },
    { to: '/submissions', label: t('sidebar.submissions') },
    { to: '/reports', label: isWS ? t('sidebar.reports') : t('sidebar.reports') },
    { to: '/audit', label: t('sidebar.auditLog'), hidden: !isRB },
    { to: '/admin/orgs', label: isRB ? t('sidebar.workshops') : t('sidebar.workshopDirectory'), hidden: !isRB && !isNR },
    { to: '/admin/users', label: t('sidebar.userDesk'), hidden: !isRB },
  ];

  return (
    <aside className="sidebar">
      <div className="brand-panel">
        <div className="brand-mark">
          <img className="brand-logo-image" src="/brand-rail-logo.png" alt="Indian Railways brand logo" />
        </div>
        <h2>WISE</h2>
        <p>{isRB ? t('sidebar.railwayBoard') : isNR ? user?.orgDesc || t('sidebar.zoneOffice') : user?.orgDesc || t('sidebar.workshopUnit')}</p>
        <span className="sidebar-tagline">{t('sidebar.brandTagline')}</span>
      </div>
      <div className="sidebar-section-label">{t('sidebar.operations')}</div>
      <nav className="nav-list">
        {links.filter((link) => !link.hidden).map((link) => (
          <NavLink key={link.to} to={link.to} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`.trim()}>
            {link.label}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-footer">
        <div className="user-chip">
          <span className="user-avatar">{(user?.fullName || user?.username || 'W').slice(0, 1).toUpperCase()}</span>
          <div>
            <strong>{user?.fullName || user?.username || 'WISE User'}</strong>
            <span>{user?.roleName || user?.roleLevel || 'Session'}</span>
          </div>
        </div>
        <button type="button" className="sidebar-logout" onClick={logout}>{t('sidebar.logout')}</button>
      </div>
    </aside>
  );
}

export default Sidebar;
