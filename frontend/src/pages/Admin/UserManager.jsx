import { useEffect, useState } from 'react';
import AppLayout from '../../components/layout/AppLayout.jsx';
import PageHeader from '../../components/layout/PageHeader.jsx';
import Badge from '../../components/shared/Badge.jsx';
import EmptyState from '../../components/shared/EmptyState.jsx';
import Table from '../../components/shared/Table.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';

function getRoleTone(roleLevel) {
  if (roleLevel === 'RB') return 'danger';
  if (roleLevel === 'NR') return 'success';
  if (roleLevel === 'WS') return 'warning';
  return 'default';
}

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : 'No activity yet';
}

function UserManager() {
  const { api } = useAuth();
  const [users, setUsers] = useState([]);
  const [summary, setSummary] = useState({
    total_users: 0,
    active_users: 0,
    rb_users: 0,
    zone_users: 0,
    workshop_users: 0,
  });

  useEffect(() => {
    api.get('/api/users').then((response) => {
      setUsers(response.data.users || []);
      setSummary(response.data.summary || {});
    });
  }, [api]);

  return (
    <AppLayout>
      <PageHeader
        title="User Desk"
        subtitle="Manage the access picture: who can sign in, which role they hold, and which railway unit they belong to."
      />

      <div className="card-grid">
        <div className="card metric-card">
          <span>Total Users</span>
          <strong>{summary.total_users || 0}</strong>
          <p>{summary.active_users || 0} active accounts available for login.</p>
        </div>
        <div className="card metric-card">
          <span>Board Access</span>
          <strong>{summary.rb_users || 0}</strong>
          <p>Railway Board administrators with full supervision access.</p>
        </div>
        <div className="card metric-card">
          <span>Zone / Workshop</span>
          <strong>{(summary.zone_users || 0) + (summary.workshop_users || 0)}</strong>
          <p>{summary.zone_users || 0} zonal users and {summary.workshop_users || 0} workshop users.</p>
        </div>
      </div>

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
          {
            key: 'identity',
            label: 'User',
            render: (row) => (
              <div>
                <strong>{row.full_name}</strong>
                <div className="mono">{row.username}</div>
              </div>
            ),
          },
          { key: 'email', label: 'Email' },
          { key: 'role', label: 'Role', render: (row) => <Badge label={row.role_name} tone={getRoleTone(row.role_level)} /> },
          { key: 'org', label: 'Organization', render: (row) => `${row.org_code} / ${row.org_desc}` },
          { key: 'is_active', label: 'Status', render: (row) => <Badge label={row.is_active ? 'Active' : 'Inactive'} tone={row.is_active ? 'success' : 'danger'} /> },
          { key: 'last_activity_at', label: 'Last Activity', render: (row) => formatDate(row.last_activity_at) },
          { key: 'write_count', label: 'Write Actions', render: (row) => row.write_count || 0 },
        ]}
        rows={users.map((user) => ({ ...user, id: user.user_id }))}
        emptyState={<EmptyState title="No users found" message="Seeded login accounts will appear here after the database is initialized." />}
      />
    </AppLayout>
  );
}

export default UserManager;
