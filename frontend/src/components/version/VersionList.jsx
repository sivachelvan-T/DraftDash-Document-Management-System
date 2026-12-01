import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { fetchVersions, deleteVersion } from '../../store/slices/versionSlice';
import { fetchDocuments } from '../../store/slices/documentSlice';
import SearchfilterBar from '../common/SearchfilterBar';
import EmptyState from '../common/EmptyState';
import { notify } from '../Notification';

function VersionList() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items: versions, loading, error } = useSelector((state) => state.versions);
  const documents = useSelector((state) => state.documents.items);
  const user = useSelector((state) => state.auth.user);

  // Only CONTENT_CREATOR / PROJECT_DIRECTOR manage versions (mirrors the
  // backend AccessPolicy). Reviewers and guests get a read-only view.
  const canManage =
    user?.role === 'CONTENT_CREATOR' || user?.role === 'PROJECT_DIRECTOR';

  const [searchTerm, setSearchTerm] = useState('');
  // Read-only content viewer modal (for roles without manage access)
  const [viewing, setViewing] = useState(null); // { title, versionNumber, content }

  useEffect(() => {
    dispatch(fetchVersions());
    dispatch(fetchDocuments());
  }, [dispatch]);

  const getDocumentTitle = (version) =>
    version.document?.title ||
    documents.find((d) => d.id === (version.document?.id || version.documentId))?.title ||
    `Doc #${version.document?.id || version.documentId || '?'}`;

  const handleDelete = (id) => {
    if (window.confirm('Delete this version?')) {
      dispatch(deleteVersion(id)).then((res) => {
        if (res.meta.requestStatus === 'fulfilled') {
          notify('Version deleted successfully');
        } else {
          notify(res.payload || 'Failed to delete version', 'error');
        }
      });
    }
  };

  const filtered = versions.filter((version) => {
    const target = `${getDocumentTitle(version)} ${version.commitMessage || ''} v${version.versionNumber}`;
    return target.toLowerCase().includes(searchTerm.toLowerCase());
  });

  if (loading) return <div className="page"><p className="loading-text">Loading versions...</p></div>;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Versions</h1>
          <p className="page-subtitle">All committed document versions.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <SearchfilterBar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        placeholder="Search versions by document, commit message..."
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon="🏷️"
          title="No versions found"
          message={
            versions.length === 0
              ? 'Commit a version from the document editor to see it here.'
              : 'No versions match your search criteria.'
          }
        />
      ) : (
        <div className="table-panel">
          <table className="data-table">
            <thead>
              <tr>
                <th>Version</th>
                <th>Document</th>
                <th>Commit Message</th>
                <th>Size</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((version) => (
                <tr key={version.id}>
                  <td className="table-title">v{version.versionNumber}</td>
                  <td>{getDocumentTitle(version)}</td>
                  <td className="table-feedback">{version.commitMessage || '-'}</td>
                  <td>
                    {version.contentDelta
                      ? `${version.contentDelta.length} chars`
                      : '-'}
                  </td>
                  <td>
                    <div className="table-actions">
                      {canManage ? (
                        <>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() =>
                              navigate(`/documents/${version.document?.id || version.documentId}/editor`)
                            }
                          >
                            Open Editor
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(version.id)}
                          >
                            Delete
                          </button>
                        </>
                      ) : (
                        <>
                          <span className="row-subtitle">View only</span>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() =>
                              setViewing({
                                title: getDocumentTitle(version),
                                versionNumber: version.versionNumber,
                                content: version.contentDelta || '(no content)',
                              })
                            }
                          >
                            View
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Document content viewer modal */}
      {viewing && (
        <div className="modal-overlay" onClick={() => setViewing(null)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="panel-header-row">
              <h3 className="panel-title">
                {`${viewing.title} — v${viewing.versionNumber}`}
              </h3>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setViewing(null)}
              >
                Close
              </button>
            </div>
            <pre className="content-viewer">{viewing.content}</pre>
          </div>
        </div>
      )}
    </div>
  );
}

export default VersionList;