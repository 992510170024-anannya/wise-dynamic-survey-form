import { useLanguage } from '../../contexts/LanguageContext.jsx';

function FieldRenderer({ field, value, onChange }) {
  const { t } = useLanguage();

  if (field.field_type === 'email') {
    return <input type="email" value={value || ''} onChange={(event) => onChange(event.target.value)} placeholder={field.help_text || t('fieldRenderer.defaultEmailPlaceholder')} />;
  }

  if (field.field_type === 'textarea') {
    return <textarea value={value || ''} onChange={(event) => onChange(event.target.value)} placeholder={field.help_text || ''} />;
  }

  if (field.field_type === 'number') {
    return <input type="number" min={field.validation_rules?.min ?? ''} max={field.validation_rules?.max ?? ''} value={value || ''} onChange={(event) => onChange(event.target.value)} />;
  }

  if (field.field_type === 'date') {
    return <input type="date" value={value || ''} onChange={(event) => onChange(event.target.value)} />;
  }

  if (field.field_type === 'select') {
    return (
      <select value={value || ''} onChange={(event) => onChange(event.target.value)}>
        <option value="">{t('fieldRenderer.selectPlaceholder')}</option>
        {(field.options || []).map((option) => <option key={option.option_value} value={option.option_value}>{option.option_label}</option>)}
      </select>
    );
  }

  if (field.field_type === 'radio') {
    return (
      <fieldset className="choice-list">
        {(field.options || []).map((option) => (
          <label key={option.option_value} className="choice-item">
            <input type="radio" checked={value === option.option_value} onChange={() => onChange(option.option_value)} />
            <span>{option.option_label}</span>
          </label>
        ))}
      </fieldset>
    );
  }

  if (field.field_type === 'checkbox') {
    return (
      <label className="choice-item">
        <input type="checkbox" checked={value === true || value === 'true'} onChange={(event) => onChange(event.target.checked)} />
        <span>{field.help_text || t('fieldRenderer.checkboxLabel')}</span>
      </label>
    );
  }

  if (field.field_type === 'multi_select') {
    const selectedValues = Array.isArray(value) ? value : [];
    return (
      <div className="choice-list">
        {(field.options || []).map((option) => {
          const checked = selectedValues.includes(option.option_value);
          return (
            <label key={option.option_value} className="choice-item">
              <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked ? [...selectedValues, option.option_value] : selectedValues.filter((item) => item !== option.option_value))} />
              <span>{option.option_label}</span>
            </label>
          );
        })}
      </div>
    );
  }

  if (field.field_type === 'file_upload') {
    return (
      <input
        type="file"
        onChange={(event) => {
          const file = event.target.files?.[0];
          onChange(file ? file.name : '');
        }}
      />
    );
  }

  return <input type="text" value={value || ''} onChange={(event) => onChange(event.target.value)} placeholder={field.help_text || ''} />;
}

export default FieldRenderer;
