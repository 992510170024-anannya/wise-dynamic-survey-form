import { useCallback, useEffect, useMemo, useState } from 'react';
import AppLayout from '../../components/layout/AppLayout.jsx';
import PageHeader from '../../components/layout/PageHeader.jsx';
import Table from '../../components/shared/Table.jsx';
import Button from '../../components/shared/Button.jsx';
import Badge from '../../components/shared/Badge.jsx';
import EmptyState from '../../components/shared/EmptyState.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';

function getActionTone(action) {
  if (action === 'LOGIN') return 'success';
  if (action === 'DELETE' || action === 'REJECT') return 'danger';
  if (action === 'CREATE' || action === 'SUBMIT' || action === 'UPDATE') return 'warning';
  return 'default';
}

function formatDateTime(value) {
  return value ? new Date(value).toLocaleString() : '-';
}

function getEventLabel(log, t) {
  const actor = log.full_name || log.username || t('auditLog.system');
  const action = String(log.action_type || 'ACTIVITY').toLowerCase();
  const entity = String(log.entity_type || 'record').replace(/_/g, ' ');
  return t('ui.eventLabel', { actor, action, entity });
}

function getRelativeTime(value, t) {
  if (!value) return t('ui.timeNotAvailable');

  const diffMs = Date.now() - new Date(value).getTime();
  const diffMinutes = Math.max(0, Math.round(diffMs / 60000));

  if (diffMinutes < 1) return t('ui.justNow');
  if (diffMinutes < 60) return t('ui.minutesAgo', { count: diffMinutes });

  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) return t('ui.hoursAgo', { count: diffHours });

  return t('ui.daysAgo', { count: Math.round(diffHours / 24) });
}

function AuditLog() {
  const { api } = useAuth();
  const { t } = useLanguage();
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
      setError(requestError.response?.data?.error?.message || t('ui.unableLoadAudit'));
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
        title={t('auditLog.title')}
        subtitle={t('ui.auditSubtitle')}
        actions={(
          <Button variant="secondary" onClick={loadLogs} disabled={loading}>
            {loading ? t('ui.refreshing') : t('auditLog.refresh')}
          </Button>
        )}
      />

      <div className="audit-live-toolbar">
        <div>
          <span className="audit-live-dot" />
          <strong>{t('ui.liveActivity')}</strong>
          <small>{t('ui.autoRefresh')}</small>
        </div>
        <span>{lastUpdated ? t('ui.updatedAt', { time: lastUpdated.toLocaleTimeString() }) : t('ui.waitingForActivity')}</span>
      </div>

      {error ? <div className="summary-card report-error">{error}</div> : null}

      <div className="audit-live-grid">
        <div className="card audit-stat-card">
          <span>{t('ui.totalEvents')}</span>
          <strong>{pagination.total || logs.length}</strong>
          <p>{t('ui.totalEventsHelp')}</p>
        </div>
        <div className="card audit-stat-card">
          <span>{t('ui.recentUsers')}</span>
          <strong>{activitySummary.activeUsers}</strong>
          <p>{t('ui.recentUsersHelp')}</p>
        </div>
        <div className="card audit-stat-card">
          <span>{t('ui.loginEvents')}</span>
          <strong>{activitySummary.loginCount}</strong>
          <p>{activitySummary.latestLogin ? getRelativeTime(activitySummary.latestLogin.created_at, t) : t('ui.noRecentLogin')}</p>
        </div>
        <div className="card audit-stat-card">
          <span>{t('ui.writeActivity')}</span>
          <strong>{activitySummary.writeCount}</strong>
          <p>{activitySummary.latestWrite ? getRelativeTime(activitySummary.latestWrite.created_at, t) : t('ui.noRecentWrite')}</p>
        </div>
      </div>

      <div className="card audit-feed-card">
        <div className="card-heading">
          <div>
              <h3>{t('ui.realtimeFeed')}</h3>
              <p>{t('ui.realtimeFeedMessage')}</p>
            </div>
          <Badge label={t('ui.latestCount', { count: logs.length })} tone="default" />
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
                    <strong>{getEventLabel(log, t)}</strong>
                    <Badge label={log.action_type || t('ui.activity')} tone={getActionTone(log.action_type)} />
                  </div>
                  <p>
                    {log.org_code || t('ui.noOrg')} / {log.role_level || '-'} / {formatDateTime(log.created_at)}
                  </p>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState title={t('ui.noRealtimeEvents')} message={t('ui.noRealtimeEventsMessage')} />
        )}
      </div>

      <Table
        className="audit-log-table"
        columns={[
          { key: 'created_at', label: t('auditLog.time'), render: (row) => formatDateTime(row.created_at) },
          {
            key: 'actor',
            label: t('auditLog.actor'),
            render: (row) => (
              <div>
                <strong>{row.full_name || row.username || t('auditLog.system')}</strong>
                <div className="mono">{row.org_code || t('ui.noOrg')} / {row.role_level || '-'}</div>
              </div>
            ),
          },
          { key: 'action_type', label: t('auditLog.action'), render: (row) => <Badge label={row.action_type} tone={getActionTone(row.action_type)} /> },
          { key: 'entity_type', label: t('auditLog.entityType') },
          { key: 'entity_id', label: t('auditLog.entityId') },
          { key: 'ip_address', label: t('auditLog.ipAddress'), render: (row) => row.ip_address || '-' },
        ]}
        rows={logs.map((log) => ({ ...log, id: log.log_id }))}
        emptyState={<EmptyState title={t('auditLog.noEvents')} message={t('auditLog.noEventsMessage')} />}
      />
    </AppLayout>
  );
}

export default AuditLog;
