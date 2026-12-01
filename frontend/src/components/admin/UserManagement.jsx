import React, { useEffect, useState } from 'react';
import userService from '../../services/userService';
import authService from '../../services/authService';
import { notify } from '../Notification';
import PasswordInput from '../common/PasswordInput';

const ALL_ROLES = [
  { value: 'CONTENT_CREATOR', label: 'Content Creator' },
  { value: 'QUALITY_REVIEWER', label: 'Quality Reviewer' },
  { value: 'GUEST_OBSERVER', label: 'Guest Observer' },
  // Note: PROJECT_DIRECTOR is intentionally not offered — there can be only one.
];

const ROLE_BADGES = {
  PROJECT_DIRECTOR: 'badge-review',
  CONTENT_CREATOR: 'badge-draft',
  QUALITY_REVIEWER: 'badge-review',
  GUEST_OBSERVER: 'badge-draft',
};

function UserManagement() {
  const currentUser = authService.getCurrentUser();
  // Only PROJECT_DIRECTOR can create users (of any role, incl. another director)
  const isDirector = currentUser?.role === 'PROJECT_DIRECTOR';

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    role: 'CONTENT_CREATOR',
  });
  const [saving, setSaving] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const data = await userService.getAllUsers();
      setUsers(data);
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to load users', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // PROJECT_DIRECTOR changes a user's role (never to/from PROJECT_DIRECTOR)
  const handleRoleChange = (user, newRole) => {
    if (!newRole || newRole === user.role) return;
    if (
      window.confirm(
        `Change role of "${user.username}" from ${user.role} to ${newRole}?`
      )
    ) {
      userService
        .updateUserRole(user.id, newRole)
        .then(() => {
          notify(`Role of "${user.username}" changed to ${newRole.replace(/_/g, ' ')}`);
          loadUsers();
        })
        .catch((err) =>
          notify(err.response?.data?.message || 'Failed to change role', 'error')
        );
    }
  };

  const handleDeleteUser = (user) => {
    if (window.confirm(`Delete user "${user.username}"? This removes their documents, memberships and invitations.`)) {
      userService
        .remove(user.id)
        .then(() => {
          notify(`User "${user.username}" deleted successfully`);
          loadUsers();
        })
        .catch((err) =>
          notify(err.response?.data?.message || 'Failed to delete user', 'error')
        );
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (formData.password.length < 8) {
      notify('Password must be at least 8 characters', 'error');
      return;
    }
    setSaving(true);
    try {
      await userService.createUser(formData);
      notify(`User "${formData.username}" created successfully`);
      setFormData({ username: '', email: '', password: '', role: 'CONTENT_CREATOR' });
      setShowForm(false);
      loadUsers();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to create user', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">User Management</h1>
          <p className="page-subtitle">
            {isDirector
              ? 'Create accounts and assign roles for your team.'
              : 'View all platform users.'}
          </p>
        </div>
        {isDirector && (
          <button
            className="btn btn-primary"
            onClick={() => setShowForm((v) => !v)}
          >
            {showForm ? 'Close' : '+ New User'}
          </button>
        )}
      </div>

      {showForm && isDirector && (
        <form onSubmit={handleCreateUser} className="form-panel">
          <h2 className="section-title">Create User</h2>

          <div className="form-group">
            <label htmlFor="um-username">Username</label>
            <input
              type="text"
              id="um-username"
              name="username"
              value={formData.username}
              onChange={handleChange}
              placeholder="Unique username"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="um-email">Email</label>
            <input
              type="email"
              id="um-email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="user@example.com"
            />
          </div>

          <div className="form-group">
            <label htmlFor="um-password">Temporary Password</label>
            <PasswordInput
              id="um-password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Minimum 8 characters"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="um-role">Role</label>
            <select
              id="um-role"
              name="role"
              value={formData.role}
              onChange={handleChange}
            >
              {ALL_ROLES.map((role) => (
                <option key={role.value} value={role.value}>
                  {role.label}
                </option>
              ))}
            </select>
            {formData.role === 'PROJECT_DIRECTOR' && (
              <p className="form-hint">
                This account will have full platform access.
              </p>
            )}
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="loading-text">Loading users...</p>
      ) : (
        <div className="table-panel">
          <table className="data-table">
            <thead>
              <tr>
                <th>Username</th>
                <th>Email</th>
                <th>Role</th>
                {isDirector && <th>Change Role</th>}
                <th>Status</th>
                {isDirector && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td className="table-title">{user.username}</td>
                  <td>{user.email || '—'}</td>
                  <td>
                    <span className={`badge ${ROLE_BADGES[user.role] || 'badge-draft'}`}>
                      {(user.role || 'MEMBER').replace(/_/g, ' ')}
                    </span>
                  </td>
                  {isDirector && (
                    <td>
                      {user.role === 'PROJECT_DIRECTOR' ? (
                        <span className="row-subtitle">Protected</span>
                      ) : (
                        <select
                          className="filter-select role-change-select"
                          value={user.role || ''}
                          aria-label={`Change role of ${user.username}`}
                          onChange={(e) => handleRoleChange(user, e.target.value)}
                        >
                          {/* PROJECT_DIRECTOR intentionally excluded */}
                          {ALL_ROLES.map((role) => (
                            <option key={role.value} value={role.value}>
                              {role.label}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>
                  )}
                  <td>
                    {user.isActive ? 'Active' : 'Disabled'}
                  </td>
                  {isDirector && (
                    <td>
                      {/* The single PROJECT_DIRECTOR cannot be deleted */}
                      {user.role === 'PROJECT_DIRECTOR' ? (
                        <span className="row-subtitle">Protected</span>
                      ) : (
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDeleteUser(user)}
                        >
                          Delete
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default UserManagement;