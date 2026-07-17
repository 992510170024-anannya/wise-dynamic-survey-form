const ICON_MAP = {
  text: 'Tx',
  number: '#',
  date: 'Dt',
  email: '@',
  select: 'V',
  radio: 'O',
  checkbox: '[]',
  multi_select: 'MS',
  textarea: 'Ta',
  file_upload: 'Up',
};

function FieldTypeIcon({ type }) {
  return <span className="field-type-icon">{ICON_MAP[type] || 'F'}</span>;
}

export default FieldTypeIcon;
