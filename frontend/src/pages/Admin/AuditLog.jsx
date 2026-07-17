import { useCallback, useEffect, useMemo, useState } from 'react';
import AppLayout from '../../components/layout/AppLayout.jsx';
import PageHeader from '../../components/layout/PageHeader.jsx';
import Table from '../../components/shared/Table.jsx';
import Button from '../../components/shared/Button.jsx';
import Badge from '../../components/shared/Badge.jsx';
import EmptyState from '../../components/shared/EmptyState.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';

function getActionTone(action) {
  if (action === 'LOGIN') return 'success';
  if (action === 'DELETE' || action === 'REJECT') return 'danger';
  if (action === 'CREATE' || action === 'SUBMIT' || action === 'UPDATE') return 'warning';
  return 'default';
}

function formatDateTime(value) {
  return value ? new Date(value).toLocaleString() : '-';
}

function getEventLabel(log) {
  const actor = log.full_name || log.username || 'System';
  const action = String(log.action_type || 'ACTIVITY').toLowerCase();
  const entity = String(log.entity_type || 'record').replace(/_/g, ' ');
  return `${actor} performed ${action} on ${entity}`;
}

function getRelativeTime(value) {
  if (!value) return 'time not available';

  const diffMs = Date.now() - new Date(value).getTime();
  const diffMinutes = Math.max(0, Math.round(diffMs / 60000));

  if (diffMinutes < 1) return 'just now';
  if (diffMinutes < 60) return `${diffMinutes} min ago`;

  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} hr ago`;

  return `${Math.round(diffHours / 24)} day ago`;
}

function AuditLog() {
  const { api } = useAuth();
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ total: 0 });
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [error, setError] = useState('');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await api.get('/api/audit', { params: { limit: 50 } });
      setLogs(response.data.logs || []);
      setPagination(response.data.pagination || { total: 0 });
      setLastUpdated(new Date());
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message || 'Unable to load realtime audit activity.');
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    loadLogs();
    const timer = window.setInterval(loadLogs, 15000);

    return () => window.clearInterval(timer);
  }, [loadLogs]);

  const activitySummary = useMemo(() => {
    const actionCounts = logs.reduce((counts, log) => {
      const action = log.action_type || 'OTHER';
      counts[action] = (counts[action] || 0) + 1;
      return counts;
    }, {});

    const activeUsers = new Set(logs.map((log) => log.user_id).filter(Boolean)).size;
    const latestLogin = logs.find((log) => log.action_type === 'LOGIN');
    const latestWrite = logs.find((log) => log.action_type !== 'LOGIN');

    return {
      activeUsers,
      loginCount: actionCounts.LOGIN || 0,
      writeCount: logs.length - (actionCounts.LOGIN || 0),
      latestLogin,
      latestWrite,
    };
  }, [logs]);

  const recentEvents = logs.slice(0, 6);

  return (
    <AppLayout>
      <PageHeader
        title="Audit Log"
        subtitle="Realtime system usage stream for login, template, submission, and report activity."
        actions={(
          <Button variant="secondary" onClick={loadLogs} disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh'}
          </Button>
        )}
      />

      <div className="audit-live-toolbar">
        <div>
          <span className="audit-live-dot" />
          <strong>Live activity</strong>
          <small>Auto-refreshes every 15 seconds</small>
        </div>
        <span>{lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : 'Waiting for activity'}</span>
      </div>

      {error ? <div className="summary-card report-error">{error}</div> : null}

      <div className="audit-live-grid">
        <div className="card audit-stat-card">
          <span>Total Events</span>
          <strong>{pagination.total || logs.length}</strong>
          <p>Events available in the audit trail.</p>
        </div>
        <div className="card audit-stat-card">
          <span>Recent Users</span>
          <strong>{activitySummary.activeUsers}</strong>
          <p>Users seen in the latest activity window.</p>
        </div>
        <div className="card audit-stat-card">
          <span>Login Events</span>
          <strong>{activitySummary.loginCount}</strong>
          <p>{activitySummary.latestLogin ? getRelativeTime(activitySummary.latestLogin.created_at) : 'No recent login'}</p>
        </div>
        <div className="card audit-stat-card">
          <span>Write Activity</span>
          <strong>{activitySummary.writeCount}</strong>
          <p>{activitySummary.latestWrite ? getRelativeTime(activitySummary.latestWrite.created_at) : 'No recent write'}</p>
        </div>
      </div>

      <div className="card audit-feed-card">
        <div className="card-heading">
          <div>
            <h3>Realtime Usage Feed</h3>
            <p>Latest login and write events captured by the system audit logger.</p>
          </div>
          <Badge label={`${logs.length} latest`} tone="default" />
        </div>

        {recentEvents.length > 0 ? (
          <div className="audit-event-list">
            {recentEvents.map((log) => (
              <article key={log.log_id} className="audit-event-card">
                <div className="audit-event-icon">
                  {String(log.action_type || 'A').slice(0, 1)}
                </div>
                <div>
                  <div className="audit-event-title">
                    <strong>{getEventLabel(log)}</strong>
                    <Badge label={log.action_type || 'ACTIVITY'} tone={getActionTone(log.action_type)} />
                  </div>
                  <p>
                    {log.org_code || 'No org'} / {log.role_level || '-'} / {formatDateTime(log.created_at)}
                  </p>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState title="No realtime audit events" message="Login and write usage will appear here automatically." />
        )}
      </div>

      <Table
        className="audit-log-table"
        columns={[
          { key: 'created_at', label: 'Time', render: (row) => formatDateTime(row.created_at) },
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