import PropTypes from 'prop-types';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext.jsx';

function RoleGuard({ allow, children }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const allowedRoles = Array.isArray(allow) ? allow : [allow];
  return allowedRoles.includes(user.roleLevel) ? children : <Navigate to="/dashboard" replace />;
}

RoleGuard.propTypes = {
  allow: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]).isRequired,
  children: PropTypes.node.isRequired,
};

export default RoleGuard;
