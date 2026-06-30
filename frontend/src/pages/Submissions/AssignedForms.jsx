import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../../components/layout/AppLayout.jsx';
import PageHeader from '../../components/layout/PageHeader.jsx';
import Button from '../../components/shared/Button.jsx';
import EmptyState from '../../components/shared/EmptyState.jsx';
import Table from '../../components/shared/Table.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';

/**
 * Lists assigned workshop forms for the current reporting period.
 * @returns {JSX.Element}
 */
function AssignedForms() {
  const { api, user } = useAuth();
  const { t } = useLanguage();
  const [periodMonth, setPeriodMonth] = useState(new Date().getMonth() + 1);
  const [periodYear, setPeriodYear] = useState(new Date().getFullYear());
  const [templates, setTemplates] = useState([]);

  useEffect(() => {
    api.get('/api/submissions/assigned', { params: { periodMonth, periodYear } }).then((response) => setTemplates(response.data.templates));
  }, [api, periodMonth, periodYear]);

  return (
    <AppLayout>
      <PageHeader
        title={t('assignedForms.title')}
        subtitle={t('assignedForms.subtitle', { org: user?.orgCode })}
        actions={(
          <div className="period-filter">
            <label>
              {t('assignedForms.periodMonth')}
              <input type="number" min="1" max="12" value={periodMonth} onChange={(event) => setPeriodMonth(Number(event.target.value))} />
            </label>
            <label>
              {t('assignedForms.periodYear')}
              <input type="number" min="2024" value={periodYear} onChange={(event) => setPeriodYear(Number(event.target.value))} />
            </label>
          </div>
        )}
      />
      <div className="card-grid">
        <div className="card metric-card rail-metric">
          <span>Workshop</span>
          <strong>{user?.orgCode}</strong>
          <p>Current logged-in workshop scope.</p>
        </div>
        <div className="card metric-card rail-metric">
          <span>Assigned</span>
          <strong>{templates.length}</strong>
          <p>Forms pending for the selected month and year.</p>
        </div>
      </div>
      <Table
        columns={[
          { key: 'template_name', label: 'Form Name' },
          { key: 'description', label: 'Details' },
          { key: 'go', label: 'Open', render: (row) => <Link to={`/forms/${row.template_id}/fill`}><Button>View Form</Button></Link> },
        ]}
        rows={templates.map((item) => ({ ...item, id: item.template_id }))}
        emptyState={<EmptyState title={t('assignedForms.noPending')} message={t('assignedForms.noPending')} />}
      />
    </AppLayout>
  );
}

export default AssignedForms;
