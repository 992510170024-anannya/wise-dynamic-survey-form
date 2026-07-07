import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/shared/Button.jsx';
import PageHeader from '../components/layout/PageHeader.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useLanguage } from '../contexts/LanguageContext.jsx';

function ChangePassword() {
  const navigate = useNavigate();
  const { api } = useAuth();
  const { t } = useLanguage();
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
      setError(t('changePassword.errorMatch'));
      return;
    }

    try {
      await api.post('/api/auth/change-password', {
        currentPassword,
        newPassword,
      });

      setSuccess(t('changePassword.success'));

      setTimeout(() => {
        navigate('/dashboard');
      }, 1500);
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
        t('changePassword.unable')
      );
    }
  }

  return (
    <>
      <PageHeader
        title={t('changePassword.title')}
        subtitle="Update your account password to continue using WISE securely."
      />

      <div
        className="card"
        style={{
          maxWidth: '720px',
          margin: '0 auto',
        }}
      >
        <div
          style={{
            marginBottom: '1.5rem',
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
            gap: '1rem',
          }}
        >
          <label>
            {t('changePassword.currentPassword')}
            <input
              type="password"
              value={currentPassword}
              placeholder={t('changePassword.placeholderCurrent')}
              onChange={(e) =>
                setCurrentPassword(e.target.value)
              }
              required
            />
          </label>

          <label>
            {t('changePassword.newPassword')}
            <input
              type="password"
              value={newPassword}
              placeholder={t('changePassword.placeholderNew')}
              onChange={(e) =>
                setNewPassword(e.target.value)
              }
              required
            />
          </label>

          <label>
            {t('changePassword.confirmPassword')}
            <input
              type="password"
              value={confirmPassword}
              placeholder={t('changePassword.placeholderConfirm')}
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
                fontWeight: 600,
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
                fontWeight: 600,
              }}
            >
              {success}
            </div>
          ) : null}

          <div
            style={{
              display: 'flex',
              gap: '0.75rem',
              marginTop: '0.5rem',
            }}
          >
            <Button type="submit">
              {t('changePassword.button')}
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
