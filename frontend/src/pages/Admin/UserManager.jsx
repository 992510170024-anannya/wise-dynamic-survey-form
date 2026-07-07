import { useEffect, useState } from 'react';
import AppLayout from '../../components/layout/AppLayout.jsx';
import PageHeader from '../../components/layout/PageHeader.jsx';
import Badge from '../../components/shared/Badge.jsx';
import EmptyState from '../../components/shared/EmptyState.jsx';
import Table from '../../components/shared/Table.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';

function getRoleTone(roleLevel) {
  if (roleLevel === 'RB') return 'danger';
  if (roleLevel === 'NR') return 'success';
  if (roleLevel === 'WS') return 'warning';
  return 'default';
}

function formatDate(value, t) {
  return value ? new Date(value).toLocaleString() : t('ui.noActivityYet');
}

function UserManager() {
  const { api } = useAuth();
  const { t } = useLanguage();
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
        title={t('userManager.title')}
        subtitle={t('userManager.subtitle')}
      />

      <div className="card-grid">
        <div className="card metric-card">
          <span>{t('userManager.totalUsers')}</span>
          <strong>{summary.total_users || 0}</strong>
          <p>{t('ui.activeAccounts', { count: summary.active_users || 0 })}</p>
        </div>
        <div className="card metric-card">
          <span>{t('userManager.boardAccess')}</span>
          <strong>{summary.rb_users || 0}</strong>
          <p>{t('ui.boardAdmins')}</p>
        </div>
        <div className="card metric-card">
          <span>{t('userManager.zoneWorkshop')}</span>
          <strong>{(summary.zone_users || 0) + (summary.workshop_users || 0)}</strong>
          <p>{t('ui.zoneUsersCount', { zone: summary.zone_users || 0, workshop: summary.workshop_users || 0 })}</p>
        </div>
      </div>

      <div className="card-grid">
        <div className="card credential-card">
          <h3>{t('userManager.railwayBoardAdmin')}</h3>
          <p className="mono">rb_admin / Admin@123</p>
        </div>
        <div className="card credential-card">
          <h3>{t('userManager.zonalOfficer')}</h3>
          <p className="mono">zone_nr / Admin@123</p>
        </div>
        <div className="card credential-card">
          <h3>{t('userManager.workshopUser')}</h3>
          <p className="mono">workshop_judw / Admin@123</p>
        </div>
      </div>

      <Table
        columns={[
          {
            key: 'identity',
            label: t('userManager.user'),
            render: (row) => (
              <div>
                <strong>{row.full_name}</strong>
                <div className="mono">{row.username}</div>
              </div>
            ),
          },
          { key: 'email', label: t('userManager.email') },
          { key: 'role', label: t('userManager.role'), render: (row) => <Badge label={row.role_name} tone={getRoleTone(row.role_level)} /> },
          { key: 'org', label: t('userManager.organization'), render: (row) => `${row.org_code} / ${row.org_desc}` },
          { key: 'is_active', label: t('userManager.status'), render: (row) => <Badge label={row.is_active ? t('userManager.active') : t('userManager.inactive')} tone={row.is_active ? 'success' : 'danger'} /> },
          { key: 'last_activity_at', label: t('userManager.lastActivity'), render: (row) => formatDate(row.last_activity_at, t) },
          { key: 'write_count', label: t('userManager.writeActions'), render: (row) => row.write_count || 0 },
        ]}
        rows={users.map((user) => ({ ...user, id: user.user_id }))}
        emptyState={<EmptyState title={t('userManager.noUsers')} message={t('userManager.noUsersMessage')} />}
      />
    </AppLayout>
  );
}

export default UserManager;
