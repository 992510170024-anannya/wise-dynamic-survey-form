import Button from '../shared/Button.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';

function FieldBuilder({ field, onChange }) {
  const { t } = useLanguage();
  const options = field.options || [];
  const optionFields = ['select', 'radio', 'multi_select'];
  const showLengthRules = ['text', 'textarea'].includes(field.field_type);
  const showNumericRules = field.field_type === 'number';

  return (
    <div className="field-builder">
      <label>
        {t('fieldBuilder.fieldLabel')}
        <input value={field.field_label} onChange={(event) => onChange({ ...field, field_label: event.target.value })} />
      </label>
      <label>
        {t('fieldBuilder.fieldKey')}
        <input value={field.field_key} onChange={(event) => onChange({ ...field, field_key: event.target.value })} />
      </label>
      <label>
        {t('fieldBuilder.type')}
        <select value={field.field_type} onChange={(event) => onChange({ ...field, field_type: event.target.value, options: optionFields.includes(event.target.value) ? field.options || [] : [] })}>
          <option value="text">{t('ui.shortText')}</option>
          <option value="textarea">{t('ui.paragraph')}</option>
          <option value="number">{t('ui.templateBuilderNumber')}</option>
          <option value="email">{t('ui.templateBuilderEmail')}</option>
          <option value="date">{t('ui.templateBuilderDate')}</option>
          <option value="radio">{t('ui.multipleChoice')}</option>
          <option value="checkbox">{t('ui.templateBuilderCheckbox')}</option>
          <option value="multi_select">{t('ui.templateBuilderMultiSelect')}</option>
          <option value="file_upload">{t('ui.templateBuilderFileUpload')}</option>
        </select>
      </label>
      <label className="checkbox-row">
        <input type="checkbox" checked={field.is_required} onChange={(event) => onChange({ ...field, is_required: event.target.checked })} />
        <span>{t('fieldBuilder.required')}</span>
      </label>
      <label>
        {t('fieldBuilder.placeholderHelp')}
        <input value={field.help_text || ''} onChange={(event) => onChange({ ...field, help_text: event.target.value })} />
      </label>
      <label>
        {t('fieldBuilder.defaultValue')}
        <input value={field.default_value || ''} onChange={(event) => onChange({ ...field, default_value: event.target.value })} />
      </label>
      <div className="field-grid">
        {showNumericRules ? (
          <>
            <label>
              {t('fieldBuilder.min')}
              <input type="number" value={field.validation_rules?.min ?? ''} onChange={(event) => onChange({ ...field, validation_rules: { ...field.validation_rules, min: event.target.value ? Number(event.target.value) : null } })} />
            </label>
            <label>
              {t('fieldBuilder.max')}
              <input type="number" value={field.validation_rules?.max ?? ''} onChange={(event) => onChange({ ...field, validation_rules: { ...field.validation_rules, max: event.target.value ? Number(event.target.value) : null } })} />
            </label>
          </>
        ) : null}
        {showLengthRules ? (
          <>
            <label>
              {t('fieldBuilder.minLength')}
              <input type="number" value={field.validation_rules?.minLength ?? ''} onChange={(event) => onChange({ ...field, validation_rules: { ...field.validation_rules, minLength: event.target.value ? Number(event.target.value) : null } })} />
            </label>
            <label>
              {t('fieldBuilder.maxLength')}
              <input type="number" value={field.validation_rules?.maxLength ?? ''} onChange={(event) => onChange({ ...field, validation_rules: { ...field.validation_rules, maxLength: event.target.value ? Number(event.target.value) : null } })} />
            </label>
          </>
        ) : null}
      </div>
      {optionFields.includes(field.field_type) ? (
        <div className="option-editor">
          <div className="section-title-row">
            <h3>{t('fieldBuilder.options')}</h3>
            <Button variant="secondary" onClick={() => onChange({ ...field, options: [...options, { option_label: '', option_value: '', display_order: options.length + 1 }] })}>{t('fieldBuilder.addOption')}</Button>
          </div>
          {options.map((option, index) => (
            <div key={`${option.option_value}-${index}`} className="option-row">
              <input placeholder={t('fieldBuilder.optionLabel')} value={option.option_label} onChange={(event) => {
                const nextOptions = [...options];
                nextOptions[index] = { ...option, option_label: event.target.value };
                onChange({ ...field, options: nextOptions });
              }} />
              <input placeholder={t('fieldBuilder.optionValue')} value={option.option_value} onChange={(event) => {
                const nextOptions = [...options];
                nextOptions[index] = { ...option, option_value: event.target.value };
                onChange({ ...field, options: nextOptions });
              }} />
              <button type="button" className="icon-button" onClick={() => onChange({ ...field, options: options.filter((_, optionIndex) => optionIndex !== index) })}>x</button>
            </div>
          ))}
        </div>
      ) : null}
      {optionFields.includes(field.field_type) && options.length === 0 ? (
        <p className="field-card-rules">{t('fieldBuilder.addChoices')}</p>
      ) : (
        <p className="field-card-rules">{t('fieldBuilder.fieldChanges')}</p>
      )}
    </div>
  );
}

export default FieldBuilder;
