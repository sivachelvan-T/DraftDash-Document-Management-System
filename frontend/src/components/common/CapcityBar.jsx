import React from 'react';

/**
 * Capacity bar — shows used vs limit for a workspace.
 * Props: used (number), limit (number), label (string)
 */
function CapcityBar({ used = 0, limit = 0, label = 'Capacity' }) {
  const safeLimit = limit && limit > 0 ? limit : 0;
  const percent =
    safeLimit > 0 ? Math.min(100, Math.round((used / safeLimit) * 100)) : 0;

  const level =
    percent >= 90 ? 'capcity-danger' : percent >= 70 ? 'capcity-warning' : 'capcity-ok';

  return (
    <div className="capcity-bar">
      <div className="capcity-bar-header">
        <span className="capcity-bar-label">{label}</span>
        <span className="capcity-bar-value">
          {used} / {safeLimit || '∞'}
        </span>
      </div>
      <div className="capcity-bar-track">
        <div
          className={`capcity-bar-fill ${level}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

export default CapcityBar;