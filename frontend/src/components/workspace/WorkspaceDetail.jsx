import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { fetchWorkspaceById } from '../../store/slices/workspaceSlice';
import { fetchDocuments } from '../../store/slices/documentSlice';
import workspaceService from '../../services/workspaceService';
import versionService from '../../services/versionService';
import CapcityBar from '../common/CapcityBar';
import EmptyState from '../common/EmptyState';
import { notify } from '../Notification';

function WorkspaceDetail() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { current: workspace, loading } = useSelector((state) => state.workspaces);
  const documents = useSelector((state) => state.documents.items);
  const user = useSelector((state) => state.auth.user);

  // Only the PROJECT_DIRECTOR can invite members (mirrors the backend rule)
  const canInvite = user?.role === 'PROJECT_DIRECTOR';

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviting, setInviting] = useState(false);
  // Read-only content viewer for documents inside this workspace
  const [viewing, setViewing] = useState(null); // { title, versionNumber, content, loading }

  const handleView = async (doc) => {
    setViewing({ loading: true, title: doc.title, versionNumber: '', content: '' });
    try {
      const versions = await versionService.getByDocument(doc.id);
      if (versions.length === 0) {
        setViewing({ title: doc.title, versionNumber: null, content: '(no versions committed)' });
        return;
      }
      const latest = versions[0];
      setViewing({
        title: doc.title,
        versionNumber: latest.versionNumber,
        content: latest.contentDelta || '(no content)',
      });
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to load document content', 'error');
      setViewing(null);
    }
  };

  useEffect(() => {
    dispatch(fetchWorkspaceById(id));
    dispatch(fetchDocuments());
  }, [dispatch, id]);

  const workspaceDocuments = documents.filter(
    (d) => (d.workspace?.id || d.workspaceId) === Number(id)
  );

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!inviteEmail) return;
    setInviting(true);
    try {
      await workspaceService.inviteMember({
        email: inviteEmail,
        workspaceId: Number(id),
      });
      notify(`Invitation sent to ${inviteEmail}`);
      setInviteEmail('');
    } catch (error) {
      notify(
        error.response?.data?.message || 'Failed to send invitation',
        'error'
      );
    } finally {
      setInviting(false);
    }
  };

  if (loading && !workspace) {
    return <div className="page"><p className="loading-text">Loading workspace...</p></div>;
  }

  if (!workspace) {
    return (
      <div className="page">
        <EmptyState
          icon="❓"
          title="Workspace not found"
          action={
            <Link to="/workspaces" className="btn btn-primary">
              Back to Workspaces
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="page">
      <button className="btn btn-ghost back-btn" onClick={() => navigate('/workspaces')}>
        &larr; Back to Workspaces
      </button>

      <div className="page-header">
        <div>
          <h1 className="page-title">{workspace.name}</h1>
          <p className="page-subtitle">{workspace.description || 'No description'}</p>
        </div>
        <span className={`badge badge-${(workspace.status?.status || workspace.status || '').toLowerCase()}`}>
          {workspace.status?.status || workspace.status || 'N/A'}
        </span>
      </div>

      <div className="detail-grid">
        <div className="panel">
          <h3 className="panel-title">Workspace Info</h3>
          <ul className="detail-list">
            <li>
              <span className="detail-label">Owner</span>
              <span>{workspace.owner?.username || workspace.owner?.email || 'Unassigned'}</span>
            </li>
            <li>
              <span className="detail-label">Capacity Limit</span>
              <span>{workspace.capacityLimit ?? 'Unlimited'}</span>
            </li>
            <li>
              <span className="detail-label">Documents</span>
              <span>{workspaceDocuments.length}</span>
            </li>
          </ul>
          <CapcityBar
            used={workspaceDocuments.length}
            limit={workspace.capacityLimit}
            label="Capacity Used"
          />
        </div>

        {canInvite && (
          <div className="panel">
            <h3 className="panel-title">Invite Member</h3>
            <form onSubmit={handleInvite} className="invite-form">
              <input
                type="text"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="username or email"
                required
              />
              <button type="submit" className="btn btn-primary" disabled={inviting}>
                {inviting ? 'Sending...' : 'Send Invite'}
              </button>
            </form>
            <p className="panel-hint">
              Creates a pending invitation the user can accept from their
              Invitations page (username or email).
            </p>
          </div>
        )}
      </div>

      <div className="panel">
        <div className="panel-header-row">
          <h3 className="panel-title">Documents in this Workspace</h3>
          <Link to="/documents" className="btn btn-secondary btn-sm">
            Manage Documents
          </Link>
        </div>
        {workspaceDocuments.length === 0 ? (
          <EmptyState
            icon="📄"
            title="No documents yet"
            message="Documents created for this workspace will appear here."
          />
        ) : (
          <ul className="row-list">
            {workspaceDocuments.map((doc) => (
              <li key={doc.id} className="row-item">
                <span className="row-title">{doc.title}</span>
                <div className="table-actions">
                  <span className={`badge badge-${(doc.currentStatus?.status || doc.currentStatus || '').toLowerCase()}`}>
                    {doc.currentStatus?.status || doc.currentStatus || 'N/A'}
                  </span>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleView(doc)}
                  >
                    View
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Read-only content viewer modal */}
      {viewing && (
        <div className="modal-overlay" onClick={() => setViewing(null)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="panel-header-row">
              <h3 className="panel-title">
                {viewing.loading
                  ? 'Loading content...'
                  : `${viewing.title}${viewing.versionNumber ? ` — v${viewing.versionNumber}` : ''}`}
              </h3>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setViewing(null)}
              >
                Close
              </button>
            </div>
            {viewing.loading ? (
              <p className="loading-text">Loading document content...</p>
            ) : (
              <pre className="content-viewer">{viewing.content}</pre>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default WorkspaceDetail;