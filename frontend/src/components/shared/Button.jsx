import PropTypes from 'prop-types';
import { forwardRef } from 'react';

/**
 * Renders a themed button with a small variant API.
 * @param {object} props Component props.
 * @returns {JSX.Element}
 */
const Button = forwardRef(function Button({ children, className = '', type = 'button', variant = 'primary', ...rest }, ref) {
  return (
    <button ref={ref} type={type} className={`button button-${variant} ${className}`.trim()} {...rest}>
      {children}
    </button>
  );
});

Button.propTypes = {
  children: PropTypes.node.isRequired,
  className: PropTypes.string,
  type: PropTypes.oneOf(['button', 'submit', 'reset']),
  variant: PropTypes.oneOf(['primary', 'secondary', 'ghost']),
};

export default Button;
