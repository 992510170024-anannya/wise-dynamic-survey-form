import PropTypes from 'prop-types';

/**
 * Renders a themed button with a small variant API.
 * @param {object} props Component props.
 * @returns {JSX.Element}
 */
function Button({ children, className = '', type = 'button', variant = 'primary', ...rest }) {
  return (
    <button type={type} className={`button button-${variant} ${className}`.trim()} {...rest}>
      {children}
    </button>
  );
}

Button.propTypes = {
  children: PropTypes.node.isRequired,
  className: PropTypes.string,
  type: PropTypes.oneOf(['button', 'submit', 'reset']),
  variant: PropTypes.oneOf(['primary', 'secondary', 'ghost']),
};

export default Button;
