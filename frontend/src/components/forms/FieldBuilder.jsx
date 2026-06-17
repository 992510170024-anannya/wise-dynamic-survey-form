import Button from '../shared/Button.jsx';

function FieldBuilder({ field, onChange }) {
  const options = field.options || [];
  const optionFields = ['select', 'radio', 'multi_select'];
  const showLengthRules = ['text', 'textarea'].includes(field.field_type);
  const showNumericRules = field.field_type === 'number';

  return (
    <div className="field-builder">
      <label>
        Field label
        <input value={field.field_label} onChange={(event) => onChange({ ...field, field_label: event.target.value })} />
      </label>
      <label>
        Field key
        <input value={field.field_key} onChange={(event) => onChange({ ...field, field_key: event.target.value })} />
      </label>
      <label>
        Type
        <select value={field.field_type} onChange={(event) => onChange({ ...field, field_type: event.target.value, options: optionFields.includes(event.target.value) ? field.options || [] : [] })}>
          <option value="text">Short Text</option>
          <option value="textarea">Paragraph</option>
          <option value="number">Number</option>
          <option value="email">Email</option>
          <option value="date">Date</option>
          <option value="radio">Multiple Choice</option>
          <option value="checkbox">Checkbox</option>
          <option value="multi_select">Multi Select</option>
          <option value="file_upload">File Upload</option>
        </select>
      </label>
      <label className="checkbox-row">
        <input type="checkbox" checked={field.is_required} onChange={(event) => onChange({ ...field, is_required: event.target.checked })} />
        <span>Required</span>
      </label>
      <label>
        Placeholder / help text
        <input value={field.help_text || ''} onChange={(event) => onChange({ ...field, help_text: event.target.value })} />
      </label>
      <label>
        Default value
        <input value={field.default_value || ''} onChange={(event) => onChange({ ...field, default_value: event.target.value })} />
      </label>
      <div className="field-grid">
        {showNumericRules ? (
          <>
            <label>
              Min
              <input type="number" value={field.validation_rules?.min ?? ''} onChange={(event) => onChange({ ...field, validation_rules: { ...field.validation_rules, min: event.target.value ? Number(event.target.value) : null } })} />
            </label>
            <label>
              Max
              <input type="number" value={field.validation_rules?.max ?? ''} onChange={(event) => onChange({ ...field, validation_rules: { ...field.validation_rules, max: event.target.value ? Number(event.target.value) : null } })} />
            </label>
          </>
        ) : null}
        {showLengthRules ? (
          <>
            <label>
              Min length
              <input type="number" value={field.validation_rules?.minLength ?? ''} onChange={(event) => onChange({ ...field, validation_rules: { ...field.validation_rules, minLength: event.target.value ? Number(event.target.value) : null } })} />
            </label>
            <label>
              Max length
              <input type="number" value={field.validation_rules?.maxLength ?? ''} onChange={(event) => onChange({ ...field, validation_rules: { ...field.validation_rules, maxLength: event.target.value ? Number(event.target.value) : null } })} />
            </label>
          </>
        ) : null}
      </div>
      {optionFields.includes(field.field_type) ? (
        <div className="option-editor">
          <div className="section-title-row">
            <h3>Options</h3>
            <Button variant="secondary" onClick={() => onChange({ ...field, options: [...options, { option_label: '', option_value: '', display_order: options.length + 1 }] })}>Add Option</Button>
          </div>
          {options.map((option, index) => (
            <div key={`${option.option_value}-${index}`} className="option-row">
              <input placeholder="Label" value={option.option_label} onChange={(event) => {
                const nextOptions = [...options];
                nextOptions[index] = { ...option, option_label: event.target.value };
                onChange({ ...field, options: nextOptions });
              }} />
              <input placeholder="Value" value={option.option_value} onChange={(event) => {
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
        <p className="field-card-rules">Add choices here. Field updates are saved automatically in the form draft.</p>
      ) : (
        <p className="field-card-rules">Field changes are applied instantly to the current template draft.</p>
      )}
    </div>
  );
}

export default FieldBuilder;
