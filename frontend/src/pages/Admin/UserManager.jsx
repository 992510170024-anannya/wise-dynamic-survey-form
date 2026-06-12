import { useEffect, useState } from 'react';
import AppLayout from '../../components/layout/AppLayout.jsx';
import PageHeader from '../../components/layout/PageHeader.jsx';
import EmptyState from '../../components/shared/EmptyState.jsx';
import Table from '../../components/shared/Table.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';

/**
 * Displays RB-level access references and recent audit activity.
 * @returns {JSX.Element}
 */
function UserManager() {
  const { api } = useAuth();
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    api.get('/api/audit-log', { params: { limit: 12 } }).then((response) => setLogs(response.data.logs));
  }, [api]);

  return (
    <AppLayout>
      <PageHeader title="User Desk" subtitle="Seed access references and recent audit activity for board-level supervision." />
      <div className="card-grid">
        <div className="card credential-card">
          <h3>Railway Board Admin</h3>
          <p className="mono">demo_admin / password123</p>
        </div>
        <div className="card credential-card">
          <h3>Zonal Officer</h3>
          <p className="mono">demo_zone / password123</p>
        </div>
        <div className="card credential-card">
          <h3>Workshop User</h3>
          <p className="mono">demo_workshop / password123</p>
        </div>
      </div>
      <Table
        columns={[
          { key: 'user_id', label: 'User ID' },
          { key: 'action_type', label: 'Action Type' },
          { key: 'entity_type', label: 'Entity' },
          { key: 'created_at', label: 'Timestamp', render: (row) => row.created_at ? new Date(row.created_at).toLocaleString() : '-' },
        ]}
        rows={logs.map((log) => ({ ...log, id: log.log_id }))}
        emptyState={<EmptyState title="No audit events" message="Login, update, and submit activity will appear here after user actions." />}
      />
    </AppLayout>
  );
}

export default UserManager;
