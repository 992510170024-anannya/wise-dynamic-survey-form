import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import AppLayout from '../../components/layout/AppLayout.jsx';
import FieldBuilder from '../../components/forms/FieldBuilder.jsx';
import FieldRenderer from '../../components/forms/FieldRenderer.jsx';
import Badge from '../../components/shared/Badge.jsx';
import LoadingSpinner from '../../components/shared/LoadingSpinner.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';

const FIELD_TYPES_META = [
  { type: 'text', icon: 'Aa', label: 'Text', defaultLabel: 'New text field' },
  { type: 'number', icon: '#', label: 'Number', defaultLabel: 'New number field' },
  { type: 'date', icon: 'Cal', label: 'Date', defaultLabel: 'New date field' },
  { type: 'email', icon: '@', label: 'Email', defaultLabel: 'New email field' },
  { type: 'select', icon: 'v', label: 'Dropdown', defaultLabel: 'New dropdown field' },
  { type: 'radio', icon: 'o', label: 'Radio', defaultLabel: 'New radio field' },
  { type: 'checkbox', icon: '[x]', label: 'Checkbox', defaultLabel: 'New checkbox field' },
  { type: 'multi_select', icon: 'Multi', label: 'Multi Select', defaultLabel: 'New multi select field' },
  { type: 'textarea', icon: 'Para', label: 'Paragraph', defaultLabel: 'New paragraph field' },
  { type: 'file_upload', icon: 'File', label: 'File Upload', defaultLabel: 'New file upload field' },
];

const OPTION_FIELD_TYPES = ['select', 'radio', 'multi_select'];
const FORM_PAGE = { width: 760, height: 620 };
const DEFAULT_FIELD_WIDTH = 300;
const FIELD_CARD_HEIGHT = 112;

function slugify(value) {
  const slug = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

  return slug || `field_${Date.now()}`;
}

