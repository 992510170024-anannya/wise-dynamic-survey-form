import { useEffect, useState, useRef } from 'react';
import Sortable from 'sortablejs';
import '../Templates/TemplateBuilder.css';

function TemplateBuilder() {
  const [templateName, setTemplateName] = useState('');
  const [templateDesc, setTemplateDesc] = useState('');
  const [fields, setFields] = useState([]);
  const [expandedFieldId, setExpandedFieldId] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const fieldListRef = useRef(null);
  const nextFieldIdRef = useRef(1);

  // Initialize Sortable when component mounts
  useEffect(() => {
    if (fieldListRef.current && fields.length > 0) {
      Sortable.create(fieldListRef.current, {
        animation: 150,
        ghostClass: 'sortable-ghost',
        handle: '.drag-handle',
        onEnd: (evt) => {
          const newFields = [...fields];
          const [moved] = newFields.splice(evt.oldIndex, 1);
          newFields.splice(evt.newIndex, 0, moved);
          setFields(newFields);
        }
      });
    }
  }, [fields]);

  // Initialize Sortable when component mounts
  useEffect(() => {
    if (fieldListRef.current && fields.length > 0) {
      Sortable.create(fieldListRef.current, {
        animation: 150,
        ghostClass: 'sortable-ghost',
        handle: '.drag-handle',
        onEnd: (evt) => {
          const newFields = [...fields];
          const [moved] = newFields.splice(evt.oldIndex, 1);
          newFields.splice(evt.newIndex, 0, moved);
          setFields(newFields);
        }
      });
    }
  }, [fields]);

  const createField = () => ({
    id: `field_${nextFieldIdRef.current++}`,
    label: '',
    field_type: 'text',
    is_required: false,
    help_text: '',
    options: []
  });

  const addField = () => {
    setFields([...fields, createField()]);
  };

  const deleteField = (id) => {
    setFields(fields.filter(f => f.id !== id));
  };

  const updateField = (id, key, value) => {
    setFields(fields.map(f => {
      if (f.id === id) {
        const updated = { ...f, [key]: value };
        // Reset options if switching from options-based field
        if (key === 'field_type' && !['dropdown', 'radio', 'multiselect'].includes(value)) {
          updated.options = [];
        }
        return updated;
      }
      return f;
    }));
  };

  const toggleExpand = (id) => {
    setExpandedFieldId(expandedFieldId === id ? null : id);
  };

  const addFieldOption = (fieldId) => {
    setFields(fields.map(f => {
      if (f.id === fieldId) {
        return { ...f, options: [...(f.options || []), ''] };
      }
      return f;
    }));
  };

  const removeFieldOption = (fieldId, optionIndex) => {
    setFields(fields.map(f => {
      if (f.id === fieldId) {
        return { ...f, options: f.options.filter((_, idx) => idx !== optionIndex) };
      }
      return f;
    }));
  };

  const updateFieldOption = (fieldId, optionIndex, value) => {
    setFields(fields.map(f => {
      if (f.id === fieldId && f.options) {
        const newOptions = [...f.options];
        newOptions[optionIndex] = value;
        return { ...f, options: newOptions };
      }
      return f;
    }));
  };

  const needsOptions = (fieldType) => ['dropdown', 'radio', 'multiselect'].includes(fieldType);

  const validateForm = () => {
    const errors = {};

    if (!templateName.trim()) {
      errors.templateName = 'Template name is required';
    }

    fields.forEach(field => {
      if (!field.label.trim()) {
        errors[`label_${field.id}`] = 'Field label is required';
      }
      if (needsOptions(field.field_type)) {
        const validOptions = field.options.filter(opt => opt.trim());
        if (validOptions.length < 2) {
          errors[`options_${field.id}`] = 'At least 2 options required';
        }
      }
    });

    return errors;
  };

  const saveTemplate = async (status) => {
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setErrorMessage('Please fix all errors before saving');
      return;
    }

    setSaving(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const token = localStorage.getItem('wise_token');
      if (!token) {
        setErrorMessage('Error: Not authenticated. Please log in again.');
        setSaving(false);
        return;
      }

      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const templateData = {
        template_name: templateName.trim(),
        description: templateDesc.trim(),
        status: status,
        fields: fields.map((field, idx) => ({
          field_label: field.label,
          field_type: field.field_type,
          is_required: field.is_required,
          help_text: field.help_text,
          display_order: idx,
          options: needsOptions(field.field_type) ? field.options
            .filter(opt => opt.trim())
            .map((optionLabel, optIdx) => ({
              option_label: optionLabel,
              option_value: optionLabel.toLowerCase().replace(/\s+/g, '_'),
              display_order: optIdx
            })) : []
        }))
      };

      const response = await fetch(`${apiUrl}/templates`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(templateData)
      });

      if (!response.ok) {
        let errorMessage = 'Failed to save template';
        try {
          const errorText = await response.text();
          if (errorText) {
            const errorData = JSON.parse(errorText);
            errorMessage = errorData.error?.message || errorMessage;
          }
        } catch (e) {
          errorMessage = `Server error (${response.status})`;
        }
        throw new Error(errorMessage);
      }

      const responseText = await response.text();
      if (!responseText) {
        throw new Error('Empty response from server');
      }
      const data = JSON.parse(responseText);

      const statusText = status === 'draft' ? 'Draft' : 'Published';
      setSuccessMessage(`Template saved as ${statusText}!`);

      setTimeout(() => {
        setTemplateName('');
        setTemplateDesc('');
        setFields([]);
        nextFieldIdRef.current = 1;
        setExpandedFieldId(null);
      }, 1500);
    } catch (error) {
      setErrorMessage(`Error: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  const needsOptionsField = (field) => needsOptions(field.field_type);

  return (
    <div style={styles.container}>
      <div style={styles.content}>
        <div style={styles.header}>
          <h1 style={styles.title}>Create Form Template</h1>
          <p style={styles.subtitle}>Design a reusable form for railway workshops to fill out</p>
        </div>

        {successMessage && (
          <div style={styles.successMessage}>{successMessage}</div>
        )}
        {errorMessage && (
          <div style={styles.errorMessage}>{errorMessage}</div>
        )}

        <div style={styles.formSection}>
          <div style={styles.formGroup}>
            <label style={styles.label}>Template Name *</label>
            <input
              type="text"
              placeholder="e.g., Monthly Safety Checklist"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              style={styles.input}
            />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Description</label>
            <textarea
              placeholder="Describe what this form is for..."
              value={templateDesc}
              onChange={(e) => setTemplateDesc(e.target.value)}
              style={styles.textarea}
            />
          </div>
        </div>

        <div style={styles.formSection}>
          <label style={styles.sectionLabel}>Form Fields</label>
          <div ref={fieldListRef} style={styles.fieldList}>
            {fields.length === 0 ? (
              <p style={styles.emptyMessage}>No fields added yet</p>
            ) : (
              fields.map((field) => (
                <div key={field.id} style={{...styles.fieldCard, ...(expandedFieldId === field.id ? styles.fieldCardExpanded : {})}}>
                  <div
                    style={styles.fieldCardHeader}
                    onClick={() => toggleExpand(field.id)}
                  >
                    <div style={styles.dragHandle}>⋮⋮</div>
                    <div style={styles.fieldLabelDisplay}>
                      {field.label || <em>Untitled Field</em>}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); deleteField(field.id); }}
                      style={styles.deleteBtn}
                    >
                      🗑
                    </button>
                  </div>

                  {expandedFieldId === field.id && (
                    <div style={styles.fieldCardContent}>
                      <div style={styles.fieldRow}>
                        <div>
                          <label style={styles.label}>Field Label *</label>
                          <input
                            type="text"
                            placeholder="Enter field label"
                            value={field.label}
                            onChange={(e) => updateField(field.id, 'label', e.target.value)}
                            style={styles.input}
                          />
                        </div>
                      </div>

                      <div style={styles.fieldRowDouble}>
                        <div>
                          <label style={styles.label}>Field Type</label>
                          <select
                            value={field.field_type}
                            onChange={(e) => updateField(field.id, 'field_type', e.target.value)}
                            style={styles.input}
                          >
                            <option value="text">Text</option>
                            <option value="number">Number</option>
                            <option value="email">Email</option>
                            <option value="date">Date</option>
                            <option value="textarea">Text Area</option>
                            <option value="dropdown">Dropdown</option>
                            <option value="radio">Radio Buttons</option>
                            <option value="multiselect">Multi Select</option>
                          </select>
                        </div>
                        <div>
                          <label style={styles.label}>Required</label>
                          <button
                            type="button"
                            style={{
                              ...styles.toggleSwitch,
                              ...(field.is_required ? styles.toggleSwitchActive : {})
                            }}
                            onClick={() => updateField(field.id, 'is_required', !field.is_required)}
                          />
                        </div>
                      </div>

                      <div style={styles.fieldRow}>
                        <div>
                          <label style={styles.label}>Help Text</label>
                          <input
                            type="text"
                            placeholder="Optional helper text shown to user"
                            value={field.help_text}
                            onChange={(e) => updateField(field.id, 'help_text', e.target.value)}
                            style={styles.input}
                          />
                        </div>
                      </div>

                      {needsOptionsField(field) && (
                        <div style={styles.optionsSection}>
                          <h4 style={styles.optionsTitle}>Options</h4>
                          <div style={styles.optionsList}>
                            {field.options.map((option, idx) => (
                              <div key={idx} style={styles.optionItem}>
                                <input
                                  type="text"
                                  placeholder="Option text"
                                  value={option}
                                  onChange={(e) => updateFieldOption(field.id, idx, e.target.value)}
                                  style={styles.input}
                                />
                                <button
                                  type="button"
                                  onClick={() => removeFieldOption(field.id, idx)}
                                  style={styles.optionRemoveBtn}
                                >
                                  ✕
                                </button>
                              </div>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => addFieldOption(field.id)}
                            style={styles.addOptionBtn}
                          >
                            + Add Option
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
          <button
            type="button"
            onClick={addField}
            style={styles.addFieldBtn}
          >
            + Add Field
          </button>
        </div>

        <div style={styles.buttonGroup}>
          <button
            type="button"
            onClick={() => saveTemplate('draft')}
            disabled={saving}
            style={{...styles.btnDraft, opacity: saving ? 0.6 : 1}}
          >
            Save as Draft
          </button>
          <button
            type="button"
            onClick={() => saveTemplate('published')}
            disabled={saving}
            style={{...styles.btnPublish, opacity: saving ? 0.6 : 1}}
          >
            Save & Publish
          </button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    maxWidth: '700px',
    margin: '0 auto',
    padding: '40px 20px',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Inter", "Helvetica", sans-serif',
    backgroundColor: '#fafafa',
    minHeight: '100vh'
  },
  content: {
    backgroundColor: '#fafafa'
  },
  header: {
    marginBottom: '40px',
    paddingBottom: '20px',
    borderBottom: '1px solid #e0e0e0'
  },
  title: {
    fontSize: '28px',
    fontWeight: '600',
    marginBottom: '8px',
    color: '#1a1a1a'
  },
  subtitle: {
    color: '#666',
    fontSize: '14px'
  },
  successMessage: {
    backgroundColor: '#4caf50',
    color: 'white',
    padding: '12px 16px',
    borderRadius: '6px',
    marginBottom: '20px',
    fontSize: '14px'
  },
  errorMessage: {
    backgroundColor: '#ffebee',
    color: '#c62828',
    padding: '12px 16px',
    borderRadius: '6px',
    marginBottom: '20px',
    fontSize: '14px',
    borderLeft: '4px solid #d32f2f'
  },
  formSection: {
    marginBottom: '30px'
  },
  formGroup: {
    marginBottom: '20px'
  },
  label: {
    display: 'block',
    fontWeight: '500',
    marginBottom: '8px',
    fontSize: '14px',
    color: '#333'
  },
  sectionLabel: {
    display: 'block',
    fontWeight: '600',
    marginBottom: '16px',
    fontSize: '14px',
    color: '#333'
  },
  input: {
    width: '100%',
    padding: '12px',
    border: '1px solid #d0d0d0',
    borderRadius: '6px',
    fontSize: '14px',
    fontFamily: 'inherit',
    transition: 'border-color 0.2s',
    boxSizing: 'border-box'
  },
  textarea: {
    width: '100%',
    padding: '12px',
    border: '1px solid #d0d0d0',
    borderRadius: '6px',
    fontSize: '14px',
    fontFamily: 'inherit',
    minHeight: '80px',
    resize: 'vertical',
    boxSizing: 'border-box'
  },
  fieldList: {
    marginBottom: '30px'
  },
  emptyMessage: {
    color: '#999',
    fontSize: '14px',
    fontStyle: 'italic',
    textAlign: 'center',
    padding: '20px'
  },
  fieldCard: {
    backgroundColor: 'white',
    border: '1px solid #e0e0e0',
    borderRadius: '8px',
    marginBottom: '12px',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
    overflow: 'hidden',
    transition: 'all 0.2s'
  },
  fieldCardExpanded: {
    borderColor: '#1e88e5',
    borderLeft: '4px solid #1e88e5'
  },
  fieldCardHeader: {
    display: 'flex',
    alignItems: 'center',
    padding: '16px',
    backgroundColor: '#fafafa',
    cursor: 'pointer',
    userSelect: 'none',
    transition: 'background-color 0.2s'
  },
  dragHandle: {
    display: 'flex',
    alignItems: 'center',
    cursor: 'grab',
    color: '#999',
    marginRight: '12px',
    fontSize: '18px'
  },
  fieldLabelDisplay: {
    flex: 1,
    fontWeight: '500',
    color: '#333',
    fontSize: '14px'
  },
  deleteBtn: {
    background: 'none',
    border: 'none',
    color: '#999',
    cursor: 'pointer',
    padding: '4px 8px',
    fontSize: '18px',
    transition: 'color 0.2s'
  },
  fieldCardContent: {
    display: 'block',
    padding: '20px',
    borderTop: '1px solid #e0e0e0'
  },
  fieldRow: {
    marginBottom: '16px'
  },
  fieldRowDouble: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '16px',
    marginBottom: '16px'
  },
  toggleSwitch: {
    position: 'relative',
    width: '48px',
    height: '24px',
    backgroundColor: '#d0d0d0',
    borderRadius: '12px',
    cursor: 'pointer',
    transition: 'background-color 0.3s',
    border: 'none',
    padding: 0,
    boxSizing: 'border-box'
  },
  toggleSwitchActive: {
    backgroundColor: '#1e88e5'
  },
  optionsSection: {
    backgroundColor: '#f9f9f9',
    padding: '16px',
    borderRadius: '6px',
    marginTop: '16px'
  },
  optionsTitle: {
    fontSize: '13px',
    fontWeight: '600',
    marginBottom: '12px',
    color: '#333',
    textTransform: 'uppercase',
    letterSpacing: '0.5px'
  },
  optionsList: {
    marginBottom: '12px'
  },
  optionItem: {
    display: 'flex',
    gap: '8px',
    marginBottom: '8px'
  },
  optionRemoveBtn: {
    background: 'none',
    border: 'none',
    color: '#999',
    cursor: 'pointer',
    padding: '8px',
    fontSize: '16px',
    transition: 'color 0.2s'
  },
  addOptionBtn: {
    width: '100%',
    padding: '8px',
    border: '1px dashed #d0d0d0',
    borderRadius: '4px',
    backgroundColor: 'white',
    color: '#1e88e5',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '500',
    transition: 'all 0.2s'
  },
  addFieldBtn: {
    width: '100%',
    padding: '12px',
    border: '2px dashed #d0d0d0',
    borderRadius: '6px',
    backgroundColor: 'white',
    color: '#1e88e5',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '500',
    transition: 'all 0.2s',
    marginBottom: '30px'
  },
  buttonGroup: {
    display: 'flex',
    gap: '12px',
    justifyContent: 'flex-end',
    paddingTop: '20px',
    borderTop: '1px solid #e0e0e0'
  },
  btnDraft: {
    padding: '12px 24px',
    borderRadius: '6px',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.2s',
    border: '2px solid #d0d0d0',
    backgroundColor: 'white',
    color: '#333'
  },
  btnPublish: {
    padding: '12px 24px',
    borderRadius: '6px',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.2s',
    border: 'none',
    backgroundColor: '#1e88e5',
    color: 'white'
  }
};

export default TemplateBuilder;
