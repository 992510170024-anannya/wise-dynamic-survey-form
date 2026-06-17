import PropTypes from 'prop-types';
import { Navigate } from 'react-router-dom';
import LoadingSpinner from '../shared/LoadingSpinner.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';

function PrivateRoute({ children }) {
  const { loading, user } = useAuth();

  if (loading) {
    return <div className="full-screen-center"><LoadingSpinner /></div>;
  }

  return user ? children : <Navigate to="/login" replace />;
}

PrivateRoute.propTypes = {
  children: PropTypes.node.isRequired,
};

export default PrivateRoute;