function makeTempId() {
  return `field-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function getFieldMeta(fieldType) {
  return FIELD_TYPES_META.find((meta) => meta.type === fieldType) || FIELD_TYPES_META[0];
}

function makeDefaultField(fieldType, displayOrder, position = {}) {
  const meta = getFieldMeta(fieldType);
  const x = clamp(Math.round(position.x ?? 48), 16, FORM_PAGE.width - DEFAULT_FIELD_WIDTH - 16);
  const y = clamp(Math.round(position.y ?? 86 + (displayOrder - 1) * 128), 80, FORM_PAGE.height - FIELD_CARD_HEIGHT - 16);

  return {
    tempId: makeTempId(),
    field_label: meta.defaultLabel,
    field_key: slugify(`${fieldType}_${displayOrder}`),
    field_type: fieldType,
    is_required: false,
    help_text: '',
    default_value: '',
    validation_rules: null,
    options: OPTION_FIELD_TYPES.includes(fieldType)
      ? [{ option_label: 'Option 1', option_value: 'option_1', display_order: 1 }]
      : [],
    display_order: displayOrder,
    x,
    y,
    width: DEFAULT_FIELD_WIDTH,
  };
}

function normalizeLoadedField(field, index) {
  const layout = field.validation_rules?._layout || {};
  const width = clamp(Math.round(layout.width ?? DEFAULT_FIELD_WIDTH), 240, 520);

  return {
    ...field,
    tempId: `field-${field.field_id || index}-${field.field_key || makeTempId()}`,
    field_type: field.field_type || 'text',
    validation_rules: field.validation_rules || null,
    options: Array.isArray(field.options) ? field.options : [],
    display_order: field.display_order || index + 1,
    x: clamp(Math.round(layout.x ?? 48), 16, FORM_PAGE.width - width - 16),
    y: clamp(Math.round(layout.y ?? 86 + index * 128), 80, FORM_PAGE.height - FIELD_CARD_HEIGHT - 16),
    width,
  };
}

function cleanValidationRules(field) {
  return {
    ...(field.validation_rules || {}),
    _layout: {
      x: Math.round(field.x ?? 48),
      y: Math.round(field.y ?? 92),
      width: Math.round(field.width ?? DEFAULT_FIELD_WIDTH),
    },
  };
}

function buildFieldPayload(field, index) {
  const optionPayload = OPTION_FIELD_TYPES.includes(field.field_type)
    ? (field.options || []).map((option, optionIndex) => ({
      option_label: option.option_label || `Option ${optionIndex + 1}`,
      option_value: option.option_value || slugify(option.option_label || `option_${optionIndex + 1}`),
      display_order: optionIndex + 1,
    }))
    : [];

  return {
    field_label: field.field_label || `Untitled field ${index + 1}`,
    field_key: field.field_key || slugify(field.field_label || `field_${index + 1}`),
    field_type: field.field_type,
    is_required: Boolean(field.is_required),
    help_text: field.help_text || '',
    default_value: field.default_value || '',
    validation_rules: cleanValidationRules(field),
    options: optionPayload,
    display_order: index + 1,
  };
}

function escapePdfText(value) {
  return String(value || '').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function buildPdfDocument(template, fields) {
  const pageWidth = 842;
  const pageHeight = 595;
  const margin = 36;
  const scale = Math.min((pageWidth - margin * 2) / FORM_PAGE.width, (pageHeight - margin * 2) / FORM_PAGE.height);
  const xOffset = margin;
  const yOffset = pageHeight - margin;
  const lines = [
    '0.93 0.95 0.98 rg',
    `${margin - 12} ${margin - 12} ${pageWidth - margin * 2 + 24} ${pageHeight - margin * 2 + 24} re f`,
    '0 0 0 rg',
    'BT /F1 22 Tf 48 548 Td',
    `(${escapePdfText(template.template_name || 'Untitled template')}) Tj`,
    'ET',
    '0.72 0.76 0.83 RG 1 w 48 532 746 0 l S',
  ];

  fields.forEach((field) => {
    const x = xOffset + (field.x || 0) * scale;
    const yTop = yOffset - (field.y || 0) * scale;
    const width = (field.width || DEFAULT_FIELD_WIDTH) * scale;
    const height = 76;
    const y = yTop - height;
    const label = `${field.field_label || 'Untitled field'}${field.is_required ? ' *' : ''}`;

    lines.push('1 1 1 rg', '0.72 0.76 0.83 RG 1 w', `${x.toFixed(2)} ${y.toFixed(2)} ${width.toFixed(2)} ${height} re B`);
    lines.push('0 0 0 rg', 'BT /F1 11 Tf', `${(x + 12).toFixed(2)} ${(y + height - 22).toFixed(2)} Td`, `(${escapePdfText(label)}) Tj`, 'ET');

    if (field.field_type === 'radio' || field.field_type === 'multi_select') {
      (field.options || []).slice(0, 4).forEach((option, optionIndex) => {
        const optionY = y + height - 42 - optionIndex * 13;
        lines.push('0.72 0.76 0.83 RG 1 w', `${(x + 14).toFixed(2)} ${(optionY - 3).toFixed(2)} 7 7 re S`);
        lines.push('0 0 0 rg', 'BT /F1 9 Tf', `${(x + 28).toFixed(2)} ${(optionY - 1).toFixed(2)} Td`, `(${escapePdfText(option.option_label)}) Tj`, 'ET');
      });
      return;
    }

    if (field.field_type === 'checkbox') {
      lines.push('0.72 0.76 0.83 RG 1 w', `${(x + 14).toFixed(2)} ${(y + 18).toFixed(2)} 10 10 re S`);
      lines.push('0 0 0 rg', 'BT /F1 9 Tf', `${(x + 32).toFixed(2)} ${(y + 20).toFixed(2)} Td`, `(${escapePdfText(field.help_text || 'Check to confirm')}) Tj`, 'ET');
      return;
    }

    const inputY = y + 18;
    const inputHeight = field.field_type === 'textarea' ? 34 : 22;
    lines.push('0.72 0.76 0.83 RG 1 w', `${(x + 12).toFixed(2)} ${inputY.toFixed(2)} ${(width - 24).toFixed(2)} ${inputHeight} re S`);

    if (field.field_type === 'select') {
      const optionText = field.options?.[0]?.option_label || 'Select an option';
      lines.push('0 0 0 rg', 'BT /F1 9 Tf', `${(x + 22).toFixed(2)} ${(inputY + 8).toFixed(2)} Td`, `(${escapePdfText(optionText)}) Tj`, 'ET');
      lines.push(`${(x + width - 32).toFixed(2)} ${(inputY + 13).toFixed(2)} m ${(x + width - 26).toFixed(2)} ${(inputY + 7).toFixed(2)} l ${(x + width - 20).toFixed(2)} ${(inputY + 13).toFixed(2)} l S`);
    }
  });

  const content = lines.join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return pdf;
}

function PaletteItem({ type, icon, label, onAdd }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `palette-${type}`,
    data: { fromPalette: true, fieldType: type },
  });

  return (
    <button
      ref={setNodeRef}
      type="button"
      className="palette-field-btn"
      onClick={() => onAdd(type)}
      style={{ opacity: isDragging ? 0.5 : 1 }}
      {...listeners}
      {...attributes}
    >
      <span className="palette-field-icon">{icon}</span>
      <span>{label}</span>
    </button>
  );
}

function CanvasPage({ children, onBlankClick, pageRef }) {
  const { isOver, setNodeRef } = useDroppable({ id: 'form-page-drop-zone' });

  return (
    <div
      ref={(node) => {
        setNodeRef(node);
        pageRef.current = node;
      }}
      className={`canvas-form-page ${isOver ? 'over' : ''}`}
      onClick={onBlankClick}
    >
      {children}
    </div>
  );
}

function CanvasField({ field, isSelected, onDelete, onResize, onSelect }) {
  const [resizing, setResizing] = useState(false);
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: field.tempId,
    disabled: resizing,
    data: { fromCanvas: true, fieldTempId: field.tempId },
  });

  const style = {
    left: field.x,
    top: field.y,
    width: field.width || DEFAULT_FIELD_WIDTH,
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.55 : 1,
    zIndex: isDragging || isSelected ? 4 : 1,
  };

  return (
    <article
      ref={setNodeRef}
      className={`canvas-field-card ${isSelected ? 'selected' : ''}`}
      style={style}
      onClick={(event) => {
        event.stopPropagation();
        onSelect(field.tempId);
      }}
    >
      <button type="button" className="drag-handle" aria-label="Drag field" {...attributes} {...listeners}>
        ::
      </button>
      <div className="field-preview-body">
        <label className="field-preview-label">
          <span>{field.field_label || 'Untitled field'}</span>
          {field.is_required ? <span className="required-star">*</span> : null}
        </label>
        <div className="field-renderer-preview" onClick={(event) => event.stopPropagation()} role="presentation">
          <FieldRenderer field={field} value={field.default_value || ''} onChange={() => {}} />
        </div>
      </div>
      <div className="field-actions">
        <button type="button" className="field-action-btn" onClick={(event) => { event.stopPropagation(); onSelect(field.tempId); }}>
          Edit
        </button>
        <button type="button" className="field-action-btn danger" onClick={(event) => { event.stopPropagation(); onDelete(field.tempId); }}>
          Delete
        </button>
      </div>
      <button
        type="button"
        className="resize-handle"
        aria-label="Resize field"
        onClick={(event) => event.stopPropagation()}
        onPointerDown={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onSelect(field.tempId);
          setResizing(true);

          const startX = event.clientX;
          const startWidth = field.width || DEFAULT_FIELD_WIDTH;
          const maxWidth = FORM_PAGE.width - (field.x || 0) - 16;

          function handlePointerMove(moveEvent) {
            const nextWidth = clamp(startWidth + moveEvent.clientX - startX, 220, maxWidth);
            onResize(field.tempId, nextWidth);
          }

          function handlePointerUp() {
            setResizing(false);
            window.removeEventListener('pointermove', handlePointerMove);
            window.removeEventListener('pointerup', handlePointerUp);
          }

          window.addEventListener('pointermove', handlePointerMove);
          window.addEventListener('pointerup', handlePointerUp);
        }}
      />
    </article>
  );
}

function TemplateBuilder({ editMode = false }) {
  const { api } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams();
  const pageRef = useRef(null);
  const [template, setTemplate] = useState({ template_name: 'Untitled template', description: '', status: 'DRAFT' });
  const [fields, setFields] = useState([]);
  const [selectedTempId, setSelectedTempId] = useState(null);
  const [workshops, setWorkshops] = useState([]);
  const [selectedTargets, setSelectedTargets] = useState([]);
  const [dueDate, setDueDate] = useState('');
  const [activeId, setActiveId] = useState(null);
  const [loading, setLoading] = useState(Boolean(editMode));
  const [saving, setSaving] = useState(false);
  const [saveProgress, setSaveProgress] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  useEffect(() => {
    let ignore = false;

    async function loadBuilderData() {
      setLoading(Boolean(editMode));
      setError('');

      try {
        const orgResponse = await api.get('/api/orgs');
        const orgPayload = Array.isArray(orgResponse.data) ? orgResponse.data : orgResponse.data.orgs || [];

        if (!ignore) {
          setWorkshops(orgPayload.filter((org) => org.org_type === 'WORKSHOP'));
        }

        if (editMode && id) {
          const templateResponse = await api.get(`/api/templates/${id}`);
          const loadedTemplate = templateResponse.data.template;
          const targets = loadedTemplate.targets || [];

          if (!ignore) {
            setTemplate({
              template_name: loadedTemplate.template_name || 'Untitled template',
              description: loadedTemplate.description || '',
              status: loadedTemplate.status || 'DRAFT',
            });
            setFields((loadedTemplate.fields || []).map(normalizeLoadedField));
            setSelectedTargets(targets.map((target) => target.target_org_id));
            setDueDate(targets.find((target) => target.valid_to)?.valid_to?.slice(0, 10) || '');
          }
        }
      } catch (loadError) {
        if (!ignore) {
          setError(loadError.response?.data?.message || 'Unable to load template builder data.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadBuilderData();

    return () => {
      ignore = true;
    };
  }, [api, editMode, id]);

  const selectedField = useMemo(() => fields.find((field) => field.tempId === selectedTempId) || null, [fields, selectedTempId]);
  const activePaletteMeta = FIELD_TYPES_META.find((meta) => `palette-${meta.type}` === activeId);
  const activeCanvasField = fields.find((field) => field.tempId === activeId);

  function getDropPosition(event) {
    const pageRect = pageRef.current?.getBoundingClientRect();
    const translated = event.active.rect.current.translated || event.active.rect.current.initial;

    if (!pageRect || !translated) {
      return {};
    }

    return {
      x: clamp(Math.round(translated.left - pageRect.left), 16, FORM_PAGE.width - DEFAULT_FIELD_WIDTH - 16),
      y: clamp(Math.round(translated.top - pageRect.top), 80, FORM_PAGE.height - FIELD_CARD_HEIGHT - 16),
    };
  }

  function addNewField(fieldType, position) {
    setFields((current) => {
      const nextField = makeDefaultField(fieldType, current.length + 1, position);
      setSelectedTempId(nextField.tempId);
      return [...current, nextField];
    });
  }

  function deleteField(tempId) {
    setFields((current) => current.filter((field) => field.tempId !== tempId));
    setSelectedTempId((current) => (current === tempId ? null : current));
  }

  function updateField(tempId, changes) {
    setFields((current) => current.map((field) => {
      if (field.tempId !== tempId) {
        return field;
      }

      const previousKey = slugify(field.field_label);
      const nextField = { ...field, ...changes };

      if (changes.field_label && (!field.field_key || field.field_key === previousKey)) {
        nextField.field_key = slugify(changes.field_label);
      }

      if (changes.field_type && !OPTION_FIELD_TYPES.includes(changes.field_type)) {
        nextField.options = [];
      }

      if (changes.field_type && OPTION_FIELD_TYPES.includes(changes.field_type) && (!nextField.options || nextField.options.length === 0)) {
        nextField.options = [{ option_label: 'Option 1', option_value: 'option_1', display_order: 1 }];
      }

      return nextField;
    }));
  }

  function moveField(tempId, delta) {
    setFields((current) => current.map((field) => {
      if (field.tempId !== tempId) {
        return field;
      }

      const width = field.width || DEFAULT_FIELD_WIDTH;
      return {
        ...field,
        x: clamp(Math.round((field.x || 0) + delta.x), 16, FORM_PAGE.width - width - 16),
        y: clamp(Math.round((field.y || 0) + delta.y), 80, FORM_PAGE.height - FIELD_CARD_HEIGHT - 16),
      };
    }));
  }

  function resizeField(tempId, width) {
    setFields((current) => current.map((field) => {
      if (field.tempId !== tempId) {
        return field;
      }

      return {
        ...field,
        width: clamp(Math.round(width), 220, FORM_PAGE.width - (field.x || 0) - 16),
      };
    }));
  }

  function handleDragEnd(event) {
    const { active, over, delta } = event;
    setActiveId(null);

    if (active.data.current?.fromPalette) {
      if (!over || over.id !== 'form-page-drop-zone') {
        return;
      }

      addNewField(active.data.current.fieldType, getDropPosition(event));
      return;
    }

    if (active.data.current?.fromCanvas) {
      moveField(active.data.current.fieldTempId, delta);
    }
  }

  function toggleTarget(orgId, checked) {
    setSelectedTargets((current) => (checked ? [...new Set([...current, orgId])] : current.filter((item) => item !== orgId)));
  }

  function downloadPdf() {
    const pdf = buildPdfDocument(template, fields);
    const blob = new Blob([pdf], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${slugify(template.template_name || 'template')}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  async function saveTemplate(shouldPublish = false) {
    if (!template.template_name.trim()) {
      setError('Template name is required.');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const orderedFields = [...fields].sort((a, b) => (a.y - b.y) || (a.x - b.x));
      const fieldPayloads = orderedFields.map(buildFieldPayload);
      let templateId = id;

      if (editMode && id) {
        setSaveProgress('Updating template...');
        await api.put(`/api/templates/${id}`, {
          template_name: template.template_name.trim(),
          description: template.description || '',
          fields: fieldPayloads,
        });
      } else {
        setSaveProgress('Saving template...');
        const templateResponse = await api.post('/api/templates', {
          template_name: template.template_name.trim(),
          description: template.description || '',
          status: 'DRAFT',
        });
        templateId = templateResponse.data.template.template_id;

        for (let index = 0; index < fieldPayloads.length; index += 1) {
          setSaveProgress(`Saving template... (${index + 1}/${fieldPayloads.length} fields)`);
          await api.post(`/api/templates/${templateId}/fields`, fieldPayloads[index]);
        }
      }

      if (selectedTargets.length > 0) {
        setSaveProgress('Assigning workshops...');
        await api.post(`/api/templates/${templateId}/targets`, {
          target_org_ids: selectedTargets,
          due_date: dueDate || null,
          valid_to: dueDate || null,
          replace_existing: true,
        });
      }

      if (shouldPublish) {
        setSaveProgress('Publishing template...');
        await api.patch(`/api/templates/${templateId}/publish`);
      }

      setTemplate((current) => ({ ...current, status: shouldPublish ? 'PUBLISHED' : current.status || 'DRAFT' }));
      setSuccess(shouldPublish ? 'Template published successfully.' : 'Draft saved successfully.');
      setSaveProgress('');
      window.setTimeout(() => navigate('/templates'), 450);
    } catch (saveError) {
      setError(saveError.response?.data?.message || saveError.response?.data?.error?.message || 'Unable to save template. Please review the fields and try again.');
      setSaveProgress('');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <AppLayout>
        <div className="template-builder-loading"><LoadingSpinner /></div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <style>{`
        .template-builder-shell {
          --builder-bg-page: var(--color-bg-page, var(--surface-2));
          --builder-bg-card: var(--color-bg-card, var(--card-bg));
          --builder-border: var(--color-border, var(--border));
          --builder-text-primary: var(--color-text-primary, var(--text-primary));
          --builder-text-secondary: var(--color-text-secondary, var(--text-secondary));
          --builder-accent: var(--loco-accent);
          display: grid;
          grid-template-columns: 190px minmax(0, 1fr) 300px;
          grid-template-rows: 56px minmax(0, 1fr);
          height: calc(100vh - 112px);
          min-height: 650px;
          overflow: hidden;
          border: 1px solid var(--builder-border);
          border-radius: var(--radius-lg);
          background: var(--builder-bg-page);
          box-shadow: var(--shadow-sm);
          position: relative;
        }
        .builder-topbar { grid-column: 1 / -1; display: flex; align-items: center; gap: 10px; min-width: 0; padding: 0 10px; background: var(--builder-bg-card); border-bottom: 1px solid var(--builder-border); }
        .builder-back-btn, .draft-btn, .save-btn, .pdf-btn, .field-action-btn { border-radius: var(--radius-sm); cursor: pointer; font-weight: 700; }
        .builder-back-btn { border: 1px solid var(--builder-border); background: var(--builder-bg-page); color: var(--builder-text-primary); padding: 7px 10px; }
        .builder-title { margin: 0; font-size: 1rem; color: var(--builder-text-primary); white-space: nowrap; }
        .builder-topbar-spacer { flex: 1; }
        .builder-topbar-actions { display: flex; align-items: center; gap: 5px; flex-wrap: nowrap; justify-content: flex-end; min-width: 0; }
        .draft-btn, .pdf-btn { padding: 7px 8px; border: 1px solid var(--builder-border); background: transparent; color: var(--builder-text-primary); font-size: 12px; white-space: nowrap; }
        .save-btn { padding: 7px 10px; border: none; background: var(--builder-accent); color: var(--surface-1); font-size: 12px; white-space: nowrap; }
        .draft-btn:disabled, .save-btn:disabled, .pdf-btn:disabled { cursor: not-allowed; opacity: 0.6; }
        .save-progress { font-size: 12px; color: var(--builder-text-secondary); padding: 4px 10px; background: var(--builder-bg-page); border: 1px solid var(--builder-border); border-radius: var(--radius-sm); }
        .palette-panel { background: var(--builder-bg-card); border-right: 1px solid var(--builder-border); overflow-y: auto; padding: 10px 8px; }
        .panel-kicker, .settings-panel-title { margin: 0 0 12px; color: var(--builder-text-secondary); font-size: 12px; font-weight: 800; letter-spacing: 0.04em; text-transform: uppercase; }
        .palette-field-btn { display: flex; align-items: center; gap: 8px; width: 100%; padding: 7px 9px; margin-bottom: 6px; border-radius: var(--radius-sm); border: 1px solid var(--builder-border); background: var(--builder-bg-page); cursor: grab; font-size: 12px; color: var(--builder-text-primary); text-align: left; }
        .palette-field-btn:hover { background: var(--builder-bg-card); border-color: var(--builder-accent); }
        .palette-field-btn:active { cursor: grabbing; }
        .palette-field-icon { display: inline-grid; place-items: center; width: 30px; min-width: 30px; height: 26px; border-radius: var(--radius-sm); background: color-mix(in srgb, var(--builder-accent) 14%, transparent); color: var(--builder-text-primary); font-size: 11px; font-weight: 900; }
        .palette-hint { margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--builder-border); color: var(--builder-text-secondary); font-size: 12px; }
        .canvas-panel { background: var(--builder-bg-page); overflow: auto; padding: 16px 18px; }
        .canvas-form-page { position: relative; width: ${FORM_PAGE.width}px; max-width: 100%; height: ${FORM_PAGE.height}px; margin: 0 auto; background: var(--builder-bg-card); border: 1px solid var(--builder-border); border-radius: 10px; box-shadow: var(--shadow-sm); }
        .canvas-form-page.over { box-shadow: 0 0 0 4px color-mix(in srgb, var(--builder-accent) 16%, transparent); }
        .canvas-form-title { position: absolute; left: 32px; top: 24px; width: calc(100% - 64px); font-size: 19px; font-weight: 700; color: var(--builder-text-primary); border: none; border-bottom: 2px solid var(--builder-border); border-radius: 0; background: transparent; padding: 7px 0; outline: none; }
        .canvas-form-title:focus { box-shadow: none; border-color: var(--builder-accent); }
        .page-empty-hint { position: absolute; inset: auto 48px 24px; border: 2px dashed var(--builder-border); border-radius: 8px; padding: 18px; text-align: center; color: var(--builder-text-secondary); font-size: 13px; pointer-events: none; }
        .canvas-field-card { position: absolute; display: flex; align-items: flex-start; gap: 8px; min-height: 94px; background: var(--builder-bg-card); border: 1px solid var(--builder-border); border-radius: 8px; padding: 10px; cursor: pointer; transition: border-color 0.15s ease, box-shadow 0.15s ease; }
        .canvas-field-card:hover, .canvas-field-card.selected { border-color: var(--builder-accent); }
        .canvas-field-card.selected { box-shadow: 0 0 0 3px color-mix(in srgb, var(--builder-accent) 18%, transparent); }
        .drag-handle { color: var(--builder-text-secondary); cursor: grab; padding: 2px 4px; font-size: 16px; line-height: 1; flex-shrink: 0; margin-top: 2px; border: none; background: transparent; }
        .drag-handle:active { cursor: grabbing; }
        .field-preview-body { flex: 1; min-width: 0; }
        .field-preview-label { font-size: 12px; font-weight: 700; color: var(--builder-text-primary); margin-bottom: 6px; display: flex; align-items: center; gap: 4px; }
        .required-star { color: var(--builder-accent); }
        .field-renderer-preview select { cursor: pointer; }
        .field-renderer-preview input, .field-renderer-preview select, .field-renderer-preview textarea { padding: 0.48rem 0.62rem; min-height: 38px; }
        .field-renderer-preview .choice-list { gap: 0.35rem; }
        .field-renderer-preview .choice-item { padding: 0.4rem; background: transparent; }
        .field-actions { display: grid; gap: 2px; flex-shrink: 0; }
        .field-action-btn { background: transparent; border: none; color: var(--builder-text-secondary); font-size: 11px; padding: 3px 5px; }
        .field-action-btn:hover { background: var(--builder-bg-page); color: var(--builder-text-primary); }
        .field-action-btn.danger:hover { color: var(--builder-accent); }
        .resize-handle { position: absolute; right: 4px; bottom: 4px; width: 15px; height: 15px; border: none; background: transparent; cursor: ew-resize; padding: 0; }
        .resize-handle::before { content: ''; position: absolute; right: 2px; bottom: 2px; width: 9px; height: 9px; border-right: 2px solid var(--builder-text-secondary); border-bottom: 2px solid var(--builder-text-secondary); opacity: 0.72; }
        .resize-handle:hover::before { border-color: var(--builder-accent); opacity: 1; }
        .settings-panel { background: var(--builder-bg-card); border-left: 1px solid var(--builder-border); overflow-y: auto; padding: 14px; min-width: 0; }
        .settings-stack, .template-detail-form, .workshop-list, .position-grid { display: grid; gap: 12px; }
        .position-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        .status-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
        .workshop-list { max-height: 260px; overflow: auto; padding-right: 4px; }
        .workshop-checkbox-row { display: flex; align-items: center; gap: 8px; padding: 8px 0; font-size: 13px; color: var(--builder-text-primary); border-bottom: 1px solid var(--builder-border); }
        .workshop-checkbox-row input { width: auto; }
        .workshop-all-row { position: sticky; top: 0; z-index: 1; margin-bottom: 4px; background: var(--builder-bg-card); font-weight: 800; }
        .workshop-code { color: var(--builder-text-secondary); font-size: 12px; }
        .remove-field-btn { width: 100%; padding: 9px 12px; border: 1px solid var(--builder-accent); border-radius: var(--radius-sm); background: transparent; color: var(--builder-accent); font-weight: 800; cursor: pointer; }
        .builder-alert { position: absolute; top: 56px; left: 0; right: 0; z-index: 10; padding: 10px 16px; font-size: 13px; font-weight: 700; border-bottom: 1px solid var(--builder-border); }
        .builder-alert.error { color: var(--builder-accent); background: color-mix(in srgb, var(--builder-accent) 10%, var(--builder-bg-card)); }
        .builder-toast { position: fixed; right: 24px; bottom: 24px; z-index: 20; color: var(--surface-1); background: var(--loco-green); padding: 10px 14px; border-radius: var(--radius-sm); box-shadow: var(--shadow-md); font-size: 13px; font-weight: 800; }
        .drag-overlay-pill { background: var(--builder-accent); color: var(--surface-1); padding: 6px 14px; border-radius: 999px; font-size: 12px; font-weight: 800; box-shadow: var(--shadow-md); white-space: nowrap; }
        .template-builder-loading { min-height: 420px; display: grid; place-items: center; }
        @media (max-width: 1180px) { .template-builder-shell { grid-template-columns: 190px minmax(620px, 1fr) 300px; } .canvas-panel { padding: 20px; } }
        @media (max-width: 920px) { .template-builder-shell { height: auto; min-height: 0; overflow: visible; grid-template-columns: 1fr; grid-template-rows: auto; } .builder-topbar, .builder-alert { grid-column: auto; } .palette-panel, .settings-panel, .canvas-panel { border: none; border-bottom: 1px solid var(--builder-border); max-height: none; } }
      `}</style>

      <DndContext
        sensors={sensors}
        collisionDetection={pointerWithin}
        onDragStart={(event) => setActiveId(event.active.id)}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActiveId(null)}
      >
        <div className="template-builder-shell">
          <header className="builder-topbar">
            <button type="button" className="builder-back-btn" onClick={() => navigate('/templates')}>Back</button>
            <h1 className="builder-title">Template Builder</h1>
            <div className="builder-topbar-spacer" />
            <div className="builder-topbar-actions">
              {saveProgress ? <span className="save-progress">{saveProgress}</span> : null}
              <button type="button" className="pdf-btn" onClick={downloadPdf} disabled={fields.length === 0}>PDF</button>
              <button type="button" className="draft-btn" disabled={saving} onClick={() => saveTemplate(false)}>Draft</button>
              <button type="button" className="save-btn" disabled={saving} onClick={() => saveTemplate(true)}>Publish</button>
            </div>
          </header>

          {error ? <div className="builder-alert error">{error}</div> : null}

          <aside className="palette-panel">
            <p className="panel-kicker">Field Palette</p>
            {FIELD_TYPES_META.map((meta) => <PaletteItem key={meta.type} type={meta.type} icon={meta.icon} label={meta.label} onAdd={addNewField} />)}
            <p className="palette-hint">Drag a field type onto the page, then drag its handle to place it anywhere.</p>
          </aside>

          <main className="canvas-panel">
            <CanvasPage
              pageRef={pageRef}
              onBlankClick={(event) => {
                if (!event.target.closest('.canvas-field-card') && !event.target.closest('.canvas-form-title')) {
                  setSelectedTempId(null);
                }
              }}
            >
              <input className="canvas-form-title" aria-label="Template name" value={template.template_name} onChange={(event) => setTemplate((current) => ({ ...current, template_name: event.target.value }))} />
              {fields.map((field) => (
                <CanvasField
                  key={field.tempId}
                  field={field}
                  isSelected={selectedTempId === field.tempId}
                  onSelect={setSelectedTempId}
                  onDelete={deleteField}
                  onResize={resizeField}
                />
              ))}
              {fields.length === 0 ? <div className="page-empty-hint">Drop fields anywhere on this page</div> : null}
            </CanvasPage>
          </main>

          <aside className="settings-panel">
            {selectedField ? (
              <div className="settings-stack">
                <p className="settings-panel-title">Field Settings</p>
                <FieldBuilder field={selectedField} onChange={(nextField) => updateField(selectedField.tempId, nextField)} />
                <div className="position-grid">
                  <label>Left<input type="number" value={selectedField.x} onChange={(event) => updateField(selectedField.tempId, { x: Number(event.target.value) })} /></label>
                  <label>Top<input type="number" value={selectedField.y} onChange={(event) => updateField(selectedField.tempId, { y: Number(event.target.value) })} /></label>
                  <label>Width<input type="number" value={selectedField.width} onChange={(event) => updateField(selectedField.tempId, { width: clamp(Number(event.target.value), 220, FORM_PAGE.width - (selectedField.x || 0) - 16) })} /></label>
                </div>
                <button type="button" className="remove-field-btn" onClick={() => deleteField(selectedField.tempId)}>Remove field</button>
              </div>
            ) : (
              <div className="settings-stack">
                <section className="template-detail-form">
                  <p className="settings-panel-title">Template Details</p>
                  <label>Template name<input value={template.template_name} onChange={(event) => setTemplate((current) => ({ ...current, template_name: event.target.value }))} /></label>
                  <label>Description<textarea value={template.description || ''} onChange={(event) => setTemplate((current) => ({ ...current, description: event.target.value }))} /></label>
                  <div className="status-row"><span className="settings-panel-title">Status</span><Badge label={template.status || 'DRAFT'} tone={template.status === 'PUBLISHED' ? 'success' : 'warning'} /></div>
                </section>
                <section className="settings-stack">
                  <p className="settings-panel-title">Assign to Workshops</p>
                  <div className="workshop-list">
                    {workshops.length === 0 ? <p>No workshops available.</p> : (
                      <>
                        <label className="workshop-checkbox-row workshop-all-row">
                          <input
                            type="checkbox"
                            checked={selectedTargets.length === workshops.length}
                            onChange={(event) => {
                              setSelectedTargets(event.target.checked ? workshops.map((workshop) => workshop.org_id) : []);
                            }}
                          />
                          <span>All workshops<span className="workshop-code"> ({workshops.length})</span></span>
                        </label>
                        {workshops.map((workshop) => (
                          <label key={workshop.org_id} className="workshop-checkbox-row">
                            <input type="checkbox" checked={selectedTargets.includes(workshop.org_id)} onChange={(event) => toggleTarget(workshop.org_id, event.target.checked)} />
                            <span>{workshop.org_desc || workshop.org_code}<span className="workshop-code"> ({workshop.org_code})</span></span>
                          </label>
                        ))}
                      </>
                    )}
                  </div>
                  <label>Due date<input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} /></label>
                </section>
              </div>
            )}
          </aside>
        </div>

        <DragOverlay>
          {activePaletteMeta ? <div className="drag-overlay-pill">{activePaletteMeta.label}</div> : activeCanvasField ? <div className="drag-overlay-pill">Moving {activeCanvasField.field_label || 'field'}</div> : null}
        </DragOverlay>
      </DndContext>

      {success ? <div className="builder-toast">{success}</div> : null}
    </AppLayout>
  );
}

export default TemplateBuilder;
