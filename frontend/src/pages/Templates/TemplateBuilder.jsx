import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import AppLayout from '../../components/layout/AppLayout.jsx';
import PageHeader from '../../components/layout/PageHeader.jsx';
import FieldBuilder from '../../components/forms/FieldBuilder.jsx';
import FieldTypeIcon from '../../components/forms/FieldTypeIcon.jsx';
import Badge from '../../components/shared/Badge.jsx';
import Button from '../../components/shared/Button.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';

const FIELD_LIBRARY = [
  { type: 'text', labelKey: 'ui.templateBuilderText' },
  { type: 'textarea', labelKey: 'ui.templateBuilderTextArea' },
  { type: 'number', labelKey: 'ui.templateBuilderNumber' },
  { type: 'email', labelKey: 'ui.templateBuilderEmail' },
  { type: 'date', labelKey: 'ui.templateBuilderDate' },
  { type: 'radio', labelKey: 'ui.templateBuilderRadio' },
  { type: 'checkbox', labelKey: 'ui.templateBuilderCheckbox' },
  { type: 'multi_select', labelKey: 'ui.templateBuilderMultiSelect' },
  { type: 'file_upload', labelKey: 'ui.templateBuilderFileUpload' },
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
  const { t } = useLanguage();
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
    const labelKey = FIELD_LIBRARY.find((item) => item.type === fieldType)?.labelKey;
    const label = labelKey ? t(labelKey) : t('ui.field');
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
        throw new Error(t('ui.templateNameRequired'));
      }

      if (payload.fields.length === 0) {
        throw new Error(t('ui.addOneField'));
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
          throw new Error(t('templatesBuilder.selectAtLeastOneWorkshop'));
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
      setError(requestError.response?.data?.error?.message || requestError.message || t('ui.unableSaveTemplate'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppLayout>
      <PageHeader
        title={editMode ? t('templatesBuilder.editTitle') : t('templatesBuilder.newTitle')}
        subtitle={t('templatesBuilder.subtitle')}
        actions={(
          <div className="toolbar-actions">
            <Button variant="secondary" onClick={() => persistTemplate(false)} disabled={saving}>
              {saving ? t('templatesBuilder.saving') : t('templatesBuilder.saveDraft')}
            </Button>
            <Button onClick={() => setShowPublishPanel((current) => !current)} disabled={saving}>
              {t('templatesBuilder.savePublish')}
            </Button>
          </div>
        )}
      />
      {error ? <div className="summary-card error-card">{error}</div> : null}
      {showPublishPanel ? (
        <div className="card publish-dropdown-card">
          <div className="card-heading">
            <div>
              <h3>{t('templatesBuilder.publishAudienceTitle')}</h3>
              <p>{t('templatesBuilder.publishAudienceMessage')}</p>
            </div>
          </div>
          <div className="publish-choice-row">
            <button type="button" className={`publish-choice-pill ${publishAudience === 'all' ? 'active' : ''}`.trim()} onClick={() => setPublishAudience('all')}>
              {t('templatesBuilder.allWorkshops')}
            </button>
            <button type="button" className={`publish-choice-pill ${publishAudience === 'custom' ? 'active' : ''}`.trim()} onClick={() => setPublishAudience('custom')}>
              {t('templatesBuilder.customSelection')}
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
            <div className="summary-card">{t('templatesBuilder.publishAllMessage')}</div>
          )}
          <div className="toolbar-actions">
            <Button variant="ghost" onClick={() => setShowPublishPanel(false)}>{t('ui.cancelPublish')}</Button>
            <Button onClick={() => persistTemplate(true)} disabled={saving}>
              {saving ? t('templatesBuilder.publishing') : t('templatesBuilder.publishTemplate')}
            </Button>
          </div>
        </div>
      ) : null}
      <div className="template-title-card card">
        <label>{t('ui.templateName')}<input value={template.template_name} onChange={(event) => setTemplate({ ...template, template_name: event.target.value })} /></label>
        <label>{t('ui.description')}<textarea value={template.description || ''} onChange={(event) => setTemplate({ ...template, description: event.target.value })} /></label>
      </div>
      <div className="template-builder-grid">
        <section className="builder-panel">
          <div className="field-library-card">
            <div className="card-heading">
              <div>
                <h3>{t('templatesBuilder.fieldPaletteTitle')}</h3>
                <p>{t('templatesBuilder.fieldPaletteMessage')}</p>
              </div>
            </div>
            <div className="field-library-grid">
              {FIELD_LIBRARY.map((item) => (
                <button key={item.type} type="button" className="field-library-item" onClick={() => addFieldByType(item.type)}>
                  <FieldTypeIcon type={item.type} />
                  <span>{t(item.labelKey)}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="section-title-row">
            <h2>{t('templatesBuilder.addedFields')}</h2>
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
                <strong>{field.field_label || t('ui.untitledField')}</strong>
                <span className="mono">{field.field_key || t('ui.fieldKey')}</span>
              </div>
              {field.is_required ? <Badge label={t('fieldBuilder.required')} tone="warning" /> : null}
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
            <div className="editor-placeholder"><h3>{t('templatesBuilder.fieldEditorTitle')}</h3><p>{t('templatesBuilder.fieldEditorMessage')}</p></div>
          )}
          {assignments.length > 0 ? <div className="assignment-list"><h3>{t('templateDetail.assignedWorkshops')}</h3>{assignments.map((assignment) => <Badge key={assignment.target_id} label={assignment.org_code} tone="success" />)}</div> : null}
        </section>
      </div>
    </AppLayout>
  );
}

export default TemplateBuilder;

