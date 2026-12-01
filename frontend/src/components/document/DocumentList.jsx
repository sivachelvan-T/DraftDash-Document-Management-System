import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  fetchDocuments,
  deleteDocument,
  retractDocument,
  archiveDocument,
} from '../../store/slices/documentSlice';
import { submitForReview } from '../../store/slices/reviewSlice';
import SearchfilterBar from '../common/SearchfilterBar';
import EmptyState from '../common/EmptyState';
import versionService from '../../services/versionService';
import { notify } from '../Notification';

const STATUS_OPTIONS = ['DRAFT', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'ARCHIVED'];

function DocumentList() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items: documents, loading, error } = useSelector((state) => state.documents);
  const workspaces = useSelector((state) => state.workspaces.items);
  const user = useSelector((state) => state.auth.user);

  // Role permissions:
  // - CONTENT_CREATOR: full document management (create/edit/submit/retract/archive/delete/download)
  // - PROJECT_DIRECTOR: oversight only — archive, delete, view & download archived docs
  // - QUALITY_REVIEWER / GUEST_OBSERVER: view only
  const isCreator = user?.role === 'CONTENT_CREATOR';
  const isDirector = user?.role === 'PROJECT_DIRECTOR';
  const canCreate = isCreator;
  const canEdit = isCreator;
  const canArchive = isCreator || isDirector;
  const canDelete = isCreator || isDirector;
  const canDownload = isDirector;
  const canManage = isCreator || isDirector;

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  // Read-only content viewer (used for archived documents)
  const [viewing, setViewing] = useState(null); // { title, versionNumber, content, loading }

  useEffect(() => {
    dispatch(fetchDocuments());
  }, [dispatch]);

  const handleDelete = (id, title) => {
    if (window.confirm(`Delete document "${title}"? This cannot be undone.`)) {
      dispatch(deleteDocument(id)).then((res) => {
        if (res.meta.requestStatus === 'fulfilled') {
          notify('Document deleted successfully');
        } else {
          notify(res.payload || 'Failed to delete document', 'error');
        }
      });
    }
  };

  const handleWorkflow = (action, id, title) => {
    const messages = {
      submit: `Submit "${title}" for review?`,
      retract: `Retract "${title}" back to draft?`,
      archive: `Archive "${title}"? Archived documents become read-only.`,
    };
    if (window.confirm(messages[action])) {
      // Submit goes through /reviews/submit-for-review so a PENDING review
      // cycle is created and the document appears in the reviewer's page
      // (the plain /documents/{id}/submit endpoint only flips the status).
      const dispatchAction =
        action === 'submit'
          ? submitForReview(id)
          : action === 'retract'
          ? retractDocument(id)
          : archiveDocument(id);
      dispatch(dispatchAction).then((res) => {
        if (res.meta.requestStatus === 'fulfilled') {
          notify(`Document ${action === 'submit' ? 'submitted for review' : action + 'd'} successfully`);
          // Refresh so the updated status is visible immediately
          dispatch(fetchDocuments());
        } else {
          notify(res.payload || `Failed to ${action} document`, 'error');
        }
      });
    }
  };

  // Load the latest version's content for read-only viewing
  const handleView = async (doc) => {
    setViewing({ loading: true, title: doc.title, versionNumber: '', content: '' });
    try {
      const versions = await versionService.getByDocument(doc.id);
      if (versions.length === 0) {
        setViewing({ title: doc.title, versionNumber: null, content: '(no versions committed)' });
        return;
      }
      const latest = versions[0]; // newest first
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

  // Download an archived document as a .txt file (PROJECT_DIRECTOR only)
  const handleDownload = async (doc) => {
    try {
      const versions = await versionService.getByDocument(doc.id);
      const latest = versions.length > 0 ? versions[0] : null;

      // Only the document content goes into the text file
      const text = latest?.contentDelta || '';

      const blob = new Blob([text], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${doc.title.replace(/[^a-z0-9]+/gi, '_')}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      notify('Document downloaded as text file');
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to download document', 'error');
    }
  };

  const getWorkspaceName = (doc) =>
    doc.workspace?.name ||
    workspaces.find((w) => w.id === (doc.workspace?.id || doc.workspaceId))?.name ||
    'Unknown';

  const getStatus = (doc) => doc.currentStatus?.status || doc.currentStatus || '';

  const filtered = documents.filter((doc) => {
    const matchesSearch = doc.title?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = !statusFilter || getStatus(doc) === statusFilter;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Documents</h1>
          <p className="page-subtitle">Create, edit and manage all your documents.</p>
        </div>
        {canCreate && (
          <button className="btn btn-primary" onClick={() => navigate('/documents/new')}>
            + New Document
          </button>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <SearchfilterBar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        placeholder="Search by document title..."
        filterValue={statusFilter}
        onFilterChange={setStatusFilter}
        filterOptions={STATUS_OPTIONS}
        filterLabel="All Statuses"
      />

      {loading ? (
        <p className="loading-text">Loading documents...</p>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="📄"
          title="No documents found"
          message={
            documents.length === 0
              ? 'Create your first document to get started.'
              : 'No documents match your search criteria.'
          }
          action={
            canCreate && (
              <button className="btn btn-primary" onClick={() => navigate('/documents/new')}>
                Create Document
              </button>
            )
          }
        />
      ) : (
        <div className="table-panel">
          <table className="data-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Workspace</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((doc) => (
                <tr key={doc.id}>
                  <td className="table-title">{doc.title}</td>
                  <td>{getWorkspaceName(doc)}</td>
                  <td>
                    <span className={`badge badge-${getStatus(doc).toLowerCase()}`}>
                      {getStatus(doc) || 'N/A'}
                    </span>
                  </td>
                  <td>
                    <div className="table-actions">
                      {canManage ? (
                        <>
                          {canEdit && getStatus(doc) === 'DRAFT' && (
                            <button
                              className="btn btn-success btn-sm"
                              onClick={() => handleWorkflow('submit', doc.id, doc.title)}
                            >
                              Submit
                            </button>
                          )}
                          {canEdit && getStatus(doc) === 'IN_REVIEW' && (
                            <button
                              className="btn btn-warning btn-sm"
                              onClick={() => handleWorkflow('retract', doc.id, doc.title)}
                            >
                              Retract
                            </button>
                          )}
                          {(getStatus(doc) === 'APPROVED' || getStatus(doc) === 'REJECTED') && (
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleView(doc)}
                            >
                              View
                            </button>
                          )}
                          {canEdit && (getStatus(doc) === 'DRAFT' || getStatus(doc) === 'APPROVED') && (
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => navigate(`/documents/${doc.id}/editor`)}
                            >
                              Edit
                            </button>
                          )}
                          {canArchive && getStatus(doc) === 'APPROVED' && (
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleWorkflow('archive', doc.id, doc.title)}
                            >
                              Archive
                            </button>
                          )}
                          {canDelete && getStatus(doc) !== 'ARCHIVED' && (
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDelete(doc.id, doc.title)}
                            >
                              Delete
                            </button>
                          )}
                          {getStatus(doc) === 'ARCHIVED' && (
                            <>
                              <button
                                className="btn btn-secondary btn-sm"
                                onClick={() => handleView(doc)}
                              >
                                View
                              </button>
                              {canDownload && (
                                <button
                                  className="btn btn-success btn-sm"
                                  onClick={() => handleDownload(doc)}
                                >
                                  Download
                                </button>
                              )}
                              <span className="row-subtitle">Read-only</span>
                            </>
                          )}
                        </>
                      ) : (
                        <span className="row-subtitle">View only</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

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

export default DocumentList;
