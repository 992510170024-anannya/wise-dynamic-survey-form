import LogoutConfirmButton from '../auth/LogoutConfirmButton.jsx';
import Badge from '../shared/Badge.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';

/**
 * Returns the heading shown in the top bar for the current role.
 * @param {string | undefined} roleLevel Current user role level.
 * @returns {string}
 */
function getRoleTitle(roleLevel) {
  if (roleLevel === 'RB') {
    return 'Railway Board Command Centre';
  }

  if (roleLevel === 'NR') {
    return 'Zonal Operations Desk';
  }

  return 'Workshop Response Console';
}

/**
 * Renders the top utility bar for the protected app shell.
 * @returns {JSX.Element}
 */
function TopBar() {
  const { user } = useAuth();

  return (
    <div className="topbar">
      <div>
        <div className="topbar-title">{getRoleTitle(user?.roleLevel)}</div>
        <div className="topbar-caption">{user?.orgDesc || user?.orgCode} / operational reporting access</div>
      </div>
      <div className="topbar-actions">
        <Badge label={`${user?.roleName || user?.roleLevel || 'WISE'} · ${user?.orgCode || 'ORG'}`} tone="default" />
        <LogoutConfirmButton />
      </div>
    </div>
  );
}

export default TopBar;
