import { useEffect, useState } from 'react';
import AppLayout from '../../components/layout/AppLayout.jsx';
import PageHeader from '../../components/layout/PageHeader.jsx';
import Table from '../../components/shared/Table.jsx';
import Button from '../../components/shared/Button.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';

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
          { key: 'created_at', label: 'Created' },
          { key: 'user_id', label: 'User ID' },
          { key: 'action_type', label: 'Action' },
          { key: 'entity_type', label: 'Entity' },
          { key: 'entity_id', label: 'Entity ID' },
        ]}
        rows={logs.map((log) => ({ ...log, id: log.log_id }))}
      />
    </AppLayout>
  );
}

export default AuditLog;
