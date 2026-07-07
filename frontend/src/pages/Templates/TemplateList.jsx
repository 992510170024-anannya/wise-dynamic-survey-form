import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../../components/layout/AppLayout.jsx';
import PageHeader from '../../components/layout/PageHeader.jsx';
import Badge from '../../components/shared/Badge.jsx';
import Button from '../../components/shared/Button.jsx';
import EmptyState from '../../components/shared/EmptyState.jsx';
import Table from '../../components/shared/Table.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { useRole } from '../../hooks/useRole.js';

/**
 * Returns a badge tone for template statuses.
 * @param {string} status Template status.
 * @returns {'success' | 'warning' | 'danger' | 'default'}
 */
function getTemplateTone(status) {
  if (status === 'PUBLISHED') {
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
 * Lists templates within the user's scope.
 * @returns {JSX.Element}
 */
function TemplateList() {
  const { api } = useAuth();
  const { t } = useLanguage();
  const { isNR, isWS } = useRole();
  const [templates, setTemplates] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.get('/api/templates').then((response) => setTemplates(response.data.templates));
  }, [api]);

  const rows = useMemo(() => {
    const query = search.trim().toLowerCase();

    return templates
      .filter((template) => !query || [template.template_name, template.description, template.status]
        .some((value) => String(value || '').toLowerCase().includes(query)))
      .map((item) => ({ ...item, id: item.template_id }));
  }, [search, templates]);

  return (
    <AppLayout>
      <PageHeader
        title={isNR ? t('templatesPage.zonalTitle') : t('templatesPage.title')}
        subtitle={isNR ? t('templatesPage.zonalSubtitle') : t('templatesPage.subtitle')}
        actions={!isWS ? <Link to="/templates/new"><Button>{t('templatesPage.createTemplate')}</Button></Link> : null}
      />
      <div className="filter-toolbar card">
        <div className="filter-group grow">
          <label htmlFor="template-search">{t('templatesPage.searchLabel')}</label>
          <input
            id="template-search"
            placeholder={t('templatesPage.searchPlaceholder')}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </div>
      <Table
        columns={[
          { key: 'template_name', label: t('templatesPage.templateName') },
          { key: 'description', label: t('templatesPage.description') },
          { key: 'version', label: t('templatesPage.version'), render: (row) => `v${row.version}` },
          { key: 'status', label: t('templatesPage.status'), render: (row) => <Badge label={row.status} tone={getTemplateTone(row.status)} /> },
          { key: 'go', label: t('templatesPage.open'), render: (row) => <Link to={`/templates/${row.template_id}`} className="inline-link">{t('templatesPage.view')}</Link> },
        ]}
        rows={rows}
        emptyState={<EmptyState title={t('templatesPage.emptyTitle')} message={t('templatesPage.emptyMessage')} />}
      />
    </AppLayout>
  );
}

export default TemplateList;
