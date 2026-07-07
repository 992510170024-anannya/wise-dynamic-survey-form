import PropTypes from 'prop-types';

/**
 * Renders the WISE standard button.
 * @param {object} props Component props.
 * @returns {JSX.Element}
 */
function Button({
  children,
  className = '',
  type = 'button',
  variant = 'primary',
  size = 'md',
  ...rest
}) {
  return (
    <button
      type={type}
      className={`button button-${variant} button-${size} ${className}`.trim()}
      data-variant={variant}
      {...rest}
    >
      {children}
    </button>
  );
}

Button.propTypes = {
  children: PropTypes.node.isRequired,
  className: PropTypes.string,
  size: PropTypes.oneOf(['sm', 'md', 'lg']),
  type: PropTypes.oneOf(['button', 'submit', 'reset']),
  variant: PropTypes.oneOf(['primary', 'secondary', 'ghost', 'danger', 'success', 'pill']),
};

export default Button;