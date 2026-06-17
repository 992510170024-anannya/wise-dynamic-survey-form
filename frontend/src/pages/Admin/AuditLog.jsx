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
  const [filters, setFilters] = useState({
    search: '',
    action: '',
    fromDate: '',
    toDate: '',
  });
  const [totalLogs, setTotalLogs] = useState(0);

  function buildParams(nextFilters) {
    return Object.fromEntries(
      Object.entries(nextFilters)
        .map(([key, value]) => [key, String(value || '').trim()])
        .filter(([, value]) => value)
    );
  }

  async function loadLogs(nextFilters = filters) {
    const response = await api.get('/api/audit', {
      params: buildParams(nextFilters),
    });

    setLogs(response.data.logs || []);
    setTotalLogs(response.data.pagination?.total || 0);
  }

  function handleSearch(event) {
    event.preventDefault();
    loadLogs(filters);
  }

  function clearSearch() {
    const nextFilters = {
      search: '',
      action: '',
      fromDate: '',
      toDate: '',
    };

    setFilters(nextFilters);
    loadLogs(nextFilters);
  }

  useEffect(() => {
    loadLogs();
  }, []);

  return (
    <AppLayout>
      <PageHeader
        title="Audit Log"
        subtitle="System-captured records for important login, form, template, and review changes."
        actions={
          <Button variant="secondary" onClick={() => loadLogs()}>
            Refresh
          </Button>
        }
      />

      <section className="audit-filter-card card">
        <form className="audit-search-panel" onSubmit={handleSearch}>
          <label className="audit-search-field">
            Search audits
            <input
              value={filters.search}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  search: event.target.value,
                }))
              }
              placeholder="Action, user ID, form, template, or record ID"
            />
          </label>

          <label>
            Activity type
            <select
              value={filters.action}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  action: event.target.value,
                }))
              }
            >
              <option value="">All activity</option>
              <option value="LOGIN">Login</option>
              <option value="CREATE">Created</option>
              <option value="UPDATE">Updated</option>
              <option value="DELETE">Deleted</option>
              <option value="SUBMIT">Submitted</option>
            </select>
          </label>

          <label>
            From
            <input
              type="date"
              value={filters.fromDate}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  fromDate: event.target.value,
                }))
              }
            />
          </label>

          <label>
            To
            <input
              type="date"
              value={filters.toDate}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  toDate: event.target.value,
                }))
              }
            />
          </label>

          <div className="audit-search-actions">
            <Button type="submit">Search</Button>
            <Button variant="ghost" onClick={clearSearch}>
              Clear
            </Button>
          </div>
        </form>
      </section>

      <div className="audit-table-head">
        <div>
          <h3>Recorded Activity</h3>
          <p>
            {totalLogs} matching record{totalLogs === 1 ? '' : 's'} found
          </p>
        </div>
      </div>

      <Table
        columns={[
          {
            key: 'created_at',
            label: 'Time',
            render: (row) =>
              row.created_at
                ? new Date(row.created_at).toLocaleString()
                : '-',
          },
          {
            key: 'actor',
            label: 'Actor',
            render: (row) => (
              <div>
                <strong>
                  {row.full_name || row.username || 'System'}
                </strong>
                <div className="mono">
                  {row.org_code || 'No org'} / {row.role_level || '-'}
                </div>
              </div>
            ),
          },
          {
            key: 'action_type',
            label: 'Action',
            render: (row) => (
              <Badge
                label={row.action_type}
                tone={getActionTone(row.action_type)}
              />
            ),
          },
          { key: 'entity_type', label: 'Entity Type' },
          { key: 'entity_id', label: 'Entity ID' },
          {
            key: 'ip_address',
            label: 'IP Address',
            render: (row) => row.ip_address || '-',
          },
        ]}
        rows={logs.map((log) => ({
          ...log,
          id: log.log_id,
        }))}
        emptyState={
          <EmptyState
            title="No audit events"
            message="Write actions, login activity, and submissions will appear here."
          />
        }
      />
    </AppLayout>
  );
}

export default AuditLog;