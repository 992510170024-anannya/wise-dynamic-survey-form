import PropTypes from 'prop-types';

const TONE_BY_STATUS = {
  approved: 'approved',
  reviewed: 'approved',
  success: 'approved',
  published: 'approved',
  submitted: 'submitted',
  warning: 'submitted',
  pending: 'submitted',
  draft: 'draft',
  default: 'draft',
  rejected: 'rejected',
  danger: 'rejected',
  failed: 'rejected',
};

function normalizeTone(label, tone) {
  const requestedTone = String(tone || '').trim().toLowerCase();
  const labelTone = String(label || '').trim().toLowerCase();
  return TONE_BY_STATUS[requestedTone] || TONE_BY_STATUS[labelTone] || 'draft';
}

/**
 * Renders the WISE standard status badge.
 * @param {{label:string,tone?:string}} props Component props.
 * @returns {JSX.Element}
 */
function Badge({ label, tone = 'default' }) {
  const resolvedTone = normalizeTone(label, tone);
  return (
    <span className={`badge badge-${resolvedTone}`} title={label}>
      {label}
    </span>
  );
}

Badge.propTypes = {
  label: PropTypes.string.isRequired,
  tone: PropTypes.oneOf([
    'default',
    'success',
    'warning',
    'danger',
    'approved',
    'submitted',
    'draft',
    'rejected',
    'published',
    'pending',
  ]),
};

export default Badge;