import { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage } from "../contexts/LanguageContext";
import { useNavigate } from "react-router-dom";

export default function ChangePassword() {
  const { api } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (newPassword !== confirmPassword) {
      setError(t('changePassword.errorMatch'));
      return;
    }

    try {
      await api.post("/api/users/change-password", {
        currentPassword,
        newPassword,
      });

      alert(t('changePassword.success'));
      navigate("/dashboard");
    } catch (err) {
      setError(
        err.response?.data?.error?.message || t('changePassword.unable')
      );
    }
  }

  return (
    <div style={{ padding: "40px" }}>
      <h2>{t('changePassword.title')}</h2>

      <form onSubmit={handleSubmit}>
        <input
          type="password"
          placeholder={t('changePassword.placeholderCurrent')}
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
        />

        <br />
        <br />

        <input
          type="password"
          placeholder={t('changePassword.placeholderNew')}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />

        <br />
        <br />

        <input
          type="password"
          placeholder={t('changePassword.placeholderConfirm')}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />

        <br />
        <br />

        {error && <p style={{ color: "red" }}>{error}</p>}

        <button type="submit">Change Password</button>
      </form>
    </div>
  );
}