import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { NavLink } from 'react-router-dom';
import userService from '../../services/userService';

/**
 * Persistent left navigation sidebar.
 * Rendered by ProtectedRoute so the menu stays visible on every page —
 * clicking an option navigates while all other options remain shown.
 */
function SideBar() {
  const { user } = useSelector((state) => state.auth);
  const [invitations, setInvitations] = useState([]);

  useEffect(() => {
    // Pending invitations badge (fails silently)
    userService
      .getMyInvitations()
      .then(setInvitations)
      .catch(() => {});
  }, []);

  const pendingInvitations = invitations.filter(
    (i) => i.status === 'PENDING'
  ).length;

  // Role-based access:
  // - Reviews (approve/reject) are for QUALITY_REVIEWER, PROJECT_DIRECTOR
  // - Audit Logs are for PROJECT_DIRECTOR only
  const isDirector = user?.role === 'PROJECT_DIRECTOR';
  const canReview =
    user?.role === 'QUALITY_REVIEWER' || isDirector;

  const sidebarOptions = [
    // Home resolves to the dashboard for logged-in users (never back to /login)
    { to: '/dashboard', icon: '🏠', label: 'Home', end: true },
    { to: '/documents', icon: '📄', label: 'Documents' },
    { to: '/workspaces', icon: '🗂️', label: 'Workspaces' },
  ];

  // Only roles that can approve/reject documents see the Reviews option
  if (canReview) {
    sidebarOptions.push({ to: '/reviews', icon: '✅', label: 'Reviews' });
  }

  // Invitations inbox: for non-director roles. The PROJECT_DIRECTOR sees all
  // workspaces anyway, so an invitations inbox is unnecessary for them.
  if (!isDirector) {
    sidebarOptions.push(
      {
        to: '/invitations',
        icon: '📨',
        label: pendingInvitations > 0
          ? `Invitations (${pendingInvitations})`
          : 'Invitations',
        badge: pendingInvitations > 0,
      },
    );
  }

  // Audit Logs: only PROJECT_DIRECTOR
  if (isDirector) {
    sidebarOptions.push({ to: '/audit-logs', icon: '📋', label: 'Audit Logs' });
  }

  // Project Director manages users (create users of any role)
  if (isDirector) {
    sidebarOptions.push({ to: '/users', icon: '👥', label: 'Users' });
  }

  return (
    <aside className="dashboard-sidebar">
      <div className="sidebar-card">
        <div className="sidebar-header">
          <span className="sidebar-avatar">
            {(user?.username || 'U').charAt(0).toUpperCase()}
            <span className="sidebar-online" title="Online" />
          </span>
          <div>
            <p className="sidebar-name">{user?.username || 'User'}</p>
            <p className="sidebar-role">
              {(user?.role || 'MEMBER').replace(/_/g, ' ')}
            </p>
          </div>
        </div>

        <nav className="sidebar-nav">
          {sidebarOptions.map((option) => (
            <NavLink
              key={option.to + option.label}
              to={option.to}
              end={option.end}
              className={({ isActive }) =>
                `sidebar-link${isActive ? ' active' : ''}`
              }
            >
              <span className="sidebar-link-icon" aria-hidden="true">
                {option.icon}
              </span>
              <span className="sidebar-link-label">{option.label}</span>
              {option.badge && <span className="sidebar-badge" />}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-promo">
          <span className="sidebar-promo-icon">👑</span>
          <div>
            <strong>DraftDash Pro</strong>
            <span>Streamline. Collaborate. Approve.</span>
          </div>
        </div>
      </div>
    </aside>
  );
}

export default SideBar;