import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout.jsx';
import PageHeader from '../components/layout/PageHeader.jsx';
import Badge from '../components/shared/Badge.jsx';
import Button from '../components/shared/Button.jsx';
import StatCard from '../components/shared/StatCard.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useLanguage } from '../contexts/LanguageContext.jsx';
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
        { title: t('dashboard.openAssignedFormsTitle'), text: t('dashboard.openAssignedFormsText'), to: '/forms', label: t('dashboard.openForms'), image: '/quick-actions/templates.svg' },
        { title: t('dashboard.submissionHistoryTitle'), text: t('dashboard.submissionHistoryText'), to: '/submissions', label: t('dashboard.viewHistory'), image: '/quick-actions/reports.svg' },
        { title: t('dashboard.reportsActionTitle'), text: t('dashboard.reportsActionText'), to: '/reports', label: t('dashboard.openReports'), image: '/quick-actions/reports.svg' },
      ]
    : [
        { title: t('templatesPage.createTemplate'), text: t('dashboard.createTemplateText'), to: '/templates/new', label: t('dashboard.create'), image: '/quick-actions/create-template.svg' },
        { title: t('templatesPage.title'), text: t('dashboard.templatesActionText'), to: '/templates', label: t('dashboard.manage'), image: '/quick-actions/templates.svg' },
        { title: t('dashboard.reportsActionTitle'), text: t('dashboard.reportsAdminText'), to: '/reports', label: t('dashboard.openReports'), image: '/quick-actions/reports.svg' },
        { title: t('sidebar.auditLog'), text: t('dashboard.auditLogText'), to: '/audit', label: t('dashboard.review'), image: '/quick-actions/audit-log.svg' },
      ];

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
            {!isWS ? <Link to="/templates/new"><Button>{t('dashboard.createTemplateAction')}</Button></Link> : null}
            {isWS ? <Link to="/forms"><Button>{t('dashboard.openAssignedFormsAction')}</Button></Link> : null}
          </>
        )}
      />


      <div className="dashboard-standard-grid">
        <StatCard
          label={isWS ? t('dashboard.metricAssignedForms') : t('dashboard.metricTemplates')}
          value={isWS ? assignedForms.length : summary?.templates ?? templates.length}
          description={isWS ? t('dashboard.metricAssignedHelp') : t('dashboard.metricTemplatesHelp')}
          tone="templates"
          icon="templates"
        />
        <StatCard
          label={t('dashboard.metricSubmissionsTotal')}
          value={totalSubmissions}
          description={isWS ? t('dashboard.metricResponsesHelp') : t('dashboard.metricSubmissionsHelp')}
          tone="submissions"
          icon="submissions"
        />
        <StatCard
          label={isWS ? t('dashboard.metricDraftResponses') : t('dashboard.metricWorkshops')}
          value={isWS ? statusCounts.DRAFT || 0 : workshopCount}
          description={isWS ? t('dashboard.metricDraftHelp') : t('dashboard.metricWorkshopsHelp')}
          tone="workshops"
          icon="workshops"
        />
        <StatCard
          label={isWS ? t('dashboard.submitted') : t('dashboard.activeFilingUnits')}
          value={isWS ? statusCounts.SUBMITTED || 0 : filingWorkshops}
          description={isWS ? t('dashboard.submittedHelp') : t('dashboard.activeFilingUnitsHelp')}
          tone="active"
          icon="active"
        />
      </div>

      <div className="dashboard-standard-layout">
        <section className="card dashboard-health-card">
          <div className="card-heading">
            <div>
              <h3>{t('dashboard.reportingHealthTitle')}</h3>
              <p>{t('dashboard.reportingHealthMessage')}</p>
            </div>
            <Link to="/reports" className="inline-link dashboard-report-link">{t('dashboard.openReports')}</Link>
          </div>
          <div className="dashboard-health-donut-layout">
            <div className="dashboard-health-donut" style={{ background: getDonutGradient(submittedPercent, approvedPercent) }}>
              <div>
                <strong>{healthTotal}</strong>
                <span>{t('dashboard.tracked')}</span>
              </div>
            </div>
            <div className="dashboard-health-legend">
              <div>
                <i className="submitted" />
                <span>{t('dashboard.submitted')}</span>
                <strong>{submittedCount}</strong>
                <Badge label={`${submittedPercent}%`} tone="warning" />
              </div>
              <div>
                <i className="approved" />
                <span>{t('dashboard.approved')}</span>
                <strong>{approvedCount}</strong>
                <Badge label={`${approvedPercent}%`} tone="success" />
              </div>
            </div>
          </div>
        </section>

        <section className="card dashboard-snapshot-card">
          <div className="card-heading">
            <div>
              <h3>{t('dashboard.scopeSnapshotTitle')}</h3>
              <p>{t('dashboard.scopeSnapshotMessage')}</p>
            </div>
          </div>
          <div className="dashboard-snapshot-list">
            <div>
              <span>{t('dashboard.latestTemplate')}</span>
              <strong>{latestTemplate?.template_name || t('dashboard.noTemplateYet')}</strong>
              <p>{latestTemplate?.status || t('dashboard.statusUnavailable')}</p>
            </div>
            <div>
              <span>{t('dashboard.latestSubmission')}</span>
              <strong>{latestSubmission?.template_name || t('dashboard.noSubmissionYet')}</strong>
              <p>{latestSubmission?.org_code || user?.orgCode || t('dashboard.workshopUnavailable')}</p>
            </div>
            <div>
              <span>{t('dashboard.currentRole')}</span>
              <strong>{user?.roleName || user?.roleLevel}</strong>
              <p>{user?.orgDesc || user?.orgCode}</p>
            </div>
          </div>
        </section>
      </div>

      <section className="card dashboard-actions-card">
        <div className="card-heading">
          <div>
            <h3>{t('dashboard.quickActionsTitle')}</h3>
            <p>{t('dashboard.quickActionsMessage')}</p>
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
              <h3>{t('dashboard.assignedFormsTitle')}</h3>
              <p>{t('dashboard.assignedFormsMessage')}</p>
            </div>
          </div>
          <div className="dashboard-action-grid">
            {assignedForms.slice(0, 6).map((form) => (
              <Link key={form.template_id} to={`/forms/${form.template_id}/fill`} className="dashboard-action-card">
                <strong>{form.template_name}</strong>
                <span>{form.description || t('dashboard.workshopReturnAssigned')}</span>
                <em>{t('dashboard.viewForm')}</em>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </AppLayout>
  );
}

export default Dashboard;
