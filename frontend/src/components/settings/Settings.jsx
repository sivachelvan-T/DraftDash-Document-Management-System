import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import userService from '../../services/userService';
import authService from '../../services/authService';
import { setUser, logout } from '../../store/slices/authSlice';
import { notify } from '../Notification';
import PasswordInput from '../common/PasswordInput';

function Settings() {
  const reduxUser = useSelector((state) => state.auth.user);
  const cachedUser = authService.getCurrentUser();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  const [userId, setUserId] = useState(
    reduxUser?.id ?? cachedUser?.id ?? null
  );
  const [username, setUsername] = useState(
    reduxUser?.username || cachedUser?.username || ''
  );
  const [email, setEmail] = useState(
    reduxUser?.email || cachedUser?.email || ''
  );
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);

  // Always load the freshest profile (username / email) from the backend so
  // the fields are prefilled even if the cached user data is incomplete.
  useEffect(() => {
    let cancelled = false;
    userService
      .getMyProfile()
      .then((profile) => {
        if (cancelled) return;
        setUserId(profile?.id ?? null);
        setUsername(profile?.username || '');
        setEmail(profile?.email || '');
        // Keep Redux + localStorage in sync with the server profile
        const merged = { ...(cachedUser || {}), ...profile };
        dispatch(setUser(merged));
        localStorage.setItem('user', JSON.stringify(merged));
      })
      .catch(() => {
        // Silently keep the cached values if the request fails
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await userService.updateMySettings({
        newUsername: username,
        email,
      });
      localStorage.setItem('user', JSON.stringify(updated));
      dispatch(setUser(updated));
      notify('Profile updated successfully');
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to update profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      notify('New passwords do not match', 'error');
      return;
    }
    if (newPassword.length < 8) {
      notify('New password must be at least 8 characters', 'error');
      return;
    }
    setSaving(true);
    try {
      await userService.updateMySettings({
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      notify('Password changed successfully');
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to change password', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page page-narrow">
      <div className="page-header">
        <div>
          <h1 className="page-title">Profile</h1>
          <p className="page-subtitle">Manage your account details.</p>
        </div>
      </div>

      <form onSubmit={handleProfileSave} className="form-panel">
        <h2 className="section-title">Profile</h2>

        {/* The user's own ID (read-only) */}
        <div className="form-group">
          <label htmlFor="settings-user-id">User ID</label>
          <input
            type="text"
            id="settings-user-id"
            value={userId ?? ''}
            readOnly
            disabled
          />
          <p className="form-hint">Your unique account ID.</p>
        </div>

        <div className="form-group">
          <label htmlFor="settings-username">Username</label>
          <input
            type="text"
            id="settings-username"
            name="newUsername"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="settings-email">Email</label>
          <input
            type="email"
            id="settings-email"
            name="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>

      <form onSubmit={handlePasswordSave} className="form-panel">
        <h2 className="section-title">Change Password</h2>

        <div className="form-group">
          <label htmlFor="settings-current-password">Current Password</label>
          <PasswordInput
            id="settings-current-password"
            name="currentPassword"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="settings-new-password">New Password</label>
          <PasswordInput
            id="settings-new-password"
            name="newPassword"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="settings-confirm-password">Confirm New Password</label>
          <PasswordInput
            id="settings-confirm-password"
            name="confirmPassword"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Change Password'}
          </button>
        </div>
      </form>

      {/* Logout — inside the Profile page */}
      <div className="form-panel profile-logout-panel">
        <div>
          <h3 className="section-title">Session</h3>
          <p className="form-hint" style={{ margin: 0 }}>
            Signed in as <strong>{reduxUser?.username || cachedUser?.username || 'User'}</strong>
          </p>
        </div>
        <button type="button" className="btn btn-danger" onClick={handleLogout}>
          Logout
        </button>
      </div>
    </div>
  );
}

export default Settings;