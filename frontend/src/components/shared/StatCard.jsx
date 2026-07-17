import PropTypes from 'prop-types';

function StatIcon({ type }) {
  if (type === 'submissions') {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M17 12h30a5 5 0 0 1 5 5v30a5 5 0 0 1-5 5H17a5 5 0 0 1-5-5V17a5 5 0 0 1 5-5Z" />
        <path d="M23 26h18M23 36h18M23 46h11" />
        <path d="M22 18h20" />
      </svg>
    );
  }

  if (type === 'workshops') {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M10 31 32 16l22 15v23H10V31Z" />
        <path d="M22 54V38h20v16" />
        <path d="M19 28h26" />
        <circle cx="32" cy="28" r="5" />
      </svg>
    );
  }

  if (type === 'active') {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M32 8v10M32 46v10M8 32h10M46 32h10" />
        <circle cx="32" cy="32" r="15" />
        <path d="M25 32l5 5 10-12" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M18 10h24l8 8v36H18V10Z" />
      <path d="M42 10v10h8" />
      <path d="M25 30h18M25 39h18M25 48h10" />
    </svg>
  );
}

function StatCard({ label, value, description, tone = 'templates', icon = 'templates' }) {
  return (
    <article className={`stat-card stat-card-${tone}`}>
      <div className="stat-card-content">
        <span className="stat-card-label">{label}</span>
        <strong className="stat-card-value">{value}</strong>
        <p className="stat-card-desc">{description}</p>
      </div>
      <span className="stat-card-watermark">
        <StatIcon type={icon} />
      </span>
    </article>
  );
}

StatIcon.propTypes = {
  type: PropTypes.oneOf(['templates', 'submissions', 'workshops', 'active']).isRequired,
};

StatCard.propTypes = {
  description: PropTypes.string.isRequired,
  icon: PropTypes.oneOf(['templates', 'submissions', 'workshops', 'active']),
  label: PropTypes.string.isRequired,
  tone: PropTypes.oneOf(['templates', 'submissions', 'workshops', 'active']),
  value: PropTypes.node.isRequired,
};

export default StatCard;