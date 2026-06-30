import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import AppLayout from '../components/layout/AppLayout.jsx';
import PageHeader from '../components/layout/PageHeader.jsx';
import Badge from '../components/shared/Badge.jsx';
import Button from '../components/shared/Button.jsx';
import EmptyState from '../components/shared/EmptyState.jsx';
import Table from '../components/shared/Table.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useLanguage } from '../contexts/LanguageContext.jsx';
import { useRole } from '../hooks/useRole.js';

const STATUS_COLORS = ['#C8102E', '#1B6B3A', '#F5A623'];

/**
 * Returns a badge tone for a workflow status.
 * @param {string} status Workflow status.
 * @returns {'success' | 'warning' | 'danger' | 'default'}
 */
function getStatusTone(status) {
  if (status === 'PUBLISHED' || status === 'REVIEWED' || status === 'ACTIVE') {
    return 'success';
  }

  if (status === 'DRAFT') {
    return 'warning';
  }

  if (status === 'CLOSED') {
    return 'danger';
  }

  return 'default';
}

/**
 * Renders the landing dashboard with role-specific operational sections.
 * @returns {JSX.Element}
 */
function Dashboard() {
  const { api, user } = useAuth();
  const { t } = useLanguage();
  const { isRB, isNR, isWS } = useRole();
  const [summary, setSummary] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [orgs, setOrgs] = useState([]);
  const [assignedForms, setAssignedForms] = useState([]);
  const [byOrg, setByOrg] = useState([]);

  useEffect(() => {
    api.get('/api/dashboard/summary').then((response) => setSummary(response.data.data));
    api.get('/api/templates').then((response) => setTemplates(response.data.templates));
    api.get('/api/submissions').then((response) => setSubmissions(response.data.submissions));
    api.get('/api/orgs').then((response) => setOrgs(response.data.orgs));
    api.get('/api/dashboard/submissions-by-org').then((response) => setByOrg(response.data.data));

    if (isWS) {
      api.get('/api/submissions/assigned').then((response) => setAssignedForms(response.data.templates));
    }
  }, [api, isWS]);

  const publishedTemplates = templates.filter((template) => template.status === 'PUBLISHED').length;
  const reviewedSubmissions = submissions.filter((submission) => submission.status === 'REVIEWED').length;
  const workshopRows = orgs.filter((org) => org.org_type === 'WORKSHOP');
  const ownDrafts = submissions.filter((submission) => submission.status === 'DRAFT').length;

  const statusCounts = useMemo(() => summary?.statusCounts || [], [summary]);

  return (
    <AppLayout>
      <PageHeader
        title={isRB ? t('dashboard.titleRB') : isNR ? t('dashboard.titleNR') : t('dashboard.titleWS')}
        subtitle={
          isRB
            ? t('dashboard.subtitleRB', { org: user?.orgCode })
            : isNR
              ? t('dashboard.subtitleNR', { org: user?.orgCode })
              : t('dashboard.subtitleWS', { org: user?.orgCode })
        }
        actions={(
          <>
            {!isWS ? <Link to="/templates/new"><Button>Create Template</Button></Link> : null}
            {isWS ? <Link to="/forms"><Button>Open Assigned Forms</Button></Link> : null}
          </>
        )}
      />

      <section className="hero-card card">
        <div>
          <p className="eyebrow">{t('dashboard.heroCaption')}</p>
          <h2>{isRB ? t('dashboard.heroHeadingRB') : isNR ? t('dashboard.heroHeadingNR') : t('dashboard.heroHeadingWS')}</h2>
          <p>
            {isRB
              ? t('dashboard.heroCopyRB')
              : isNR
                ? t('dashboard.heroCopyNR')
                : t('dashboard.heroCopyWS')}
          </p>
        </div>
        <div className="hero-badges">
          <Badge label={t('dashboard.badgePublished', { count: publishedTemplates })} tone="success" />
          <Badge label={t('dashboard.badgeReviewed', { count: reviewedSubmissions })} tone="default" />
          <Badge label={t('dashboard.badgeWorkshops', { count: summary?.workshops ?? workshopRows.length })} tone="warning" />
        </div>
      </section>

      <div className="card-grid">
        <div className="card metric-card rail-metric">
          <span>{isWS ? t('dashboard.metricAssignedForms') : t('dashboard.metricTemplates')}</span>
          <strong>{isWS ? assignedForms.length : summary?.templates ?? 0}</strong>
          <p>{isWS ? t('dashboard.metricAssignedHelp') : t('dashboard.metricTemplatesHelp')}</p>
        </div>
        <div className="card metric-card rail-metric">
          <span>{isWS ? t('dashboard.metricResponsesFiled') : t('dashboard.metricSubmissionsTotal')}</span>
          <strong>{summary?.submissions ?? 0}</strong>
          <p>{isWS ? t('dashboard.metricResponsesHelp') : t('dashboard.metricSubmissionsHelp')}</p>
        </div>
        <div className="card metric-card rail-metric">
          <span>{isWS ? t('dashboard.metricDraftResponses') : t('dashboard.metricWorkshops')}</span>
          <strong>{isWS ? ownDrafts : summary?.workshops ?? 0}</strong>
          <p>{isWS ? t('dashboard.metricDraftHelp') : t('dashboard.metricWorkshopsHelp')}</p>
        </div>
      </div>

      {(isRB || isNR) ? (
        <div className="dashboard-grid">
          <div className="report-card">
            <div className="card-heading">
              <div>
                <h3>{t('dashboard.reportCardTitle')}</h3>
                <p>{t('dashboard.reportCardMessage')}</p>
              </div>
              <Link to="/reports" className="inline-link">{t('dashboard.reportCardLink')}</Link>
            </div>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={byOrg}>
                <XAxis dataKey="org_code" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="submissions" fill="#C8102E" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="report-card">
            <div className="card-heading">
              <div>
                <h3>Submission Status Mix</h3>
                <p>Draft, submitted, and reviewed distribution.</p>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={statusCounts} dataKey="count" nameKey="status" outerRadius={88} innerRadius={48}>
                  {statusCounts.map((entry, index) => <Cell key={entry.status} fill={STATUS_COLORS[index % STATUS_COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : null}

      {isWS ? (
        <div className="dashboard-grid">
          <div className="card">
            <div className="card-heading">
              <div>
                <h3>{t('dashboard.workshopBriefTitle')}</h3>
                <p>{t('dashboard.workshopBriefMessage')}</p>
              </div>
              <Badge label={user?.orgCode || t('dashboard.workshopLabel')} tone="success" />
            </div>
            <div className="detail-list">
              <div className="detail-item"><span>{t('dashboard.workshopLabel')}</span><strong>{user?.orgCode}</strong></div>
              <div className="detail-item"><span>{t('dashboard.roleLabel')}</span><strong>{user?.roleLevel}</strong></div>
              <div className="detail-item"><span>{t('dashboard.assignedPeriodLabel')}</span><strong>{assignedForms.length}</strong></div>
              <div className="detail-item"><span>{t('dashboard.totalResponsesLabel')}</span><strong>{submissions.length}</strong></div>
            </div>
          </div>
          <Table
            columns={[
              { key: 'template_name', label: 'Assigned Form' },
              { key: 'description', label: 'Description' },
              { key: 'go', label: 'Open', render: (row) => <Link to={`/forms/${row.template_id}/fill`} className="inline-link">View Form</Link> },
            ]}
            rows={assignedForms.map((item) => ({ ...item, id: item.template_id }))}
            emptyState={<EmptyState title="No assigned forms" message="This workshop currently has no pending assigned form for the selected period." />}
          />
        </div>
      ) : (
        <div className="dashboard-grid">
          <Table
            columns={[
              { key: 'template_name', label: t('dashboard.templateName') },
              { key: 'description', label: t('dashboard.description') },
              { key: 'status', label: t('dashboard.statusMixTitle'), render: (row) => <Badge label={row.status} tone={getStatusTone(row.status)} /> },
              { key: 'go', label: t('dashboard.open'), render: (row) => <Link to={`/templates/${row.template_id}`} className="inline-link">{t('dashboard.open')}</Link> },
            ]}
            rows={templates.slice(0, 6).map((item) => ({ ...item, id: item.template_id }))}
            emptyState={<EmptyState title={t('dashboard.noTemplates')} message={t('dashboard.createTemplatePrompt')} />}
          />
          <Table
            columns={[
              { key: 'template_name', label: t('dashboard.templateName') },
              { key: 'org_code', label: t('dashboard.workshop') },
              { key: 'status', label: t('dashboard.statusMixTitle'), render: (row) => <Badge label={row.status} tone={getStatusTone(row.status)} /> },
              { key: 'go', label: t('dashboard.open'), render: (row) => <Link to={`/submissions/${row.submission_id}`} className="inline-link">{t('dashboard.open')}</Link> },
            ]}
            rows={submissions.slice(0, 6).map((item) => ({ ...item, id: item.submission_id }))}
            emptyState={<EmptyState title={t('dashboard.noSubmissions')} message={t('dashboard.submissionsHelp')} />}
          />
        </div>
      )}

      {(isRB || isNR) ? (
        <div className="card">
          <div className="card-heading">
            <div>
              <h3>{isRB ? t('dashboard.organizationCoverage') : t('dashboard.workshopDirectory')}</h3>
              <p>{isRB ? t('dashboard.coverageMessage') : t('dashboard.directoryMessage')}</p>
            </div>
            <Link to="/admin/orgs" className="inline-link">{isRB ? t('dashboard.openOrganizationDesk') : t('dashboard.openWorkshopPage')}</Link>
          </div>
          <div className="workshop-directory">
            {workshopRows.slice(0, 8).map((workshop) => (
              <div key={workshop.org_id} className="directory-card">
                <div className="directory-topline">
                  <strong>{workshop.org_code}</strong>
                  <Badge label={workshop.state || workshop.org_type} tone="default" />
                </div>
                <p>{workshop.org_desc || t('dashboard.workshopTarget')}</p>
                <div className="directory-meta">
                  <span>{workshop.district || t('dashboard.districtPending')}</span>
                  <span>{workshop.address || workshop.cum_code || t('dashboard.addressPending')}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </AppLayout>
  );
}

export default Dashboard;
