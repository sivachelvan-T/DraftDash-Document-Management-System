import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchDocuments } from '../../store/slices/documentSlice';
import { fetchWorkspaces } from '../../store/slices/workspaceSlice';
import SearchfilterBar from '../common/SearchfilterBar';
import EmptyState from '../common/EmptyState';

/**
 * Read-only overview of all documents (Documents Overview page).
 */
const STATUS_OPTIONS = ['DRAFT', 'REVIEW', 'APPROVED', 'REJECTED'];

function DocumentList() {
  const dispatch = useDispatch();
  const documents = useSelector((state) => state.documents.items);
  const loading = useSelector((state) => state.documents.loading);
  const workspaces = useSelector((state) => state.workspaces.items);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    dispatch(fetchDocuments());
    dispatch(fetchWorkspaces());
  }, [dispatch]);

  const getStatus = (doc) => doc.currentStatus?.status || doc.currentStatus || '';

  const getWorkspaceName = (doc) =>
    doc.workspace?.name ||
    workspaces.find((w) => w.id === (doc.workspace?.id || doc.workspaceId))?.name ||
    'Unknown';

  const filtered = documents.filter((doc) => {
    const matchesSearch = doc.title?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = !statusFilter || getStatus(doc) === statusFilter;
    return matchesSearch && matchesFilter;
  });

  if (loading) return <div className="page"><p className="loading-text">Loading documents...</p></div>;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">All Documents</h1>
          <p className="page-subtitle">A quick overview of every document across workspaces.</p>
        </div>
      </div>

      <SearchfilterBar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        placeholder="Search documents..."
        filterValue={statusFilter}
        onFilterChange={setStatusFilter}
        filterOptions={STATUS_OPTIONS}
        filterLabel="All statuses"
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon="📄"
          title="No documents found"
          message="Documents will appear here once created."
        />
      ) : (
        <ul className="row-list">
          {filtered.map((doc) => (
            <li key={doc.id} className="row-item">
              <div className="row-main">
                <span className="row-title">{doc.title}</span>
                <span className="row-subtitle">{getWorkspaceName(doc)}</span>
              </div>
              <span className={`badge badge-${getStatus(doc).toLowerCase()}`}>
                {getStatus(doc) || 'N/A'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default DocumentList;