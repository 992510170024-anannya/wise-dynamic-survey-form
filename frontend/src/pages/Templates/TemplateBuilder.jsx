import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import AppLayout from '../../components/layout/AppLayout.jsx';
import PageHeader from '../../components/layout/PageHeader.jsx';
import FieldBuilder from '../../components/forms/FieldBuilder.jsx';
import FieldTypeIcon from '../../components/forms/FieldTypeIcon.jsx';
import Badge from '../../components/shared/Badge.jsx';
import Button from '../../components/shared/Button.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';

const FIELD_LIBRARY = [
  { type: 'text', label: 'Text' },
  { type: 'textarea', label: 'Text Area' },
  { type: 'number', label: 'Number' },
  { type: 'email', label: 'Email' },
  { type: 'date', label: 'Date' },
  { type: 'radio', label: 'Radio' },
  { type: 'checkbox', label: 'Checkbox' },
  { type: 'multi_select', label: 'Multi Select' },
  { type: 'file_upload', label: 'File Upload' },
];

function createBlankField() {
  return {
    field_label: '',
    field_key: '',
    field_type: 'text',
    is_required: false,
    help_text: '',
    default_value: '',
    validation_rules: {},
    options: [],
  };
}

function TemplateBuilder({ editMode = false }) {
  const { api } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams();
  const [template, setTemplate] = useState({ template_name: '', description: '', status: 'DRAFT', version: 1 });
  const [fields, setFields] = useState([]);
  const [activeFieldId, setActiveFieldId] = useState('');
  const [orgs, setOrgs] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [selectedTargets, setSelectedTargets] = useState([]);
  const [draggedFieldId, setDraggedFieldId] = useState('');
  const [showPublishPanel, setShowPublishPanel] = useState(false);
  const [publishAudience, setPublishAudience] = useState('all');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/api/orgs').then((response) => setOrgs((response.data.orgs || []).filter((org) => org.org_type === 'WORKSHOP')));

    if (editMode && id) {
      api.get(`/api/templates/${id}`).then((response) => {
        const loadedTemplate = response.data.template;
        setTemplate(loadedTemplate);
        setFields((loadedTemplate.fields || []).map((field, index) => ({ ...field, localId: `field-${index}-${field.field_key}` })));
        setAssignments(loadedTemplate.targets || []);
        setSelectedTargets((loadedTemplate.targets || []).map((target) => target.target_org_id));
      });
    }
  }, [api, editMode, id]);

  const activeField = useMemo(() => fields.find((field) => field.localId === activeFieldId) || null, [activeFieldId, fields]);

  function slugify(value) {
    return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  }

  function updateFieldDraft(nextField) {
    setFields((current) => current.map((field) => {
      if (field.localId !== nextField.localId) {
        return field;
      }

      const shouldResyncKey = !field.field_key || field.field_key === slugify(field.field_label);

      return {
        ...nextField,
        field_key: shouldResyncKey ? slugify(nextField.field_label) : nextField.field_key,
        validation_rules: nextField.validation_rules || {},
        options: Array.isArray(nextField.options) ? nextField.options : [],
      };
    }));
  }

  function addFieldByType(fieldType) {
    const label = FIELD_LIBRARY.find((item) => item.type === fieldType)?.label || 'Field';
    const nextField = {
      ...createBlankField(),
      field_type: fieldType,
      field_label: label,
      field_key: slugify(label),
      localId: `local-${Date.now()}-${fieldType}`,
    };

    setFields((current) => [...current, nextField]);
    setActiveFieldId(nextField.localId);
  }

  function moveField(sourceId, targetId) {
    if (!sourceId || !targetId || sourceId === targetId) return;
    setFields((current) => {
      const sourceIndex = current.findIndex((field) => field.localId === sourceId);
      const targetIndex = current.findIndex((field) => field.localId === targetId);
      if (sourceIndex === -1 || targetIndex === -1) return current;
      const next = [...current];
      const [moved] = next.splice(sourceIndex, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  }

  async function persistTemplate(publishMode = false) {
    setError('');
    setSaving(true);
    const payload = {
      template_name: template.template_name,
      description: template.description,
      fields: fields.map((field, index) => ({ ...field, display_order: index + 1 })),
    };

    try {
      if (!payload.template_name.trim()) {
        throw new Error('Template name is required.');
      }

      if (payload.fields.length === 0) {
        throw new Error('Add at least one field before saving the template.');
      }

      let templateId = id;
      let currentTemplate = null;

      if (editMode) {
        const response = await api.put(`/api/templates/${id}`, payload);
        currentTemplate = response.data.template;
        templateId = String(response.data.template.template_id);
      } else {
        const response = await api.post('/api/templates', payload);
        currentTemplate = response.data.template;
        templateId = String(response.data.template.template_id);
      }

      if (publishMode) {
        const audienceTargets = publishAudience === 'all' ? orgs.map((org) => org.org_id) : selectedTargets;

        if (audienceTargets.length === 0) {
          throw new Error('Select at least one workshop before publishing.');
        }

        const targetResponse = await api.post(`/api/templates/${templateId}/targets`, {
          target_org_ids: audienceTargets,
          replace_existing: true,
        });
        setAssignments(targetResponse.data.targets || []);
        setSelectedTargets(audienceTargets);

        const publishResponse = await api.patch(`/api/templates/${templateId}/publish`);
        currentTemplate = publishResponse.data.template;
        setTemplate(currentTemplate);
        setShowPublishPanel(false);
      } else {
        setTemplate(currentTemplate);
      }

      navigate(`/templates/${templateId}/edit`, { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message || requestError.message || 'Unable to save template.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppLayout>
      <PageHeader
        title={editMode ? 'Template Builder' : 'New Template'}
        subtitle="Create form fields, reorder them by drag-and-drop, then save as draft or publish to all workshops or a custom set."
        actions={(
          <div className="toolbar-actions">
            <Button variant="secondary" onClick={() => persistTemplate(false)} disabled={saving}>
              {saving ? 'Saving...' : 'Save Draft'}
            </Button>
            <Button onClick={() => setShowPublishPanel((current) => !current)} disabled={saving}>
              Save & Publish
            </Button>
          </div>
        )}
      />
      {error ? <div className="summary-card error-card">{error}</div> : null}
      {showPublishPanel ? (
        <div className="card publish-dropdown-card">
          <div className="card-heading">
            <div>
              <h3>Publish Audience</h3>
              <p>Choose whether this template should go to every workshop or only a selected set.</p>
            </div>
          </div>
          <div className="publish-choice-row">
            <button type="button" className={`publish-choice-pill ${publishAudience === 'all' ? 'active' : ''}`.trim()} onClick={() => setPublishAudience('all')}>
              All Workshops
            </button>
            <button type="button" className={`publish-choice-pill ${publishAudience === 'custom' ? 'active' : ''}`.trim()} onClick={() => setPublishAudience('custom')}>
              Custom Selection
            </button>
          </div>
          {publishAudience === 'custom' ? (
            <div className="publish-target-picker">
              {orgs.map((org) => (
                <label key={org.org_id} className="choice-item">
                  <input
                    type="checkbox"
                    checked={selectedTargets.includes(org.org_id)}
                    onChange={(event) => setSelectedTargets((current) => event.target.checked ? [...current, org.org_id] : current.filter((item) => item !== org.org_id))}
                  />
                  <span className="publish-target-text">
                    <strong>{org.org_code}</strong>
                    <span>{org.org_desc}</span>
                  </span>
                </label>
              ))}
            </div>
          ) : (
            <div className="summary-card">This template will be published to all visible workshop units.</div>
          )}
          <div className="toolbar-actions">
            <Button variant="ghost" onClick={() => setShowPublishPanel(false)}>Cancel</Button>
            <Button onClick={() => persistTemplate(true)} disabled={saving}>
              {saving ? 'Publishing...' : 'Publish Template'}
            </Button>
          </div>
        </div>
      ) : null}
      <div className="template-title-card card">
        <label>Template name<input value={template.template_name} onChange={(event) => setTemplate({ ...template, template_name: event.target.value })} /></label>
        <label>Description<textarea value={template.description || ''} onChange={(event) => setTemplate({ ...template, description: event.target.value })} /></label>
      </div>
      <div className="template-builder-grid">
        <section className="builder-panel">
          <div className="field-library-card">
            <div className="card-heading">
              <div>
                <h3>Field Palette</h3>
                <p>Choose from the common controls used in Railway Board reporting formats.</p>
              </div>
            </div>
            <div className="field-library-grid">
              {FIELD_LIBRARY.map((item) => (
                <button key={item.type} type="button" className="field-library-item" onClick={() => addFieldByType(item.type)}>
                  <FieldTypeIcon type={item.type} />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="section-title-row">
            <h2>Added Fields</h2>
          </div>
          {fields.map((field) => (
            <div
              key={field.localId}
              className={`field-row ${draggedFieldId === field.localId ? 'dragging' : ''}`.trim()}
              draggable
              onDragStart={() => setDraggedFieldId(field.localId)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => {
                moveField(draggedFieldId, field.localId);
                setDraggedFieldId('');
              }}
              onDragEnd={() => setDraggedFieldId('')}
            >
              <div className="field-row-drag">::</div>
              <FieldTypeIcon type={field.field_type} />
              <div className="field-row-main" onClick={() => setActiveFieldId(field.localId)} role="presentation">
                <strong>{field.field_label || 'Untitled field'}</strong>
                <span className="mono">{field.field_key || 'field_key'}</span>
              </div>
              {field.is_required ? <Badge label="Required" tone="warning" /> : null}
              <button type="button" className="icon-button" onClick={() => setFields((current) => current.filter((item) => item.localId !== field.localId))}>x</button>
            </div>
          ))}
        </section>
        <section className="builder-panel">
          {activeField ? (
            <FieldBuilder
              field={activeField}
              onChange={updateFieldDraft}
            />
          ) : (
            <div className="editor-placeholder"><h3>Field Editor</h3><p>Select a field to configure label, validations, and options.</p></div>
          )}
          {assignments.length > 0 ? <div className="assignment-list"><h3>Assigned Workshops</h3>{assignments.map((assignment) => <Badge key={assignment.target_id} label={assignment.org_code} tone="success" />)}</div> : null}
        </section>
      </div>
    </AppLayout>
  );
}

export default TemplateBuilder;

