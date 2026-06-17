import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import AppLayout from '../../components/layout/AppLayout.jsx';
import PageHeader from '../../components/layout/PageHeader.jsx';
import Badge from '../../components/shared/Badge.jsx';
import Button from '../../components/shared/Button.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useRole } from '../../hooks/useRole.js';
import TemplateAssignModal from './TemplateAssignModal.jsx';
import TemplateBuilderModal from './TemplateBuilderModal.jsx';

/**
 * Returns a badge tone for template status.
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
 * Displays a template with its fields and targets.
 * @returns {JSX.Element}
 */
function TemplateDetail() {
  const { api } = useAuth();
  const { isWS } = useRole();
  const { id } = useParams();
  const [template, setTemplate] = useState(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isAssignOpen, setIsAssignOpen] = useState(false);

  const loadTemplate = () => {
    api.get(`/api/templates/${id}`).then((response) => setTemplate(response.data.template));
  };

  useEffect(() => {
    loadTemplate();
  }, [api, id]);

  return (
    <AppLayout>
      <PageHeader
        title={template?.template_name || 'Template Detail'}
        subtitle={template?.description || 'Review the full field structure, assigned workshops, and publishing state.'}
        actions={
          !isWS && template ? (
            <div style={{ display: 'flex', gap: '10px' }}>
              {template.status === 'PUBLISHED' && (
                <Button onClick={() => setIsAssignOpen(true)}>Assign</Button>
              )}
              <Button onClick={() => setIsEditorOpen((isOpen) => !isOpen)}>
                {isEditorOpen ? 'Close Editor' : 'Edit Template'}
              </Button>
            </div>
          ) : null
        }
      />
      {template ? (
        <>
          <TemplateBuilderModal
            isOpen={isEditorOpen}
            onClose={() => setIsEditorOpen(false)}
            onSaved={loadTemplate}
            template={template}
            mode="edit"
          />
          <TemplateAssignModal
            isOpen={isAssignOpen}
            onClose={() => setIsAssignOpen(false)}
            onSaved={() => { setIsAssignOpen(false); loadTemplate(); }}
            template={template}
          />
          <div className="card">
            <div className="card-heading">
              <div>
                <h3>Template Overview</h3>
                <p>Core metadata and release state for this reporting format.</p>
              </div>
              <div className="hero-badges">
                <Badge label={template.status} tone={getTemplateTone(template.status)} />
                <Badge label={`Version ${template.version}`} tone="default" />
              </div>
            </div>
            <div className="detail-list">
              <div className="detail-item"><span>Template name</span><strong>{template.template_name}</strong></div>
              <div className="detail-item"><span>Description</span><strong>{template.description || 'No description provided'}</strong></div>
              <div className="detail-item"><span>Fields</span><strong>{template.fields.length}</strong></div>
              <div className="detail-item"><span>Assigned workshops</span><strong>{(template.targets || []).length}</strong></div>
            </div>
          </div>
          <div className="detail-grid">
            <div className="card">
              <div className="card-heading">
                <div>
                  <h3>Form Definition</h3>
                  <p>Field label, type, help text, defaults, and validations.</p>
                </div>
              </div>
              <div className="field-definition-list">
                {template.fields.map((field) => (
                  <div key={field.field_id} className="field-card rail-field-card">
                    <div className="field-card-topline">
                      <strong>{field.field_label}</strong>
                      <Badge label={field.field_type} tone="default" />
                    </div>
                    <p className="mono">{field.field_key}</p>
                    <p>{field.help_text || 'No help text added.'}</p>
                    <div className="field-card-meta">
                      <span>Default: {field.default_value || 'None'}</span>
                      <span>{field.is_required ? 'Required' : 'Optional'}</span>
                    </div>
                    {field.validation_rules ? <p className="field-card-rules">Rules: {JSON.stringify(field.validation_rules)}</p> : null}
                    {(field.options || []).length > 0 ? (
                      <div className="option-badges">
                        {field.options.map((option) => <Badge key={option.option_id || option.option_value} label={option.option_label} tone="warning" />)}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
            <div className="card">
              <div className="card-heading">
                <div>
                  <h3>Assigned Workshops</h3>
                  <p>Units currently targeted for this form.</p>
                </div>
              </div>
              <div className="workshop-directory compact">
                {(template.targets || []).map((target) => (
                  <div key={target.target_id} className="directory-card">
                    <div className="directory-topline">
                      <strong>{target.org_code}</strong>
                      <Badge label="Active" tone="success" />
                    </div>
                    <p>{target.org_desc || 'Workshop target'}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      ) : null}
    </AppLayout>
  );
}

export default TemplateDetail;