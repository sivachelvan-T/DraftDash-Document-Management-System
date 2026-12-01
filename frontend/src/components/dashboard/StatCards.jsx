import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Grid of clickable stat cards with descriptions.
 * Props: stats = [{ label, value, icon, accent, to, desc }]
 */
function StatCards({ stats = [] }) {
  return (
    <div className="stat-cards">
      {stats.map((stat) => {
        const content = (
          <>
            <div className="stat-chip">{stat.icon || '📊'}</div>
            <span className="stat-label">{stat.label}</span>
            <span className="stat-value">{stat.value ?? 0}</span>
            {stat.desc && <span className="stat-desc">{stat.desc}</span>}
          </>
        );

        return stat.to ? (
          <Link
            key={stat.label}
            to={stat.to}
            className={`stat-card stat-${stat.accent || 'blue'} stat-link`}
          >
            {content}
          </Link>
        ) : (
          <div key={stat.label} className={`stat-card stat-${stat.accent || 'blue'}`}>
            {content}
          </div>
        );
      })}
    </div>
  );
}

export default StatCards;