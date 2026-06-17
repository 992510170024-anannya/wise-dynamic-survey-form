import PropTypes from 'prop-types';

/**
 * Renders a page title block with the track-line motif.
 * @param {object} props Component props.
 * @returns {JSX.Element}
 */
function PageHeader({ title, subtitle, actions = null }) {
  return (
    <div className="page-header">
      <div>
        <span className="track-lines" />
        <h1>{title}</h1>
        <p className="page-subtitle">{subtitle}</p>
      </div>
      {actions ? <div className="page-actions">{actions}</div> : null}
    </div>
  );
}

PageHeader.propTypes = {
  actions: PropTypes.node,
  subtitle: PropTypes.string.isRequired,
  title: PropTypes.string.isRequired,
};

export default PageHeader;
