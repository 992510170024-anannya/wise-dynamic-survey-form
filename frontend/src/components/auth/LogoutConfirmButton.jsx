import PropTypes from 'prop-types';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext.jsx';
import Button from '../shared/Button.jsx';
import Modal from '../shared/Modal.jsx';

function LogoutConfirmButton({ children = 'Logout', className = '', variant = 'primary', useNativeButton = false }) {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function confirmLogout() {
    setIsLoggingOut(true);

    try {
      await logout();
      setIsOpen(false);
      navigate('/login', { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <>
      {useNativeButton ? (
        <button type="button" className={className} onClick={() => setIsOpen(true)}>
          {children}
        </button>
      ) : (
        <Button className={className} variant={variant} onClick={() => setIsOpen(true)}>
          {children}
        </Button>
      )}

      <Modal
        isOpen={isOpen}
        title="Confirm logout"
        confirmDisabled={isLoggingOut}
        confirmLabel={isLoggingOut ? 'Logging out...' : 'Logout'}
        onClose={() => {
          if (!isLoggingOut) {
            setIsOpen(false);
          }
        }}
        onConfirm={confirmLogout}
      >
        <p>Are you sure you want to logout?</p>
      </Modal>
    </>
  );
}

LogoutConfirmButton.propTypes = {
  children: PropTypes.node,
  className: PropTypes.string,
  useNativeButton: PropTypes.bool,
  variant: PropTypes.oneOf(['primary', 'secondary', 'ghost']),
};

export default LogoutConfirmButton;
