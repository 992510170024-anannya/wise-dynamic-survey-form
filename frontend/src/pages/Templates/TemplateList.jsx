import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../../components/layout/AppLayout.jsx';
import PageHeader from '../../components/layout/PageHeader.jsx';
import Badge from '../../components/shared/Badge.jsx';
import Button from '../../components/shared/Button.jsx';
import EmptyState from '../../components/shared/EmptyState.jsx';
import Table from '../../components/shared/Table.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useRole } from '../../hooks/useRole.js';
import TemplateBuilderModal from './TemplateBuilderModal.jsx';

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
  const { isNR, isWS } = useRole();
  const [templates, setTemplates] = useState([]);
  const [search, setSearch] = useState('');
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);

  useEffect(() => {
    api.get('/api/templates').then((response) => setTemplates(response.data.templates));
  }, [api]);

  const handleTemplateCreated = () => {
    api.get('/api/templates').then((response) => setTemplates(response.data.templates));
  };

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
        title={isNR ? 'Zonal Templates' : 'Templates'}
        subtitle={isNR ? 'Design, revise, and manage forms issued from the zone to subordinate workshops.' : 'Draft, publish, and track field-ready reporting forms across the railway network.'}
        actions={!isWS ? <Button onClick={() => setIsBuilderOpen((isOpen) => !isOpen)}>{isBuilderOpen ? 'Close Builder' : 'Create Template'}</Button> : null}
      />
      <TemplateBuilderModal
        isOpen={isBuilderOpen}
        onClose={() => setIsBuilderOpen(false)}
        onSaved={handleTemplateCreated}
      />
      <div className="filter-toolbar card">
        <div className="filter-group grow">
          <label htmlFor="template-search">Search templates</label>
          <input
            id="template-search"
            placeholder="Template name, description, or status"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </div>
      <Table
        columns={[
          { key: 'template_name', label: 'Template Name' },
          { key: 'description', label: 'Description' },
          { key: 'version', label: 'Version', render: (row) => `v${row.version}` },
          { key: 'status', label: 'Status', render: (row) => <Badge label={row.status} tone={getTemplateTone(row.status)} /> },
          { key: 'go', label: 'Open', render: (row) => <Link to={`/templates/${row.template_id}`} className="inline-link">View</Link> },
        ]}
        rows={rows}
        emptyState={<EmptyState title="No templates found" message="Start with a draft template to launch a fresh reporting cycle." />}
      />
    </AppLayout>
  );
}

export default TemplateList;
