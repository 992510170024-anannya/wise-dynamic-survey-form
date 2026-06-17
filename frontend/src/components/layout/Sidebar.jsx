import { NavLink } from 'react-router-dom';
import LogoutConfirmButton from '../auth/LogoutConfirmButton.jsx';
import { useRole } from '../../hooks/useRole.js';
import { useAuth } from '../../contexts/AuthContext.jsx';

function Sidebar() {
  const { user } = useAuth();
  const { isRB, isNR, isWS } = useRole();
  const links = [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/templates', label: isNR ? 'Zone Templates' : 'Templates', hidden: isWS },
    { to: '/forms', label: 'Assigned Forms', hidden: !isWS },
    { to: '/submissions', label: 'Submissions' },
    { to: '/reports', label: 'Reports' },
    { to: '/audit', label: 'Audit Log', hidden: !isRB },
    { to: '/admin/orgs', label: isRB ? 'Workshops' : 'Workshop Directory', hidden: !isRB && !isNR },
    { to: '/admin/users', label: 'User Desk', hidden: !isRB },
  ];

  return (
    <aside className="sidebar">
      <div className="brand-panel">
        <div className="brand-mark">
          <img className="brand-logo-image" src="/brand-rail-logo.png" alt="Indian Railways brand logo" />
        </div>
        <h2>WISE</h2>
        <p>{isRB ? 'Railway Board' : isNR ? user?.orgDesc || 'Zone Office' : user?.orgDesc || 'Workshop Unit'}</p>
        <span className="sidebar-tagline">Keeping every workshop return on the right track.</span>
      </div>
      <div className="sidebar-section-label">Operations</div>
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
        <LogoutConfirmButton className="sidebar-logout" useNativeButton />
      </div>
    </aside>
  );
}

export default Sidebar;
