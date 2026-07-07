import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Badge from '../shared/Badge.jsx';
import LanguageSelector from './LanguageSelector.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';

function getRoleTitle(roleLevel, t) {
  if (roleLevel === 'RB') return t('topbar.titleRB');
  if (roleLevel === 'NR') return t('topbar.titleNR');
  return t('topbar.titleWS');
}

function TopBar() {
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);

  return (
    <div className="topbar">
      <div>
        <div className="topbar-title">{getRoleTitle(user?.roleLevel, t)}</div>
        <div className="topbar-caption">{t('topbar.caption', { org: user?.orgDesc || user?.orgCode })}</div>
      </div>

      <div className="topbar-actions">
        <LanguageSelector />
        <div style={{ position: 'relative' }}>
          <div
            onClick={() => setOpen(!open)}
            style={{ cursor: 'pointer' }}
          >
            <Badge
              label={`${user?.roleName || user?.roleLevel || 'WISE'} - ${user?.orgCode || 'ORG'} v`}
              tone="default"
            />
          </div>

          {open && (
            <div className="topbar-menu">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  navigate('/submissions');
                }}
                className="topbar-menu-button"
              >
                {t('ui.profile')}
              </button>

              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  navigate('/change-password');
                }}
                className="topbar-menu-button"
              >
                {t('ui.changePassword')}
              </button>

              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  logout();
                }}
                className="topbar-menu-button danger"
              >
                {t('topbar.logout')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default TopBar;
