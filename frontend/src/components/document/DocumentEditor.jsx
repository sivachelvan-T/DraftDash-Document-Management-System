import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchDocumentById, updateDocument } from '../../store/slices/documentSlice';
import { fetchVersions, createVersion } from '../../store/slices/versionSlice';
import { submitForReview } from '../../store/slices/reviewSlice';
import EmptyState from '../common/EmptyState';
import { notify } from '../Notification';

function DocumentEditor() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { current: document, loading } = useSelector((state) => state.documents);
  const versions = useSelector((state) => state.versions.items);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [commitMessage, setCommitMessage] = useState('');
  const [saving, setSaving] = useState(false);
  // Version currently loaded into the editor (null = editing fresh for next commit)
  const [viewingVersion, setViewingVersion] = useState(null);

  useEffect(() => {
    dispatch(fetchDocumentById(id));
    dispatch(fetchVersions());
  }, [dispatch, id]);

  // Keep the status badge fresh after review decisions elsewhere
  useEffect(() => {
    const interval = setInterval(() => {
      dispatch(fetchDocumentById(id));
    }, 8000);
    return () => clearInterval(interval);
  }, [dispatch, id]);

  useEffect(() => {
    if (document) {
      setTitle(document.title || '');
    }
  }, [document]);

  const documentVersions = versions
    .filter((v) => (v.document?.id || v.documentId) === Number(id))
    .sort((a, b) => (b.versionNumber || 0) - (a.versionNumber || 0));

  // Preload the editor with the latest committed content once versions arrive
  // (only while the editor is empty and nothing is explicitly being viewed)
  useEffect(() => {
    if (viewingVersion === null && content === '' && documentVersions.length > 0) {
      const latest = documentVersions[0];
      setContent(latest.contentDelta || '');
      setViewingVersion(latest);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documentVersions]);

  const openVersion = (version) => {
    setViewingVersion(version);
    setContent(version.contentDelta || '');
  };

  const startNewVersion = () => {
    setViewingVersion(null);
    setContent('');
    setCommitMessage('');
  };

  // Save button: ALWAYS commits the current content as a new version
  // (even if the content didn't visibly change) and then updates the
  // title if it was changed.
  const handleSave = async () => {
    setSaving(true);
    try {
      if (!content.trim()) {
        notify('Content cannot be empty — nothing to save as a version', 'error');
        return;
      }

      // 1. Always commit the content as a new version (committing to an
      //    APPROVED document also re-opens its review on the backend).
      const nextNumber =
        documentVersions.length > 0 ? documentVersions[0].versionNumber + 1 : 1;
      await dispatch(
        createVersion({
          documentId: Number(id),
          versionNumber: nextNumber,
          contentDelta: content,
          commitMessage: commitMessage || `Version ${nextNumber}`,
        })
      ).unwrap();
      setCommitMessage('');

      // 2. Title change
      if (title !== (document?.title || '')) {
        await dispatch(
          updateDocument({
            id,
            data: {
              title,
              workspaceId: document?.workspace?.id || null,
            },
          })
        ).unwrap();
      }

      notify(`Saved as version ${nextNumber}`);
    } catch (err) {
      notify(typeof err === 'string' ? err : 'Failed to save changes', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Submit button: submits the document's LAST version for review. If the
  // editor content was changed, a new version is committed first so it becomes
  // the latest version — the backend then attaches that last version to a new
  // review cycle automatically (no version or reviewer selection).
  const handleSubmitForReview = (e) => {
    e.preventDefault();
    if (!content.trim()) {
      notify('Content cannot be empty', 'error');
      return;
    }

    const baseContent = viewingVersion?.contentDelta ?? '';
    const contentChanged = content !== baseContent && content.trim() !== '';

    const doSubmit = () => {
      dispatch(submitForReview(Number(id))).then((res) => {
        if (res.meta.requestStatus === 'fulfilled') {
          notify('Document submitted for review — the latest version is now awaiting review');
          dispatch(fetchDocumentById(id));
        } else {
          notify(res.payload || 'Failed to submit for review', 'error');
        }
      });
    };

    if (contentChanged) {
      const nextNumber =
        documentVersions.length > 0 ? documentVersions[0].versionNumber + 1 : 1;

      dispatch(
        createVersion({
          documentId: Number(id),
          versionNumber: nextNumber,
          contentDelta: content,
          commitMessage: commitMessage || `Version ${nextNumber}`,
        })
      ).then((res) => {
        if (res.meta.requestStatus === 'fulfilled') {
          setCommitMessage('');
          doSubmit();
        } else {
          notify(res.payload || 'Failed to commit version', 'error');
        }
      });
    } else {
      doSubmit();
    }
  };

  if (loading && !document) {
    return <div className="page"><p className="loading-text">Loading editor...</p></div>;
  }

  if (!document) {
    return (
      <div className="page">
        <EmptyState
          icon="❓"
          title="Document not found"
          action={
            <button className="btn btn-primary" onClick={() => navigate('/documents')}>
              Back to Documents
            </button>
          }
        />
      </div>
    );
  }

  return (
    <div className="page">
      <button className="btn btn-ghost back-btn" onClick={() => navigate('/documents')}>
        &larr; Back to Documents
      </button>

      <div className="page-header">
        <h1 className="page-title">Edit Document</h1>
        <span className={`badge badge-${(document.currentStatus?.status || document.currentStatus || '').toLowerCase()}`}>
          {document.currentStatus?.status || document.currentStatus || 'N/A'}
        </span>
      </div>

      <div className="editor-grid">
        <div className="editor-main">
          <div className="form-panel">
            <div className="form-group">
              <label htmlFor="doc-title">Title</label>
              <div className="input-with-btn">
                <input
                  type="text"
                  id="doc-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Document title"
                />
                <button
                  className="btn btn-secondary"
                  onClick={handleSave}
                  disabled={saving}
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmitForReview}>
              <div className="form-group">
                <label htmlFor="doc-content">
                  Content{' '}
                  {viewingVersion && (
                    <span className="version-viewing-badge">
                      — viewing v{viewingVersion.versionNumber}
                    </span>
                  )}
                </label>
                <textarea
                  id="doc-content"
                  rows="12"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write or paste your document content here. Submitting commits the latest version and sends it for review."
                />
              </div>

              <div className="form-group">
                <label htmlFor="doc-commit">Commit Message</label>
                <input
                  type="text"
                  id="doc-commit"
                  value={commitMessage}
                  onChange={(e) => setCommitMessage(e.target.value)}
                  placeholder="Describe your changes (optional)"
                />
              </div>

              <div className="form-actions">
                {viewingVersion && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={startNewVersion}
                  >
                    Start Fresh Version
                  </button>
                )}
                <button type="submit" className="btn btn-primary">
                  Submit for Review
                </button>
              </div>
            </form>
          </div>
        </div>

        <div className="editor-side">
          <div className="panel">
            <h3 className="panel-title">Version History</h3>
            {documentVersions.length === 0 ? (
              <p className="panel-empty-text">No versions committed yet.</p>
            ) : (
              <ul className="version-history">
                {documentVersions.map((version) => (
                  <li
                    key={version.id}
                    className={`version-history-item version-clickable${
                      viewingVersion?.id === version.id ? ' current' : ''
                    }`}
                    onClick={() => openVersion(version)}
                    title="Click to load this version's content"
                  >
                    <span className="version-number">v{version.versionNumber}</span>
                    <div>
                      <p className="version-commit">{version.commitMessage || 'No message'}</p>
                      <span className="version-meta">
                        {version.contentDelta
                          ? `${version.contentDelta.length} chars — click to view`
                          : 'empty'}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default DocumentEditor;