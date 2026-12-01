import React, { useEffect, useState } from 'react';
import userService from '../../services/userService';
import { notify } from '../Notification';

function Invitations() {
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(null);

  const loadInvitations = async () => {
    setLoading(true);
    try {
      const data = await userService.getMyInvitations();
      setInvitations(data);
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to load invitations', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInvitations();
  }, []);

  const respond = async (id, accept) => {
    setActing(id);
    try {
      await (accept
        ? userService.acceptInvitation(id)
        : userService.rejectInvitation(id));
      notify(accept
        ? 'Invitation accepted — you are now a workspace member'
        : 'Invitation rejected');
      loadInvitations();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to respond to invitation', 'error');
    } finally {
      setActing(null);
    }
  };

  const STATUS_BADGES = {
    PENDING: 'badge-review',
    ACCEPTED: 'badge-approved',
    REJECTED: 'badge-rejected',
  };

  return (
    <div className="page page-narrow">
      <div className="page-header">
        <div>
          <h1 className="page-title">Invitations</h1>
          <p className="page-subtitle">
            Workspace invitations sent to you — accept to join as editor,
            reviewer or observer.
          </p>
        </div>
      </div>

      {loading ? (
        <p className="loading-text">Loading invitations...</p>
      ) : invitations.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📨</div>
          <h3>No invitations yet</h3>
          <p>When a Project Director invites you to a workspace it will appear here.</p>
        </div>
      ) : (
        <div className="table-panel">
          <table className="data-table">
            <thead>
              <tr>
                <th>Workspace</th>
                <th>Role Offered</th>
                <th>Invited By</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {invitations.map((invitation) => (
                <tr key={invitation.id}>
                  <td className="table-title">
                    {invitation.workspace?.name || `Workspace #${invitation.workspace?.id}`}
                  </td>
                  <td>
                    {invitation.purpose
                      ? String(invitation.purpose).replace(/_/g, ' ')
                      : 'Member'}
                  </td>
                  <td>{invitation.invitedBy?.username || '—'}</td>
                  <td>
                    <span className={`badge ${STATUS_BADGES[invitation.status] || 'badge-draft'}`}>
                      {invitation.status}
                    </span>
                  </td>
                  <td>
                    {invitation.status === 'PENDING' ? (
                      <div className="table-actions">
                        <button
                          className="btn btn-primary btn-sm"
                          disabled={acting === invitation.id}
                          onClick={() => respond(invitation.id, true)}
                        >
                          Accept
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          disabled={acting === invitation.id}
                          onClick={() => respond(invitation.id, false)}
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span className="form-hint">Responded</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default Invitations;