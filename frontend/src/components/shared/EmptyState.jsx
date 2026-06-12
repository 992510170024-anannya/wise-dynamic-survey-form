import PropTypes from 'prop-types';

/**
 * Renders the shared empty-state treatment.
 * @param {{title:string,message:string}} props Component props.
 * @returns {JSX.Element}
 */
function EmptyState({ title, message }) {
  return (
    <div className="empty-state card">
      <svg className="empty-track-svg" viewBox="0 0 160 90" aria-hidden="true">
        <path d="M25 18h110" />
        <path d="M20 34h120" />
        <path d="M35 50h90" />
        <path d="M42 66h76" />
        <circle cx="58" cy="74" r="7" />
        <circle cx="102" cy="74" r="7" />
      </svg>
      <h3>{title}</h3>
      <p>{message}</p>
    </div>
  );
}

EmptyState.propTypes = {
  message: PropTypes.string.isRequired,
  title: PropTypes.string.isRequired,
};

export default EmptyState;
