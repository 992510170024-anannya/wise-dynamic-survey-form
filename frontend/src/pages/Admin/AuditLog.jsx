import { useEffect, useState } from 'react';
import AppLayout from '../../components/layout/AppLayout.jsx';
import PageHeader from '../../components/layout/PageHeader.jsx';
import Table from '../../components/shared/Table.jsx';
import Button from '../../components/shared/Button.jsx';
import Badge from '../../components/shared/Badge.jsx';
import EmptyState from '../../components/shared/EmptyState.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';

function getActionTone(action) {
  if (action === 'LOGIN') return 'success';
  if (action === 'DELETE') return 'danger';
  if (action === 'CREATE' || action === 'SUBMIT') return 'warning';
  return 'default';
}

function AuditLog() {
  const { api } = useAuth();
  const [logs, setLogs] = useState([]);
  const [filters, setFilters] = useState({ userId: '', action: '', fromDate: '', toDate: '' });

  async function loadLogs() {
    const response = await api.get('/api/audit', { params: filters });
    setLogs(response.data.logs || []);
  }

  useEffect(() => {
    loadLogs();
  }, []);

  return (
    <AppLayout>
      <PageHeader
        title="Audit Log"
        subtitle="Filter write activity by user, action, and date range."
        actions={<Button variant="secondary" onClick={loadLogs}>Refresh</Button>}
      />
      <div className="card filter-grid">
        <label>User ID<input value={filters.userId} onChange={(event) => setFilters((current) => ({ ...current, userId: event.target.value }))} /></label>
        <label>Action<input value={filters.action} onChange={(event) => setFilters((current) => ({ ...current, action: event.target.value }))} /></label>
        <label>From<input type="date" value={filters.fromDate} onChange={(event) => setFilters((current) => ({ ...current, fromDate: event.target.value }))} /></label>
        <label>To<input type="date" value={filters.toDate} onChange={(event) => setFilters((current) => ({ ...current, toDate: event.target.value }))} /></label>
        <Button onClick={loadLogs}>Apply Filters</Button>
      </div>
      <Table
        columns={[
          { key: 'created_at', label: 'Time', render: (row) => row.created_at ? new Date(row.created_at).toLocaleString() : '-' },
          {
            key: 'actor',
            label: 'Actor',
            render: (row) => (
              <div>
                <strong>{row.full_name || row.username || 'System'}</strong>
                <div className="mono">{row.org_code || 'No org'} / {row.role_level || '-'}</div>
              </div>
            ),
          },
          { key: 'action_type', label: 'Action', render: (row) => <Badge label={row.action_type} tone={getActionTone(row.action_type)} /> },
          { key: 'entity_type', label: 'Entity Type' },
          { key: 'entity_id', label: 'Entity ID' },
          { key: 'ip_address', label: 'IP Address', render: (row) => row.ip_address || '-' },
        ]}
        rows={logs.map((log) => ({ ...log, id: log.log_id }))}
        emptyState={<EmptyState title="No audit events" message="Write actions, login activity, and submissions will appear here." />}
      />
    </AppLayout>
  );
}

export default AuditLog;
