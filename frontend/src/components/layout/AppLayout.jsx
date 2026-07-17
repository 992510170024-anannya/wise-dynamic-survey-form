import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import Sidebar from './Sidebar.jsx';
import TopBar from './TopBar.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';

/**
 * Wraps protected pages with the shared app shell.
 * @param {{children: import('react').ReactNode}} props Component props.
 * @returns {JSX.Element}
 */
function AppLayout({ children }) {
  const { user } = useAuth();
  const roleClass = user?.roleLevel ? `role-${String(user.roleLevel).toLowerCase()}` : 'role-guest';
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => window.localStorage.getItem('wise-sidebar-collapsed') === 'true');

  useEffect(() => {
    window.localStorage.setItem('wise-sidebar-collapsed', String(sidebarCollapsed));
  }, [sidebarCollapsed]);

  return (
    <div className={`app-shell ${roleClass} ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`.trim()}>
      <Sidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed((current) => !current)} />
      <main className="app-main">
        <TopBar />
        <div className="app-content">{children}</div>
      </main>
    </div>
  );
}

AppLayout.propTypes = {
  children: PropTypes.node.isRequired,
};

export default AppLayout;