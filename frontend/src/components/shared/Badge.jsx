import PropTypes from 'prop-types';

/**
 * Renders a status badge.
 * @param {{label:string,tone?:string}} props Component props.
 * @returns {JSX.Element}
 */
function Badge({ label, tone = 'default' }) {
  return <span className={`badge badge-${tone}`}>{label}</span>;
}

Badge.propTypes = {
  label: PropTypes.string.isRequired,
  tone: PropTypes.oneOf(['default', 'success', 'warning', 'danger']),
};

export default Badge;
