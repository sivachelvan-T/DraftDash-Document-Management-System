import React from 'react';

const STATUSES = ['DRAFT', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'ARCHIVED'];

const STATUS_COLORS = {
  DRAFT: '#94a3b8',
  IN_REVIEW: '#f59e0b',
  APPROVED: '#22c55e',
  REJECTED: '#ef4444',
  ARCHIVED: '#64748b',
};

const STATUS_LABELS = {
  DRAFT: 'Draft',
  IN_REVIEW: 'In Review',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  ARCHIVED: 'Archived',
};

/**
 * Donut chart showing distribution of document statuses,
 * with count/percentage legend rows.
 * Props: documents (array of document objects with currentStatus)
 */
function StatusDistributionBar({ documents = [] }) {
  const counts = STATUSES.map((status) => ({
    status,
    count: documents.filter(
      (d) => (d.currentStatus?.status || d.currentStatus) === status
    ).length,
  }));

  const total = counts.reduce((sum, c) => sum + c.count, 0);

  // Build donut segments via stroke-dasharray on a circle (r = 15.9159 => circumference 100)
  const R = 15.9159;
  let offset = 25; // start from top

  const segments = counts
    .filter(({ count }) => count > 0)
    .map(({ status, count }) => {
      const share = (count / total) * 100;
      const dash = `${share} ${100 - share}`;
      const el = (
        <circle
          key={status}
          cx="21"
          cy="21"
          r={R}
          fill="transparent"
          stroke={STATUS_COLORS[status]}
          strokeWidth="6"
          strokeDasharray={dash}
          strokeDashoffset={offset}
          strokeLinecap="butt"
        />
      );
      offset -= share;
      return el;
    });

  return (
    <div className="panel status-panel">
      <div className="panel-head">
        <div className="panel-head-left">
          <span className="panel-head-icon">📊</span>
          <div>
            <h3 className="panel-title">Document Status Distribution</h3>
            <p className="panel-subtitle">
              Overview of all document statuses across your workspaces
            </p>
          </div>
        </div>
      </div>

      {total === 0 ? (
        <p className="panel-empty-text">No documents to display yet.</p>
      ) : (
        <div className="donut-wrap">
          <div className="donut-chart">
            <svg viewBox="0 0 42 42" role="img" aria-label="Document status distribution">
              <circle cx="21" cy="21" r={R} fill="transparent" stroke="#eef0f6" strokeWidth="6" />
              {segments}
            </svg>
            <div className="donut-center">
              <strong>{total}</strong>
              <span>Total<br />Documents</span>
            </div>
          </div>

          <div className="donut-legend">
            {counts.map(({ status, count }) => (
              <div key={status} className="donut-legend-row">
                <span
                  className="legend-dot"
                  style={{ backgroundColor: STATUS_COLORS[status] }}
                />
                <span className="donut-legend-label">
                  {STATUS_LABELS[status]}
                </span>
                <span className="donut-legend-count">{count}</span>
                <span className="donut-legend-pct">
                  {total > 0 ? Math.round((count / total) * 100) : 0}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default StatusDistributionBar;