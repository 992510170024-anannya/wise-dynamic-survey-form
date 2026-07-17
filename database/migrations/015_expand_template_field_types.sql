ALTER TABLE template_field
DROP CONSTRAINT IF EXISTS chk_template_field_type;

ALTER TABLE template_field
ADD CONSTRAINT chk_template_field_type
CHECK (
  field_type IN (
    'text',
    'number',
    'date',
    'select',
    'radio',
    'multi_select',
    'textarea',
    'email',
    'checkbox',
    'file_upload'
  )
);
