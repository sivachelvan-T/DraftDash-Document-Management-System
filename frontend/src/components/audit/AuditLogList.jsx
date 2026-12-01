import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchAuditLogs } from '../../store/slices/auditSlice';
import SearchfilterBar from '../common/SearchfilterBar';
import EmptyState from '../common/EmptyState';

const ACTION_OPTIONS = ['CREATE', 'UPDATE', 'DELETE', 'REVIEW', 'LOGIN'];

function AuditLogList() {
  const dispatch = useDispatch();
  const { items: logs, loading, error } = useSelector((state) => state.audit);

  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState('');

  useEffect(() => {
    dispatch(fetchAuditLogs());
  }, [dispatch]);

  const getActorName = (log) =>
    log.actor?.username || log.actor?.email || 'System';

  const filtered = logs.filter((log) => {
    const haystack = `${log.description || ''} ${log.targetEntity || ''} ${getActorName(log)}`;
    const matchesSearch = haystack.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = !actionFilter || log.actionType === actionFilter;
    return matchesSearch && matchesFilter;
  });

  if (loading) return <div className="page"><p className="loading-text">Loading audit logs...</p></div>;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Audit Logs</h1>
          <p className="page-subtitle">Full trace of every action performed in the system.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <SearchfilterBar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        placeholder="Search logs by description, entity or actor..."
        filterValue={actionFilter}
        onFilterChange={setActionFilter}
        filterOptions={ACTION_OPTIONS}
        filterLabel="All actions"
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon="📜"
          title="No audit logs found"
          message={
            logs.length === 0
              ? 'Actions will be recorded here as the system is used.'
              : 'No logs match your search criteria.'
          }
        />
      ) : (
        <div className="table-panel">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Actor</th>
                <th>Action</th>
                <th>Target</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((log) => (
                <tr key={log.id}>
                  <td>#{log.id}</td>
                  <td>{getActorName(log)}</td>
                  <td>
                    <span className={`badge activity-${String(log.actionType || '').toLowerCase()}`}>
                      {log.actionType || 'EVENT'}
                    </span>
                  </td>
                  <td>
                    {log.targetEntity
                      ? `${log.targetEntity} #${log.targetId ?? '-'}`
                      : '-'}
                  </td>
                  <td className="table-feedback">{log.description || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AuditLogList;