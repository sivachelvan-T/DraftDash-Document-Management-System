import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import {
  fetchDocumentById,
  createDocument,
  updateDocument,
} from '../../store/slices/documentSlice';
import { fetchWorkspaces } from '../../store/slices/workspaceSlice';
import { createVersion } from '../../store/slices/versionSlice';
import { notify } from '../Notification';

function DocumentForm({ onClose }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);

  const { current } = useSelector((state) => state.documents);
  const workspaces = useSelector((state) => state.workspaces.items);

  const [formData, setFormData] = useState({
    title: '',
    workspaceId: '',
    content: '',
  });

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    dispatch(fetchWorkspaces());
    if (isEdit) {
      dispatch(fetchDocumentById(id));
    }
  }, [dispatch, id, isEdit]);

  useEffect(() => {
    if (isEdit && current) {
      setFormData({
        title: current.title || '',
        workspaceId: current.workspace?.id || '',
      });
    }
  }, [isEdit, current]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const payload = {
      title: formData.title,
      workspaceId: formData.workspaceId ? Number(formData.workspaceId) : null,
    };

    setSaving(true);

    const action = isEdit
      ? dispatch(updateDocument({ id, data: payload }))
      : dispatch(createDocument(payload));

    action.then(async (res) => {
      if (res.meta.requestStatus === 'fulfilled') {
        // The typed content is stored as the document's first version
        // (content lives in DocumentVersion.contentDelta on the backend).
        if (!isEdit && formData.content.trim()) {
          const createdId = res.payload?.id;
          if (createdId) {
            try {
              await dispatch(
                createVersion({
                  documentId: createdId,
                  versionNumber: 1,
                  contentDelta: formData.content,
                  commitMessage: 'Initial version',
                })
              ).unwrap();
            } catch (versionError) {
              setSaving(false);
              notify(
                `Document created, but the content could not be saved: ${
                  versionError || 'unknown error'
                }. You can retry from the document editor.`,
                'error'
              );
              navigate('/documents');
              return;
            }
          }
        }
        setSaving(false);
        notify(`Document ${isEdit ? 'updated' : 'created'} successfully`);
        navigate('/documents');
      } else {
        setSaving(false);
        notify(res.payload || 'Something went wrong', 'error');
      }
    });
  };

  return (
    <div className="page page-narrow">
      <div className="page-header">
        <h1 className="page-title">
          {isEdit ? 'Edit Document' : 'New Document'}
        </h1>
        {onClose && (
          <button
            type="button"
            className="btn btn-ghost"
            aria-label="Close"
            onClick={onClose}
          >
            &times;
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="form-panel">
        <div className="form-group">
          <label htmlFor="title">Document Title *</label>
          <input
            type="text"
            id="title"
            name="title"
            value={formData.title}
            onChange={handleChange}
            placeholder="e.g. Q3 Marketing Plan"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="workspaceId">Workspace *</label>
          <select
            id="workspaceId"
            name="workspaceId"
            value={formData.workspaceId}
            onChange={handleChange}
            required
            disabled={isEdit}
          >
            <option value="">Select a workspace</option>
            {workspaces.map((workspace) => (
              <option key={workspace.id} value={workspace.id}>
                {workspace.name}
              </option>
            ))}
          </select>
          {workspaces.length === 0 && (
            <p className="form-hint">
              No workspaces found. Create a workspace first.
            </p>
          )}
        </div>

        {!isEdit && (
          <div className="form-group">
            <label htmlFor="content">Content</label>
            <textarea
              id="content"
              name="content"
              rows={10}
              value={formData.content}
              onChange={handleChange}
              placeholder="Write the content of your document here. It will be saved as version 1 — you can revise it and submit it for review from the document editor."
            />
            <p className="form-hint">
              Optional — you can also add or revise content later in the
              document editor.
            </p>
          </div>
        )}

        <div className="form-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose || (() => navigate('/documents'))}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving
              ? 'Saving...'
              : isEdit
              ? 'Update Document'
              : 'Create Document'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default DocumentForm;