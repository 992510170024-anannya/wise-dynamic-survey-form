import Button from '../shared/Button.jsx';

const OPTION_FIELD_TYPES = ['select', 'radio', 'multi_select'];

function slugify(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || `option_${Date.now()}`;
}

function FieldBuilder({ field, onChange }) {
  const options = field.options || [];
  const showLengthRules = ['text', 'textarea'].includes(field.field_type);
  const showNumericRules = field.field_type === 'number';

  function updateOption(index, changes) {
    const nextOptions = [...options];
    const currentOption = options[index];
    const shouldSyncValue = changes.option_label
      && (!currentOption.option_value || currentOption.option_value === slugify(currentOption.option_label));

    nextOptions[index] = {
      ...currentOption,
      ...changes,
      option_value: shouldSyncValue ? slugify(changes.option_label) : changes.option_value ?? currentOption.option_value,
    };
    onChange({ ...field, options: nextOptions });
  }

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
      {OPTION_FIELD_TYPES.includes(field.field_type) ? (
        <div className="option-editor">
          <div className="section-title-row">
            <h3>Options</h3>
            <Button
              variant="secondary"
              onClick={() => {
                const optionNumber = options.length + 1;
                onChange({
                  ...field,
                  options: [
                    ...options,
                    {
                      option_label: `Option ${optionNumber}`,
                      option_value: `option_${optionNumber}`,
                      display_order: optionNumber,
                    },
                  ],
                });
              }}
            >
              Add Option
            </Button>
          </div>
          {options.map((option, index) => (
            <div key={`option-${index}`} className="option-row">
              <input placeholder="Label" value={option.option_label} onChange={(event) => updateOption(index, { option_label: event.target.value })} />
              <input placeholder="Value" value={option.option_value} onChange={(event) => updateOption(index, { option_value: event.target.value })} />
              <button type="button" className="icon-button" onClick={() => onChange({ ...field, options: options.filter((_, optionIndex) => optionIndex !== index) })}>x</button>
            </div>
          ))}
        </div>
      ) : null}
      {OPTION_FIELD_TYPES.includes(field.field_type) && options.length === 0 ? (
        <p className="field-card-rules">Add choices here. Field updates are saved automatically in the form draft.</p>
      ) : (
        <p className="field-card-rules">Field changes are applied instantly to the current template draft.</p>
      )}
    </div>
  );
}

export default FieldBuilder;
