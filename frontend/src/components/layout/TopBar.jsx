import { useNavigate } from 'react-router-dom';
import Badge from '../shared/Badge.jsx';
import Button from '../shared/Button.jsx';
import LanguageSelector from './LanguageSelector.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';

/**
 * Returns the heading shown in the top bar for the current role.
 * @param {string | undefined} roleLevel Current user role level.
 * @param {function} t Translation function.
 * @returns {string}
 */
function getRoleTitle(roleLevel, t) {
  if (roleLevel === 'RB') {
    return t('topbar.titleRB');
  }

  if (roleLevel === 'NR') {
    return t('topbar.titleNR');
  }

  return t('topbar.titleWS');
}

/**
 * Renders the top utility bar for the protected app shell.
 * @returns {JSX.Element}
 */
function TopBar() {
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const { t } = useLanguage();

  return (
    <div className="topbar">
      <div>
        <div className="topbar-title">{getRoleTitle(user?.roleLevel, t)}</div>
        <div className="topbar-caption">{t('topbar.caption', { org: user?.orgDesc || user?.orgCode })}</div>
      </div>
      <div className="topbar-actions">
        <LanguageSelector />
        <Badge label={`${user?.roleName || user?.roleLevel || 'WISE'} · ${user?.orgCode || 'ORG'}`} tone="default" />
        <Button variant="secondary" onClick={() => navigate('/reports')}>{t('topbar.reports')}</Button>
        <Button onClick={logout}>{t('topbar.logout')}</Button>
      </div>
    </div>
  );
}

export default TopBar;
