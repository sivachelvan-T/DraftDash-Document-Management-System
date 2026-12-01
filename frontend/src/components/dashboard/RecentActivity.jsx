import React from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../common/EmptyState';

/**
 * Recent activity feed backed by audit logs, rendered as a timeline.
 * Props: logs (array of audit log objects), max (number of entries to show)
 */
function RecentActivity({ logs = [], max = 6 }) {
  const recent = logs.slice(0, max);

  return (
    <div className="panel activity-panel">
      <div className="panel-head">
        <div className="panel-head-left">
          <span className="panel-head-icon">⚡</span>
          <div>
            <h3 className="panel-title">Recent Activity</h3>
            <p className="panel-subtitle">
              Latest actions across your documents and workspaces
            </p>
          </div>
        </div>
        <Link to="/audit-logs" className="panel-link">
          View All
        </Link>
      </div>

      {recent.length === 0 ? (
        <EmptyState
          icon="🕐"
          title="No activity yet"
          message="Actions like creating workspaces or documents will appear here."
        />
      ) : (
        <ul className="activity-timeline">
          {recent.map((log) => {
            const type = String(log.actionType || 'EVENT').toUpperCase();
            return (
              <li key={log.id} className="timeline-item">
                <span className={`timeline-dot timeline-${type.toLowerCase()}`}>
                  {type.startsWith('CREATE')
                    ? '🟢'
                    : type.startsWith('REVIEW')
                      ? '🟡'
                      : type.startsWith('DELETE')
                        ? '🔴'
                        : '🔵'}
                </span>
                <div className="timeline-body">
                  <div className="timeline-top">
                    <span className={`activity-badge activity-${type.toLowerCase()}`}>
                      {type}
                    </span>
                    <p className="activity-desc">
                      {log.description ||
                        `${type} on ${log.targetEntity || 'record'} #${log.targetId ?? ''}`}
                    </p>
                  </div>
                  <span className="activity-meta">
                    by {log.actor?.username || log.actor?.email || 'System'}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default RecentActivity;