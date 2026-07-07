import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout.jsx';
import PageHeader from '../components/layout/PageHeader.jsx';
import Badge from '../components/shared/Badge.jsx';
import Button from '../components/shared/Button.jsx';
import StatCard from '../components/shared/StatCard.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useRole } from '../hooks/useRole.js';

function getPercent(value, total) {
  if (!total) {
    return 0;
  }

  return Math.round((value / total) * 100);
}

function getDonutGradient(submittedPercent, approvedPercent) {
  if (submittedPercent + approvedPercent === 0) {
    return 'conic-gradient(#e5e7eb 0 100%)';
  }

  return `conic-gradient(#f0a91f 0 ${submittedPercent}%, #287a3f ${submittedPercent}% ${submittedPercent + approvedPercent}%, #e5e7eb ${submittedPercent + approvedPercent}% 100%)`;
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

  const workshopRows = orgs.filter((org) => org.org_type === 'WORKSHOP');
  const publishedTemplates = templates.filter((template) => template.status === 'PUBLISHED').length;
  const draftTemplates = templates.filter((template) => template.status === 'DRAFT').length;
  const totalSubmissions = summary?.submissions ?? submissions.length;
  const assignedCount = isWS ? assignedForms.length : summary?.templates ?? templates.length;
  const workshopCount = summary?.workshops ?? workshopRows.length;

  const statusCounts = useMemo(() => submissions.reduce((counts, submission) => {
    const status = String(submission.status || 'OTHER').toUpperCase();
    counts[status] = (counts[status] || 0) + 1;
    return counts;
  }, {}), [submissions]);

  const submittedCount = statusCounts.SUBMITTED || 0;
  const approvedCount = (statusCounts.APPROVED || 0) + (statusCounts.REVIEWED || 0);
  const healthTotal = submittedCount + approvedCount;
  const submittedPercent = getPercent(submittedCount, healthTotal);
  const approvedPercent = getPercent(approvedCount, healthTotal);

  const filingWorkshops = new Set(byOrg.map((item) => item.org_code).filter(Boolean)).size;
  const latestSubmission = submissions[0];
  const latestTemplate = templates[0];

  const actionCards = isWS
    ? [
        { title: 'Open Assigned Forms', text: 'File pending workshop returns for the current period.', to: '/forms', label: 'Open Forms', image: '/quick-actions/templates.svg' },
        { title: 'Submission History', text: 'Review drafts and submitted returns from your workshop.', to: '/submissions', label: 'View History', image: '/quick-actions/reports.svg' },
        { title: 'Reports', text: 'Check submitted data and generated reports.', to: '/reports', label: 'Open Reports', image: '/quick-actions/reports.svg' },
      ]
    : [
        { title: 'Create Template', text: 'Issue a new reporting format to workshops.', to: '/templates/new', label: 'Create', image: '/quick-actions/create-template.svg' },
        { title: 'Templates', text: 'Manage draft and published reporting forms.', to: '/templates', label: 'Manage', image: '/quick-actions/templates.svg' },
        { title: 'Reports', text: 'Generate scoped reports and analytics.', to: '/reports', label: 'Open Reports', image: '/quick-actions/reports.svg' },
        { title: 'Audit Log', text: 'Track realtime system usage and write activity.', to: '/audit', label: 'Review', image: '/quick-actions/audit-log.svg' },
      ];

  return (
    <AppLayout>
      <PageHeader
        title={isRB ? 'Railway Board Dashboard' : isNR ? 'Zonal Dashboard' : 'Workshop Dashboard'}
        subtitle={
          isRB
            ? `Monitor reporting readiness, templates, submissions, and workshop coverage across ${user?.orgCode}.`
            : isNR
              ? `Track reporting progress and workshop readiness for ${user?.orgCode}.`
              : `Manage assigned forms, drafts, and filing progress for ${user?.orgCode}.`
        }
        actions={(
          <>
            {!isWS ? <Link to="/templates/new"><Button>Create Template</Button></Link> : null}
            {isWS ? <Link to="/forms"><Button>Open Assigned Forms</Button></Link> : null}
          </>
        )}
      />


      <div className="dashboard-standard-grid">
        <StatCard
          label={isWS ? 'Assigned Forms' : 'Templates'}
          value={isWS ? assignedForms.length : summary?.templates ?? templates.length}
          description={isWS ? 'Forms available for this workshop.' : 'Forms available in your command scope.'}
          tone="templates"
          icon="templates"
        />
        <StatCard
          label="Submissions"
          value={totalSubmissions}
          description={isWS ? 'Workshop responses visible to you.' : 'Returns filed across the visible scope.'}
          tone="submissions"
          icon="submissions"
        />
        <StatCard
          label={isWS ? 'Drafts' : 'Workshops'}
          value={isWS ? statusCounts.DRAFT || 0 : workshopCount}
          description={isWS ? 'Responses saved but not submitted.' : 'Workshop units under reporting visibility.'}
          tone="workshops"
          icon="workshops"
        />
        <StatCard
          label={isWS ? 'Submitted' : 'Active Filing Units'}
          value={isWS ? statusCounts.SUBMITTED || 0 : filingWorkshops}
          description={isWS ? 'Returns submitted for review.' : 'Workshops with recent submission activity.'}
          tone="active"
          icon="active"
        />
      </div>

      <div className="dashboard-standard-layout">
        <section className="card dashboard-health-card">
          <div className="card-heading">
            <div>
              <h3>Reporting Health</h3>
              <p>Submitted and approved returns from current visible submissions.</p>
            </div>
            <Link to="/reports" className="inline-link dashboard-report-link">Open Reports</Link>
          </div>
          <div className="dashboard-health-donut-layout">
            <div className="dashboard-health-donut" style={{ background: getDonutGradient(submittedPercent, approvedPercent) }}>
              <div>
                <strong>{healthTotal}</strong>
                <span>tracked</span>
              </div>
            </div>
            <div className="dashboard-health-legend">
              <div>
                <i className="submitted" />
                <span>Submitted</span>
                <strong>{submittedCount}</strong>
                <Badge label={`${submittedPercent}%`} tone="warning" />
              </div>
              <div>
                <i className="approved" />
                <span>Approved</span>
                <strong>{approvedCount}</strong>
                <Badge label={`${approvedPercent}%`} tone="success" />
              </div>
            </div>
          </div>
        </section>

        <section className="card dashboard-snapshot-card">
          <div className="card-heading">
            <div>
              <h3>Scope Snapshot</h3>
              <p>Latest records available in your reporting scope.</p>
            </div>
          </div>
          <div className="dashboard-snapshot-list">
            <div>
              <span>Latest Template</span>
              <strong>{latestTemplate?.template_name || 'No template yet'}</strong>
              <p>{latestTemplate?.status || 'Status unavailable'}</p>
            </div>
            <div>
              <span>Latest Submission</span>
              <strong>{latestSubmission?.template_name || 'No submission yet'}</strong>
              <p>{latestSubmission?.org_code || user?.orgCode || 'Workshop unavailable'}</p>
            </div>
            <div>
              <span>Current Role</span>
              <strong>{user?.roleName || user?.roleLevel}</strong>
              <p>{user?.orgDesc || user?.orgCode}</p>
            </div>
          </div>
        </section>
      </div>

      <section className="card dashboard-actions-card">
        <div className="card-heading">
          <div>
            <h3>Quick Actions</h3>
            <p>Common operational tasks for your current role.</p>
          </div>
        </div>
                  <div className="quick-actions-grid">
            {actionCards.map((action) => (
              <Link key={action.title} to={action.to} className="quick-action-card">
                <span className="quick-action-icon" aria-hidden="true">
                  <img src={action.image} alt="" />
                </span>
                <span className="quick-action-arrow" aria-hidden="true">
                  &gt;
                </span>
                <strong className="quick-action-title">{action.title}</strong>
                <span className="quick-action-desc">{action.text}</span>
                <span className="quick-action-button">{action.label}</span>
              </Link>
            ))}
          </div>
      </section>

      {isWS && assignedForms.length > 0 ? (
        <section className="card dashboard-actions-card">
          <div className="card-heading">
            <div>
              <h3>Assigned Forms</h3>
              <p>Forms ready for this workshop to complete.</p>
            </div>
          </div>
          <div className="dashboard-action-grid">
            {assignedForms.slice(0, 6).map((form) => (
              <Link key={form.template_id} to={`/forms/${form.template_id}/fill`} className="dashboard-action-card">
                <strong>{form.template_name}</strong>
                <span>{form.description || 'Workshop return assigned for filing.'}</span>
                <em>View Form</em>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </AppLayout>
  );
}

export default Dashboard;
