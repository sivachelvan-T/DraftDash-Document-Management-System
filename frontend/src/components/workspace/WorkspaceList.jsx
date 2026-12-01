import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { fetchWorkspaces, deleteWorkspace } from '../../store/slices/workspaceSlice';
import { fetchDocuments } from '../../store/slices/documentSlice';
import SearchfilterBar from '../common/SearchfilterBar';
import EmptyState from '../common/EmptyState';
import CapcityBar from '../common/CapcityBar';
import { notify } from '../Notification';

const STATUS_OPTIONS = ['ACTIVE', 'INACTIVE', 'ARCHIVED'];

function WorkspaceList() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items: workspaces, loading, error } = useSelector((state) => state.workspaces);
  const documents = useSelector((state) => state.documents.items);
  const user = useSelector((state) => state.auth.user);

  // Role permissions:
  // - CONTENT_CREATOR: create/edit workspaces (no delete — director only)
  // - QUALITY_REVIEWER / GUEST_OBSERVER: view only
  // - PROJECT_DIRECTOR: full control (create/edit/delete)
  const isDirector = user?.role === 'PROJECT_DIRECTOR';
  const canCreate = isDirector || user?.role === 'CONTENT_CREATOR';
  const canEdit = canCreate;
  const canDelete = isDirector;

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    dispatch(fetchWorkspaces());
    dispatch(fetchDocuments());
  }, [dispatch]);

  const handleDelete = (id, name) => {
    if (window.confirm(`Delete workspace "${name}"? This cannot be undone.`)) {
      dispatch(deleteWorkspace(id)).then((res) => {
        if (res.meta.requestStatus === 'fulfilled') {
          notify('Workspace deleted successfully');
        } else {
          notify(res.payload || 'Failed to delete workspace', 'error');
        }
      });
    }
  };

  const docCount = (workspaceId) =>
    documents.filter(
      (d) => (d.workspace?.id || d.workspaceId) === workspaceId
    ).length;

  const filtered = workspaces.filter((w) => {
    const matchesSearch = w.name?.toLowerCase().includes(searchTerm.toLowerCase());
    const status = w.status?.status || w.status;
    const matchesFilter = !statusFilter || status === statusFilter;
    return matchesSearch && matchesFilter;
  });

  if (loading) return <div className="page"><p className="loading-text">Loading workspaces...</p></div>;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Workspaces</h1>
          <p className="page-subtitle">Organize your documents into team workspaces.</p>
        </div>
        {canCreate && (
          <Link to="/workspaces/new" className="btn btn-primary">
            + New Workspace
          </Link>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <SearchfilterBar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        placeholder="Search workspaces by name..."
        filterValue={statusFilter}
        onFilterChange={setStatusFilter}
        filterOptions={STATUS_OPTIONS}
        filterLabel="All statuses"
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon="🗂️"
          title="No workspaces found"
          message={
            workspaces.length === 0
              ? 'Create your first workspace to start organizing documents.'
              : 'No workspaces match your search criteria.'
          }
          action={
            canCreate && (
              <Link to="/workspaces/new" className="btn btn-primary">
                Create Workspace
              </Link>
            )
          }
        />
      ) : (
        <div className="card-grid">
          {filtered.map((workspace) => (
            <div key={workspace.id} className="card workspace-card">
              <div className="card-header">
                <h3 className="card-title">{workspace.name}</h3>
                <span className={`badge badge-${(workspace.status?.status || workspace.status || '').toLowerCase()}`}>
                  {workspace.status?.status || workspace.status || 'N/A'}
                </span>
              </div>
              <p className="card-desc">{workspace.description || 'No description'}</p>
              <CapcityBar
                used={docCount(workspace.id)}
                limit={workspace.capacityLimit}
                label="Documents"
              />
              <div className="card-footer">
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => navigate(`/workspaces/${workspace.id}`)}
                >
                  View
                </button>
                {canEdit && (
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => navigate(`/workspaces/${workspace.id}/edit`)}
                  >
                    Edit
                  </button>
                )}
                {canDelete && (
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDelete(workspace.id, workspace.name)}
                  >
                    Delete
                  </button>
                )}
                {!canEdit && !canDelete && (
                  <span className="row-subtitle">View only</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default WorkspaceList;