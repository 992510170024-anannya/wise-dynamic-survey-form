import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import AppLayout from '../components/layout/AppLayout.jsx';
import PageHeader from '../components/layout/PageHeader.jsx';
import Badge from '../components/shared/Badge.jsx';
import Button from '../components/shared/Button.jsx';
import EmptyState from '../components/shared/EmptyState.jsx';
import Table from '../components/shared/Table.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useRole } from '../hooks/useRole.js';
import TemplateBuilderModal from './Templates/TemplateBuilderModal.jsx';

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
  const { isRB, isNR, isWS } = useRole();
  const [summary, setSummary] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [orgs, setOrgs] = useState([]);
  const [assignedForms, setAssignedForms] = useState([]);
  const [byOrg, setByOrg] = useState([]);
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);

  const refreshDashboardTemplates = useCallback(() => {
    api.get('/api/templates').then((response) => setTemplates(response.data.templates));
    api.get('/api/submissions').then((response) => setSubmissions(response.data.submissions));
    api.get('/api/dashboard/summary').then((response) => setSummary(response.data.data));
  }, [api]);

  useEffect(() => {
    refreshDashboardTemplates();
    api.get('/api/orgs').then((response) => setOrgs(response.data.orgs));
    api.get('/api/dashboard/submissions-by-org').then((response) => setByOrg(response.data.data));

    if (isWS) {
      api.get('/api/submissions/assigned').then((response) => setAssignedForms(response.data.templates));
    }
  }, [api, isWS, refreshDashboardTemplates]);

  const publishedTemplates = templates.filter((template) => template.status === 'PUBLISHED').length;
  const reviewedSubmissions = submissions.filter((submission) => submission.status === 'REVIEWED').length;
  const workshopRows = orgs.filter((org) => org.org_type === 'WORKSHOP');
  const ownDrafts = submissions.filter((submission) => submission.status === 'DRAFT').length;

  const statusCounts = useMemo(() => summary?.statusCounts || [], [summary]);

  return (
    <AppLayout>
      <PageHeader
        title={isRB ? 'Railway Board Dashboard' : isNR ? 'Zonal Dashboard' : 'Workshop Dashboard'}
        subtitle={
          isRB
            ? `Track templates, submissions, workshops, and oversight actions across the ${user?.orgCode} command scope.`
            : isNR
              ? `Monitor zone performance, workshop coverage, and reporting health for ${user?.orgCode}.`
              : `View assigned forms, submission progress, and workshop response history for ${user?.orgCode}.`
        }
        actions={(
          <>
            {!isWS ? <Button onClick={() => setIsBuilderOpen((isOpen) => !isOpen)}>{isBuilderOpen ? 'Close Builder' : 'Create Template'}</Button> : null}
            {isWS ? <Link to="/forms"><Button>Open Assigned Forms</Button></Link> : null}
          </>
        )}
      />
      <TemplateBuilderModal
        isOpen={isBuilderOpen}
        onClose={() => setIsBuilderOpen(false)}
        onSaved={refreshDashboardTemplates}
      />

      <section className="hero-card card">
        <div>
          <p className="eyebrow">Live operational overview</p>
          <h2>{isRB ? 'Board-level visibility across reporting lines' : isNR ? 'Zone-wide submission watch' : 'Workshop filing workspace'}</h2>
          <p>
            {isRB
              ? 'Create and publish forms, inspect network activity, and keep reporting cycles moving from the Railway Board downward.'
              : isNR
                ? 'Manage zone templates, watch workshop-wise submission flow, and surface lagging units early.'
                : 'Review assigned returns, open current forms quickly, and inspect your previously filed submissions in one place.'}
          </p>
        </div>
        <div className="hero-badges">
          <Badge label={`${publishedTemplates} published templates`} tone="success" />
          <Badge label={`${reviewedSubmissions} reviewed submissions`} tone="default" />
          <Badge label={`${summary?.workshops ?? workshopRows.length} workshops in scope`} tone="warning" />
        </div>
      </section>

      <div className="card-grid">
        <div className="card metric-card rail-metric">
          <span>{isWS ? 'Assigned Forms' : 'Templates'}</span>
          <strong>{isWS ? assignedForms.length : summary?.templates ?? 0}</strong>
          <p>{isWS ? 'Open returns available for filing.' : 'Draft and published reporting formats.'}</p>
        </div>
        <div className="card metric-card rail-metric">
          <span>{isWS ? 'Responses Filed' : 'Submissions Total'}</span>
          <strong>{summary?.submissions ?? 0}</strong>
          <p>{isWS ? 'Your workshop submission history.' : 'Returns visible in the current org scope.'}</p>
        </div>
        <div className="card metric-card rail-metric">
          <span>{isWS ? 'Draft Responses' : 'Workshops'}</span>
          <strong>{isWS ? ownDrafts : summary?.workshops ?? 0}</strong>
          <p>{isWS ? 'Responses saved but not fully closed.' : 'Workshops under operational visibility.'}</p>
        </div>
      </div>

      {(isRB || isNR) ? (
        <div className="dashboard-grid">
          <div className="report-card">
            <div className="card-heading">
              <div>
                <h3>Submission Per Workshop</h3>
                <p>Current scoped filings by workshop.</p>
              </div>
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
                <h3>Workshop Brief</h3>
                <p>Current unit details and quick access actions.</p>
              </div>
              <Badge label={user?.orgCode || 'Workshop'} tone="success" />
            </div>
            <div className="detail-list">
              <div className="detail-item"><span>Workshop</span><strong>{user?.orgCode}</strong></div>
              <div className="detail-item"><span>Role</span><strong>{user?.roleLevel}</strong></div>
              <div className="detail-item"><span>Assigned this period</span><strong>{assignedForms.length}</strong></div>
              <div className="detail-item"><span>Total responses</span><strong>{submissions.length}</strong></div>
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
              { key: 'template_name', label: 'Template Name' },
              { key: 'description', label: 'Description' },
              { key: 'status', label: 'Status', render: (row) => <Badge label={row.status} tone={getStatusTone(row.status)} /> },
              { key: 'go', label: 'Open', render: (row) => <Link to={`/templates/${row.template_id}`} className="inline-link">Open</Link> },
            ]}
            rows={templates.slice(0, 6).map((item) => ({ ...item, id: item.template_id }))}
            emptyState={<EmptyState title="No templates yet" message="Create the first form template to begin rollout." />}
          />
          <Table
            columns={[
              { key: 'template_name', label: 'Template' },
              { key: 'org_code', label: 'Workshop' },
              { key: 'status', label: 'Status', render: (row) => <Badge label={row.status} tone={getStatusTone(row.status)} /> },
              { key: 'go', label: 'Open', render: (row) => <Link to={`/submissions/${row.submission_id}`} className="inline-link">Inspect</Link> },
            ]}
            rows={submissions.slice(0, 6).map((item) => ({ ...item, id: item.submission_id }))}
            emptyState={<EmptyState title="No submissions yet" message="Workshop submissions will appear here once the reporting cycle starts." />}
          />
        </div>
      )}

      {(isRB || isNR) ? (
        <div className="card">
          <div className="card-heading">
            <div>
              <h3>{isRB ? 'Organization Coverage' : 'Workshop Directory'}</h3>
              <p>{isRB ? 'Visible organizations across the reporting structure.' : 'Units operating under the current zone scope.'}</p>
            </div>
            <Link to="/admin/orgs" className="inline-link">{isRB ? 'Open organization desk' : 'Open workshop page'}</Link>
          </div>
          <div className="workshop-directory">
            {workshopRows.slice(0, 8).map((workshop) => (
              <div key={workshop.org_id} className="directory-card">
                <div className="directory-topline">
                  <strong>{workshop.org_code}</strong>
                  <Badge label={workshop.state || workshop.org_type} tone="default" />
                </div>
                <p>{workshop.org_desc || 'Workshop unit'}</p>
                <div className="directory-meta">
                  <span>{workshop.district || 'District not set'}</span>
                  <span>{workshop.address || workshop.cum_code || 'Operational address pending'}</span>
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
