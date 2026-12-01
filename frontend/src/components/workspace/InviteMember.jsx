import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import userService from '../../services/userService';
import workspaceService from '../../services/workspaceService';
import { notify } from '../Notification';

const PURPOSE_OPTIONS = [
  { value: 'EDITOR', label: 'Editor — can edit documents' },
  { value: 'REVIEWER', label: 'Reviewer — can review documents' },
  { value: 'OBSERVER', label: 'Observer — read-only access' },
];

function InviteMember() {
  const navigate = useNavigate();
  const workspaces = useSelector((state) => state.workspaces.items);

  const [formData, setFormData] = useState({
    workspaceId: '',
    username: '',
    purpose: 'EDITOR',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    // Workspaces are loaded by the Redux thunk used across the app
    // (WorkspaceList). Here we fetch directly to guarantee availability.
    workspaceService.getAll().catch(() => {});
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await userService.inviteMember({
        workspaceId: Number(formData.workspaceId),
        username: formData.username.trim(),
        purpose: formData.purpose,
      });
      notify(`Invitation sent to "${formData.username.trim()}"`);
      navigate('/invitations');
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to send invitation', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page page-narrow">
      <div className="page-header">
        <div>
          <h1 className="page-title">Invite Member</h1>
          <p className="page-subtitle">
            Invite a user by username to a workspace to edit, review or observe
            documents. The invitation appears in their notifications.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="form-panel">
        <div className="form-group">
          <label htmlFor="invite-workspace">Workspace *</label>
          <select
            id="invite-workspace"
            name="workspaceId"
            value={formData.workspaceId}
            onChange={handleChange}
            required
          >
            <option value="">Select a workspace</option>
            {workspaces.map((workspace) => (
              <option key={workspace.id} value={workspace.id}>
                {workspace.name}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="invite-username">Username *</label>
          <input
            type="text"
            id="invite-username"
            name="username"
            value={formData.username}
            onChange={handleChange}
            placeholder="e.g. creator"
            required
          />
          <p className="form-hint">
            The user must already have an account. Usernames are unique.
          </p>
        </div>

        <div className="form-group">
          <label htmlFor="invite-purpose">Access Level *</label>
          <select
            id="invite-purpose"
            name="purpose"
            value={formData.purpose}
            onChange={handleChange}
          >
            {PURPOSE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="form-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate(-1)}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Sending...' : 'Send Invitation'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default InviteMember;