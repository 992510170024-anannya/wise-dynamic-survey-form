import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/shared/Button.jsx';
import PageHeader from '../components/layout/PageHeader.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';

function ChangePassword() {
const navigate = useNavigate();
const { api } = useAuth();

const [currentPassword, setCurrentPassword] = useState('');
const [newPassword, setNewPassword] = useState('');
const [confirmPassword, setConfirmPassword] = useState('');
const [error, setError] = useState('');
const [success, setSuccess] = useState('');

async function handleSubmit(event) {
event.preventDefault();

setError('');
setSuccess('');

if (newPassword !== confirmPassword) {
  setError('Passwords do not match.');
  return;
}

try {
  await api.post('/api/auth/change-password', {
    currentPassword,
    newPassword
  });

  setSuccess('Password changed successfully.');

  setTimeout(() => {
    navigate('/dashboard');
  }, 1500);
} catch (err) {
  setError(
    err.response?.data?.error?.message ||
    'Unable to change password.'
  );
}

}

return (
<> <PageHeader
     title="Change Password"
     subtitle="Update your account password to continue using WISE securely."
   />

  <div
    className="card"
    style={{
      maxWidth: '720px',
      margin: '0 auto'
    }}
  >
    <div
      style={{
        marginBottom: '1.5rem'
      }}
    >
      <h3>Account Security</h3>
      <p>
        For security reasons, choose a strong password
        and do not share it with anyone.
      </p>
    </div>

    <form
      onSubmit={handleSubmit}
      style={{
        display: 'grid',
        gap: '1rem'
      }}
    >
      <label>
        Current Password
        <input
          type="password"
          value={currentPassword}
          placeholder='Enter Current password'
          onChange={(e) =>
            setCurrentPassword(e.target.value)
          }
          required
        />
      </label>

      <label>
        New Password
        <input
          type="password"
          value={newPassword}
          placeholder='Enter new password'
          onChange={(e) =>
            setNewPassword(e.target.value)
          }
          required
        />
      </label>

      <label>
        Confirm Password
        <input
          type="password"
          value={confirmPassword}
          placeholder='Enter confirm password'
          onChange={(e) =>
            setConfirmPassword(e.target.value)
          }
          required
        />
      </label>

      {error ? (
        <div
          style={{
            padding: '0.85rem',
            borderRadius: '10px',
            background: 'rgba(200,16,46,0.08)',
            color: '#C8102E',
            fontWeight: 600
          }}
        >
          {error}
        </div>
      ) : null}

      {success ? (
        <div
          style={{
            padding: '0.85rem',
            borderRadius: '10px',
            background: 'rgba(27,107,58,0.08)',
            color: '#1B6B3A',
            fontWeight: 600
          }}
        >
          {success}
        </div>
      ) : null}

      <div
        style={{
          display: 'flex',
          gap: '0.75rem',
          marginTop: '0.5rem'
        }}
      >
        <Button type="submit">
          Change Password
        </Button>

        <Button
          type="button"
          variant="secondary"
          onClick={() => navigate('/dashboard')}
        >
          Cancel
        </Button>
      </div>
    </form>
  </div>
</>


);
}

export default ChangePassword;
