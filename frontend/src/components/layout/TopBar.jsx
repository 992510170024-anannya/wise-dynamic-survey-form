import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Badge from '../shared/Badge.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';

function getRoleTitle(roleLevel) {
  if (roleLevel === 'RB') return 'Railway Board Command Centre';
  if (roleLevel === 'NR') return 'Zonal Operations Desk';
  return 'Workshop Response Console';
}

function TopBar() {
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <div className="topbar">
      <div>
        <div className="topbar-title">{getRoleTitle(user?.roleLevel)}</div>
        <div className="topbar-caption">
          {user?.orgDesc || user?.orgCode} / operational reporting access
        </div>
      </div>

      <div className="topbar-actions">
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
            <div
              className="topbar-menu"
            >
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