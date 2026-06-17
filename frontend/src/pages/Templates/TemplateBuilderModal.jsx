import { useEffect, useRef, useState } from 'react';
import Sortable from 'sortablejs';
import { useAuth } from '../../contexts/AuthContext.jsx';

function TemplateBuilderModal({ isOpen, onClose, onSaved, template = null, mode = 'create' }) {
  const { api, user } = useAuth();
  const [templateName, setTemplateName] = useState('');
  const [templateDesc, setTemplateDesc] = useState('');
  const [fields, setFields] = useState([]);
  const [orgs, setOrgs] = useState([]);
  const [selectedPanelOpen, setSelectedPanelOpen] = useState(true);
  const [selectedWorkshopIds, setSelectedWorkshopIds] = useState([]);
  const [targetSearch, setTargetSearch] = useState('');
  const [targetSort, setTargetSort] = useState('org_code');
  const [targetZoneFilter, setTargetZoneFilter] = useState('ALL');
  const [expandedFieldId, setExpandedFieldId] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const fieldListRef = useRef(null);
  const nextFieldIdRef = useRef(1);
  const isEditMode = mode === 'edit' && template;

  useEffect(() => {
    if (isOpen && fieldListRef.current && fields.length > 0) {
      const sortable = Sortable.create(fieldListRef.current, {
        animation: 150,
        ghostClass: 'sortable-ghost',
        handle: '.drag-handle',
        onEnd: (event) => {
          const nextFields = [...fields];
          const [moved] = nextFields.splice(event.oldIndex, 1);
          nextFields.splice(event.newIndex, 0, moved);
          setFields(nextFields);
        },
      });

      return () => sortable.destroy();
    }

    return undefined;
  }, [fields, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    api.get('/api/orgs').then((response) => setOrgs(response.data.orgs || []));
  }, [api, isOpen]);

  useEffect(() => {
    if (!isOpen || !template) {
      return;
    }

    const hydratedFields = (template.fields || []).map((field, index) => ({
      id: `field_${field.field_id || index + 1}`,
      field_id: field.field_id,
      label: field.field_label || '',
      field_key: field.field_key || '',
      field_type: field.field_type === 'select' ? 'select' : field.field_type === 'multi_select' ? 'multi_select' : field.field_type || 'text',
      is_required: Boolean(field.is_required),
      help_text: field.help_text || '',
      default_value: field.default_value || '',
      options: (field.options || []).map((option) => option.option_label || option.option_value || ''),
    }));

    setTemplateName(template.template_name || '');
    setTemplateDesc(template.description || '');
    setFields(hydratedFields);
    setSelectedWorkshopIds((template.targets || []).map((target) => target.target_org_id));
    setSelectedPanelOpen(true);
    setTargetSearch('');
    setTargetSort('org_code');
    setTargetZoneFilter('ALL');
    setExpandedFieldId(hydratedFields[0]?.id || null);
    nextFieldIdRef.current = hydratedFields.length + 1;
    setSuccessMessage('');
    setErrorMessage('');
  }, [isOpen, template]);

  if (!isOpen) {
    return null;
  }

  const needsOptions = (fieldType) => ['dropdown', 'select', 'radio', 'multiselect', 'multi_select'].includes(fieldType);
  const isRailwayBoardUser = user?.roleLevel === 'RB';
  const zoneMap = new Map(orgs.filter((org) => org.org_type === 'ZONE').map((zone) => [zone.org_id, zone]));
  const zones = orgs.filter((org) => org.org_type === 'ZONE');
  const workshops = orgs.filter((org) => org.org_type === 'WORKSHOP');
  const getZone = (zoneId) => zoneMap.get(zoneId);
  const getZoneLabel = (zone) => (zone ? `${zone.org_desc || zone.org_code} (${zone.org_code})` : 'Zone not set');
  const filteredWorkshops = workshops
    .filter((workshop) => targetZoneFilter === 'ALL' || String(workshop.parent_org_id) === String(targetZoneFilter))
    .filter((workshop) => {
      const query = targetSearch.trim().toLowerCase();
      if (!query) return true;

      const parentZone = zoneMap.get(workshop.parent_org_id);
      return [
        workshop.org_code,
        workshop.org_desc,
        workshop.state,
        workshop.district,
        parentZone?.org_code,
        parentZone?.org_desc,
      ].some((value) => String(value || '').toLowerCase().includes(query));
    })
    .sort((left, right) => {
      const leftZone = zoneMap.get(left.parent_org_id)?.org_code || '';
      const rightZone = zoneMap.get(right.parent_org_id)?.org_code || '';
      const leftValue = targetSort === 'zone' ? leftZone : String(left[targetSort] || '');
      const rightValue = targetSort === 'zone' ? rightZone : String(right[targetSort] || '');
      return leftValue.toLowerCase().localeCompare(rightValue.toLowerCase());
    });
  const selectedWorkshopSet = new Set(selectedWorkshopIds);
  const selectedWorkshopCount = selectedWorkshopIds.length;
  const selectedWorkshops = selectedWorkshopIds
    .map((workshopId) => workshops.find((workshop) => workshop.org_id === workshopId))
    .filter(Boolean)
    .sort((left, right) => String(left.org_code || '').localeCompare(String(right.org_code || '')));
  const selectedCountLabel = `${selectedWorkshopCount} Workshops Selected`;
  const filteredCount = filteredWorkshops.length;
  const groupedWorkshops = zones
    .map((zone) => ({
      zone,
      rows: filteredWorkshops.filter((workshop) => String(workshop.parent_org_id) === String(zone.org_id)),
    }))
    .filter((group) => group.rows.length > 0);
  const ungroupedWorkshops = filteredWorkshops.filter((workshop) => !zoneMap.has(workshop.parent_org_id));
  const assignmentSummary = selectedCountLabel;

  const resetBuilder = () => {
    setTemplateName('');
    setTemplateDesc('');
    setFields([]);
    setSelectedPanelOpen(true);
    setSelectedWorkshopIds([]);
    setTargetSearch('');
    setTargetSort('org_code');
    setTargetZoneFilter('ALL');
    setExpandedFieldId(null);
    setSuccessMessage('');
    setErrorMessage('');
    nextFieldIdRef.current = 1;
  };

  const handleClose = () => {
    resetBuilder();
    onClose();
  };

  const createField = () => ({
    id: `field_${nextFieldIdRef.current++}`,
    label: '',
    field_type: 'text',
    is_required: false,
    help_text: '',
    options: [],
  });

  const addField = () => {
    const nextField = createField();
    setFields([...fields, nextField]);
    setExpandedFieldId(nextField.id);
  };

  const deleteField = (id) => {
    setFields(fields.filter((field) => field.id !== id));
  };

  const updateField = (id, key, value) => {
    setFields(fields.map((field) => {
      if (field.id !== id) {
        return field;
      }

      const updated = { ...field, [key]: value };
      if (key === 'field_type' && !needsOptions(value)) {
        updated.options = [];
      }

      return updated;
    }));
  };

  const addFieldOption = (fieldId) => {
    setFields(fields.map((field) => (
      field.id === fieldId
        ? { ...field, options: [...(field.options || []), ''] }
        : field
    )));
  };

  const removeFieldOption = (fieldId, optionIndex) => {
    setFields(fields.map((field) => (
      field.id === fieldId
        ? { ...field, options: field.options.filter((_, index) => index !== optionIndex) }
        : field
    )));
  };

  const updateFieldOption = (fieldId, optionIndex, value) => {
    setFields(fields.map((field) => {
      if (field.id !== fieldId || !field.options) {
        return field;
      }

      const nextOptions = [...field.options];
      nextOptions[optionIndex] = value;
      return { ...field, options: nextOptions };
    }));
  };

  const validateForm = () => {
    const errors = {};

    if (!templateName.trim()) {
      errors.templateName = 'Template name is required';
    }

    fields.forEach((field) => {
      if (!field.label.trim()) {
        errors[`label_${field.id}`] = 'Field label is required';
      }

      if (needsOptions(field.field_type)) {
        const validOptions = field.options.filter((option) => option.trim());
        if (validOptions.length < 2) {
          errors[`options_${field.id}`] = 'At least 2 options required';
        }
      }
    });

    return errors;
  };

  const hasAssignmentSelection = () => {
    return selectedWorkshopIds.length > 0;
  };

  const buildAssignmentPayload = () => {
    const selectedIds = selectedWorkshopIds.map(Number);
    const selectedIdsSet = new Set(selectedIds);
    const allWorkshopIds = workshops.map((workshop) => Number(workshop.org_id));
    const allWorkshopsSelected = allWorkshopIds.length > 0
      && selectedIds.length === allWorkshopIds.length
      && allWorkshopIds.every((workshopId) => selectedIdsSet.has(workshopId));

    if (allWorkshopsSelected) {
      return {
        target_scope: isRailwayBoardUser ? 'ALL_ZONES' : 'ALL_WORKSHOPS',
        replace_existing: true,
      };
    }

    const fullySelectedZones = zones.filter((zone) => {
      const zoneWorkshopIds = workshops
        .filter((workshop) => String(workshop.parent_org_id) === String(zone.org_id))
        .map((workshop) => Number(workshop.org_id));

      return zoneWorkshopIds.length > 0 && zoneWorkshopIds.every((workshopId) => selectedIdsSet.has(workshopId));
    });
    const fullySelectedZoneWorkshopCount = fullySelectedZones.reduce((count, zone) => (
      count + workshops.filter((workshop) => String(workshop.parent_org_id) === String(zone.org_id)).length
    ), 0);

    if (fullySelectedZones.length > 0 && fullySelectedZoneWorkshopCount === selectedIds.length) {
      return {
        target_scope: 'ZONE',
        target_zone_ids: fullySelectedZones.map((zone) => Number(zone.org_id)),
        replace_existing: true,
      };
    }

    return {
      target_scope: 'WORKSHOP',
      target_org_ids: selectedIds,
      replace_existing: true,
    };
  };

  const toggleWorkshop = (workshopId) => {
    setSelectedWorkshopIds((currentIds) => (
      currentIds.includes(workshopId)
        ? currentIds.filter((id) => id !== workshopId)
        : [...currentIds, workshopId]
    ));
  };

  const selectAllWorkshops = () => {
    setSelectedWorkshopIds(workshops.map((workshop) => workshop.org_id));
  };

  const toggleZoneWorkshops = (zoneId) => {
    const zoneWorkshopIds = workshops
      .filter((workshop) => String(workshop.parent_org_id) === String(zoneId))
      .map((workshop) => workshop.org_id);

    setSelectedWorkshopIds((currentIds) => {
      const currentSet = new Set(currentIds);
      const allZoneSelected = zoneWorkshopIds.length > 0 && zoneWorkshopIds.every((workshopId) => currentSet.has(workshopId));

      if (allZoneSelected) {
        return currentIds.filter((workshopId) => !zoneWorkshopIds.includes(workshopId));
      }

      return [...new Set([...currentIds, ...zoneWorkshopIds])];
    });
  };

  const removeSelectedWorkshop = (workshopId) => {
    setSelectedWorkshopIds((currentIds) => currentIds.filter((id) => id !== workshopId));
  };

  const clearAllSelectedWorkshops = () => {
    setSelectedWorkshopIds([]);
  };

  const saveTemplate = async (status) => {
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setErrorMessage('Please fix all errors before saving');
      return;
    }

    if (status === 'published' && !hasAssignmentSelection()) {
      setErrorMessage('Choose who should receive this form before publishing.');
      return;
    }

    setSaving(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const usedFieldKeys = new Set();
      const buildFieldKey = (label, index) => {
        const baseKey = label
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_+|_+$/g, '')
          .slice(0, 80) || `field_${index + 1}`;
        let nextKey = baseKey;
        let suffix = 2;

        while (usedFieldKeys.has(nextKey)) {
          nextKey = `${baseKey}_${suffix}`;
          suffix += 1;
        }

        usedFieldKeys.add(nextKey);
        return nextKey;
      };

      const templateData = {
        template_name: templateName.trim(),
        description: templateDesc.trim(),
        fields: fields.map((field, index) => ({
          field_label: field.label.trim(),
          field_key: buildFieldKey(field.field_key || field.label, index),
          field_type: field.field_type,
          is_required: field.is_required,
          help_text: field.help_text.trim(),
          default_value: field.default_value || null,
          display_order: index + 1,
          options: needsOptions(field.field_type)
            ? field.options
              .filter((option) => option.trim())
              .map((optionLabel, optionIndex) => ({
                option_label: optionLabel.trim(),
                option_value: optionLabel.trim().toLowerCase().replace(/\s+/g, '_'),
                display_order: optionIndex + 1,
              }))
            : [],
        })),
      };

      const response = isEditMode
        ? await api.put(`/api/templates/${template.template_id}`, templateData)
        : await api.post('/api/templates', templateData);
      let savedTemplate = response.data.template;

      if (hasAssignmentSelection()) {
        const targetResponse = await api.post(`/api/templates/${savedTemplate.template_id}/targets`, buildAssignmentPayload());
        savedTemplate = targetResponse.data.template;
      }

      if (status === 'published') {
        const publishResponse = await api.patch(`/api/templates/${savedTemplate.template_id}/publish`);
        savedTemplate = publishResponse.data.template;
      }

      setSuccessMessage(isEditMode ? 'Template changes saved.' : `Template saved as ${status === 'draft' ? 'Draft' : 'Published'}!`);

      setTimeout(() => {
        resetBuilder();
        onClose();
        if (onSaved) {
          onSaved(savedTemplate);
        }
      }, 900);
    } catch (error) {
      setErrorMessage(`Error: ${error.response?.data?.error?.message || error.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="template-builder-panel card" aria-label={isEditMode ? 'Edit form template' : 'Create form template'}>
      <div className="template-builder-head">
        <div>
          <h3>{isEditMode ? 'Edit Form Template' : 'Create Form Template'}</h3>
          <p>{isEditMode ? 'Refine this template while keeping the overview and assignments in view.' : 'Design a reusable form for railway workshops.'}</p>
        </div>
        <button type="button" className="icon-button" onClick={handleClose} aria-label="Close template builder">x</button>
      </div>

      <div className="template-builder-body">
        {successMessage ? <div className="alert alert-success">{successMessage}</div> : null}
        {errorMessage ? <div className="alert alert-error">{errorMessage}</div> : null}

        <div className="form-group">
          <label>Template Name *</label>
          <input
            type="text"
            placeholder="e.g., Monthly Safety Checklist"
            value={templateName}
            onChange={(event) => setTemplateName(event.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Description</label>
          <textarea
            placeholder="Describe what this form is for..."
            value={templateDesc}
            onChange={(event) => setTemplateDesc(event.target.value)}
          />
        </div>

        <div className="template-builder-section">
          <div className="section-title-row">
            <div>
              <h4>Form Fields</h4>
              <p>Build the fields that workshops will complete.</p>
            </div>
            <button type="button" className="button button-secondary" onClick={addField}>+ Add Field</button>
          </div>

          <div ref={fieldListRef} className="fields-list">
            {fields.length === 0 ? (
              <div className="builder-empty-state">No fields added yet.</div>
            ) : (
              fields.map((field) => (
                <div key={field.id} className={`field-card ${expandedFieldId === field.id ? 'expanded' : ''}`}>
                  <div className="field-card-header" onClick={() => setExpandedFieldId(expandedFieldId === field.id ? null : field.id)}>
                    <div className="drag-handle" aria-hidden="true">::</div>
                    <div className="field-label-display">
                      {field.label || <em>Untitled Field</em>}
                    </div>
                    <button
                      type="button"
                      className="field-delete-btn"
                      onClick={(event) => {
                        event.stopPropagation();
                        deleteField(field.id);
                      }}
                    >
                      Delete
                    </button>
                  </div>

                  {expandedFieldId === field.id ? (
                    <div className="field-card-content">
                      <div className="form-group">
                        <label>Field Label *</label>
                        <input
                          type="text"
                          placeholder="Enter field label"
                          value={field.label}
                          onChange={(event) => updateField(field.id, 'label', event.target.value)}
                        />
                      </div>

                      <div className="field-grid">
                        <div className="form-group">
                          <label>Field Type</label>
                          <select
                            value={field.field_type}
                            onChange={(event) => updateField(field.id, 'field_type', event.target.value)}
                          >
                            <option value="text">Text</option>
                            <option value="number">Number</option>
                            <option value="email">Email</option>
                            <option value="date">Date</option>
                            <option value="textarea">Text Area</option>
                            <option value="select">Dropdown</option>
                            <option value="radio">Radio Buttons</option>
                            <option value="multi_select">Multi Select</option>
                          </select>
                        </div>
                        <div className="form-group">
                          <label>Required</label>
                          <button
                            type="button"
                            className={`toggle-switch ${field.is_required ? 'active' : ''}`}
                            onClick={() => updateField(field.id, 'is_required', !field.is_required)}
                            aria-pressed={field.is_required}
                            aria-label="Toggle required field"
                          />
                        </div>
                      </div>

                      <div className="form-group">
                        <label>Help Text</label>
                        <input
                          type="text"
                          placeholder="Optional helper text shown to user"
                          value={field.help_text}
                          onChange={(event) => updateField(field.id, 'help_text', event.target.value)}
                        />
                      </div>

                      {needsOptions(field.field_type) ? (
                        <div className="options-section">
                          <h5>Options</h5>
                          <div className="options-list">
                            {field.options.map((option, index) => (
                              <div key={`${field.id}_${index}`} className="option-edit-row">
                                <input
                                  type="text"
                                  placeholder="Option text"
                                  value={option}
                                  onChange={(event) => updateFieldOption(field.id, index, event.target.value)}
                                />
                                <button
                                  type="button"
                                  className="option-remove-button"
                                  onClick={() => removeFieldOption(field.id, index)}
                                  aria-label="Remove option"
                                >
                                  x
                                </button>
                              </div>
                            ))}
                          </div>
                          <button type="button" className="button button-secondary builder-wide-button" onClick={() => addFieldOption(field.id)}>
                            + Add Option
                          </button>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="template-builder-section publish-target-panel">
          <div className="section-title-row">
            <div>
              <h4>Assign Form</h4>
              <p>Choose the workshops that should receive this form.</p>
            </div>
            <span className="assignment-count">{assignmentSummary}</span>
          </div>

          <div className="target-toolbar sticky-target-toolbar">
            <div className="filter-group grow">
              <label htmlFor="target-search">Search workshops</label>
              <input
                id="target-search"
                value={targetSearch}
                placeholder="Type 'Punjab', 'Bhusawal', or 'CR' to find workshops..."
                onChange={(event) => setTargetSearch(event.target.value)}
              />
            </div>
            <div className="filter-group">
              <label htmlFor="target-zone-filter">Zone filter</label>
              <select id="target-zone-filter" value={targetZoneFilter} onChange={(event) => setTargetZoneFilter(event.target.value)}>
                <option value="ALL">All zones</option>
                {zones.map((zone) => (
                  <option key={zone.org_id} value={zone.org_id}>{zone.org_desc || zone.org_code} ({zone.org_code})</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label htmlFor="target-sort">Sort</label>
              <select id="target-sort" value={targetSort} onChange={(event) => setTargetSort(event.target.value)}>
                <option value="org_code">Workshop code</option>
                <option value="org_desc">Workshop name</option>
                <option value="zone">Zone</option>
                <option value="state">State</option>
                <option value="district">District</option>
              </select>
            </div>
            <div className="target-selected-meter" aria-live="polite">
              <strong>{selectedWorkshopCount}</strong>
              <span>Workshops Selected</span>
            </div>
            <div className="target-global-action">
              <button type="button" className="button button-secondary" onClick={selectAllWorkshops}>
                Assign to all zones (all workshops)
              </button>
            </div>
          </div>

          <div className="assignment-workspace">
            <div className="publish-target-picker grouped-target-picker">
              {filteredCount === 0 ? (
                <div className="builder-empty-state">No workshops match the current search or filter.</div>
              ) : null}

              {groupedWorkshops.map(({ zone, rows }) => {
                const zoneWorkshopIds = workshops
                  .filter((workshop) => String(workshop.parent_org_id) === String(zone.org_id))
                  .map((workshop) => workshop.org_id);
                const selectedInZone = zoneWorkshopIds.filter((workshopId) => selectedWorkshopSet.has(workshopId)).length;
                const allZoneSelected = zoneWorkshopIds.length > 0 && selectedInZone === zoneWorkshopIds.length;
                const someZoneSelected = selectedInZone > 0 && !allZoneSelected;
                return (
                  <section key={zone.org_id} className="target-zone-group">
                    <div className="target-zone-header">
                      <label className="zone-master-checkbox">
                        <input
                          type="checkbox"
                          checked={allZoneSelected}
                          ref={(input) => {
                            if (input) {
                              input.indeterminate = someZoneSelected;
                            }
                          }}
                          onChange={() => toggleZoneWorkshops(zone.org_id)}
                        />
                        <span aria-hidden="true" />
                      </label>
                      <div className="target-zone-heading">
                        <strong>{getZoneLabel(zone)}</strong>
                        <span>{selectedInZone} of {zoneWorkshopIds.length} workshops selected</span>
                      </div>
                    </div>
                    <div className="target-zone-list">
                      {rows.map((workshop) => (
                        <label key={workshop.org_id} className="choice-item target-choice-item">
                          <input
                            type="checkbox"
                            checked={selectedWorkshopSet.has(workshop.org_id)}
                            onChange={() => toggleWorkshop(workshop.org_id)}
                          />
                          <span>
                            <strong>{workshop.org_code} - {workshop.org_desc || 'Workshop'}</strong>
                            <small>{getZone(workshop.parent_org_id)?.org_code || 'Zone'} - {workshop.state || 'State not set'} - {workshop.district || 'District not set'}</small>
                          </span>
                        </label>
                      ))}
                    </div>
                  </section>
                );
              })}

              {ungroupedWorkshops.length > 0 ? (
                <section className="target-zone-group">
                  <div className="target-zone-header">
                    <div>
                      <strong>Zone not set</strong>
                      <span>{ungroupedWorkshops.length} filtered workshops</span>
                    </div>
                  </div>
                  <div className="target-zone-list">
                    {ungroupedWorkshops.map((workshop) => (
                      <label key={workshop.org_id} className="choice-item target-choice-item">
                        <input
                          type="checkbox"
                          checked={selectedWorkshopSet.has(workshop.org_id)}
                          onChange={() => toggleWorkshop(workshop.org_id)}
                        />
                        <span>
                          <strong>{workshop.org_code} - {workshop.org_desc || 'Workshop'}</strong>
                          <small>{workshop.state || 'State not set'} - {workshop.district || 'District not set'}</small>
                        </span>
                      </label>
                    ))}
                  </div>
                </section>
              ) : null}
            </div>

            <aside className={`selected-workshops-panel ${selectedPanelOpen ? 'open' : ''}`}>
              <button type="button" className="selected-panel-toggle" onClick={() => setSelectedPanelOpen((isOpen) => !isOpen)}>
                Selected Workshops
                <span>{selectedWorkshopCount}</span>
              </button>
              {selectedPanelOpen ? (
                <div className="selected-panel-body">
                  <div className="selected-panel-head">
                    <div>
                      <strong>Selected Workshops</strong>
                      <span>{selectedCountLabel}</span>
                    </div>
                    <button type="button" className="button button-ghost" onClick={clearAllSelectedWorkshops} disabled={selectedWorkshopCount === 0}>
                      Clear All
                    </button>
                  </div>
                  <div className="selected-workshop-list">
                    {selectedWorkshops.length === 0 ? (
                      <div className="builder-empty-state">No workshops selected yet.</div>
                    ) : selectedWorkshops.map((workshop) => {
                      const parentZone = getZone(workshop.parent_org_id);
                      return (
                        <div key={workshop.org_id} className="selected-workshop-row">
                          <span>
                            <strong>{workshop.org_code}</strong>
                            <small>{workshop.org_desc || 'Workshop'} - {parentZone?.org_code || 'Zone'} - {workshop.state || 'State not set'}</small>
                          </span>
                          <button type="button" onClick={() => removeSelectedWorkshop(workshop.org_id)} aria-label={`Remove ${workshop.org_code}`}>
                            Remove
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </aside>
          </div>
        </div>
      </div>

      <div className="template-builder-actions">
        <button type="button" className="button button-ghost" onClick={handleClose} disabled={saving}>
          Cancel
        </button>
        {isEditMode ? (
          <>
            <button type="button" className="button button-secondary" onClick={() => saveTemplate('draft')} disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
            {template?.status === 'DRAFT' ? (
              <button type="button" className="button button-primary" onClick={() => saveTemplate('published')} disabled={saving}>
                {saving ? 'Publishing...' : 'Publish'}
              </button>
            ) : null}
          </>
        ) : (
          <>
            <button type="button" className="button button-secondary" onClick={() => saveTemplate('draft')} disabled={saving}>
              {saving ? 'Saving...' : 'Save as Draft'}
            </button>
            <button type="button" className="button button-primary" onClick={() => saveTemplate('published')} disabled={saving}>
              {saving ? 'Publishing...' : 'Publish'}
            </button>
          </>
        )}
      </div>
    </section>
  );
}

export default TemplateBuilderModal;
