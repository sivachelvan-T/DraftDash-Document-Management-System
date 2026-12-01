import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import {
  fetchWorkspaceById,
  createWorkspace,
  updateWorkspace,
} from '../../store/slices/workspaceSlice';
import { notify } from '../Notification';

function WorkspaceForm() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);

  const { current } = useSelector((state) => state.workspaces);
  const user = useSelector((state) => state.auth.user);

  // Only PROJECT_DIRECTOR may assign a different owner.
  // For everyone else, their own ID is the default owner (enforced by backend).
  const isDirector = user?.role === 'PROJECT_DIRECTOR';

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    capacityLimit: 10,
    ownerId: '',
  });

  useEffect(() => {
    if (isEdit) {
      dispatch(fetchWorkspaceById(id));
    }
  }, [dispatch, id, isEdit]);

  useEffect(() => {
    if (isEdit && current) {
      setFormData({
        name: current.name || '',
        description: current.description || '',
        capacityLimit: current.capacityLimit || 10,
        ownerId: current.owner?.id || '',
      });
    }
  }, [isEdit, current]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const payload = {
      name: formData.name,
      description: formData.description,
      capacityLimit: Number(formData.capacityLimit) || null,
      // Only the PROJECT_DIRECTOR can assign another owner; for all other
      // roles the backend defaults the owner to the creating user.
      ownerId: isDirector && formData.ownerId ? Number(formData.ownerId) : null,
    };

    const action = isEdit
      ? dispatch(updateWorkspace({ id, data: payload }))
      : dispatch(createWorkspace(payload));

    action.then((res) => {
      if (res.meta.requestStatus === 'fulfilled') {
        notify(`Workspace ${isEdit ? 'updated' : 'created'} successfully`);
        navigate('/workspaces');
      } else {
        notify(res.payload || 'Something went wrong', 'error');
      }
    });
  };

  return (
    <div className="page page-narrow">
      <div className="page-header">
        <h1 className="page-title">
          {isEdit ? 'Edit Workspace' : 'New Workspace'}
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="form-panel">
        <div className="form-group">
          <label htmlFor="name">Workspace Name *</label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="e.g. Marketing Content"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            name="description"
            rows="4"
            value={formData.description}
            onChange={handleChange}
            placeholder="What is this workspace for?"
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="capacityLimit">Capacity Limit</label>
            <input
              type="number"
              id="capacityLimit"
              name="capacityLimit"
              min="1"
              value={formData.capacityLimit}
              onChange={handleChange}
            />
          </div>

          {isDirector ? (
            <div className="form-group">
              <label htmlFor="ownerId">Owner ID (optional)</label>
              <input
                type="number"
                id="ownerId"
                name="ownerId"
                value={formData.ownerId}
                onChange={handleChange}
                placeholder="User ID of the owner"
              />
              <p className="form-hint">
                As PROJECT_DIRECTOR you may assign any user ID as owner.
                Leave empty to own it yourself.
              </p>
            </div>
          ) : (
            <div className="form-group">
              <label htmlFor="ownerId">Owner</label>
              <input
                type="text"
                id="ownerId"
                value={user?.username || 'You'}
                readOnly
                disabled
              />
              <p className="form-hint">
                You will be the owner of this workspace.
              </p>
            </div>
          )}
        </div>

        <div className="form-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/workspaces')}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            {isEdit ? 'Update Workspace' : 'Create Workspace'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default WorkspaceForm;