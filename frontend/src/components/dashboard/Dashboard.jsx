import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { fetchWorkspaces } from '../../store/slices/workspaceSlice';
import { fetchDocuments } from '../../store/slices/documentSlice';
import { fetchReviews } from '../../store/slices/reviewSlice';
import { fetchVersions } from '../../store/slices/versionSlice';
import { fetchAuditLogs } from '../../store/slices/auditSlice';
import StatCards from './StatCards';
import RecentActivity from './RecentActivity';
import StatusDistributionBar from './StatusDistributionBar';

function Dashboard() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const workspaces = useSelector((state) => state.workspaces.items);
  const documents = useSelector((state) => state.documents.items);
  const reviews = useSelector((state) => state.reviews.items);
  const versions = useSelector((state) => state.versions.items);
  const auditLogs = useSelector((state) => state.audit.items);

  // Role permissions (mirrors the backend AccessPolicy):
  const isDirector = user?.role === 'PROJECT_DIRECTOR';
  const canReview = user?.role === 'QUALITY_REVIEWER' || isDirector;
  const canManageDocuments = user?.role === 'CONTENT_CREATOR' || isDirector;
  const canViewAudit = isDirector;

  useEffect(() => {
    dispatch(fetchWorkspaces());
    dispatch(fetchDocuments());
    dispatch(fetchVersions());

    if (canReview) {
      dispatch(fetchReviews());
    }
    if (canViewAudit) {
      dispatch(fetchAuditLogs());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  // Stat cards are role-filtered: unauthorized sections are not shown at all,
  // and descriptions only imply actions the role is allowed to perform.
  const stats = [
    {
      label: 'Workspaces',
      value: workspaces.length,
      icon: '🗂️',
      accent: 'indigo',
      to: '/workspaces',
      desc: canManageDocuments ? 'Workspaces you manage' : 'Workspaces you belong to',
    },
    {
      label: 'Documents',
      value: documents.length,
      icon: '📄',
      accent: 'green',
      to: '/documents',
      desc: canManageDocuments ? 'Create and manage files' : 'View documents',
    },
    ...(canReview
      ? [{
          label: 'Reviews',
          value: reviews.length,
          icon: '✅',
          accent: 'pink',
          to: '/reviews',
          desc: user?.role === 'QUALITY_REVIEWER' ? 'Approve / reject versions' : 'Oversee all reviews',
        }]
      : []),
    { label: 'Versions', value: versions.length, icon: '🏷️', accent: 'purple', to: '/versions', desc: 'Track every change' },
  ];

  return (
    <div className="dashboard-content">
      {/* Full-width gradient hero banner */}
      <div className="dash-hero">
        <div className="dash-hero-text">
          <p className="dash-hero-eyebrow">
            {`DRAFTDASH • ${(user?.role || 'MEMBER').replace(/_/g, ' ')}`}
          </p>
          <h1 className="dash-hero-title">
            Welcome back, {user?.username || 'User'} 👋
          </h1>
          <p className="dash-hero-sub">
            Here is an overview of your document management activity.
          </p>
        </div>
        <div className="dash-hero-side">
          <span className="dash-hero-icon" aria-hidden="true">📄</span>
          <span className="dash-hero-chip">{documents.length} Docs</span>
        </div>
      </div>

      {/* Gradient stat cards row */}
      <StatCards stats={stats} />

      {/* Manage action bar */}
      {canManageDocuments && (
        <div className="dash-action-bar">
          <div>
            <h3 className="dash-action-title">Manage Your Documents</h3>
            <p className="dash-action-sub">Add a new document or update existing details.</p>
          </div>
          <Link to="/documents/new" className="btn btn-primary">
            + New Document
          </Link>
        </div>
      )}

      {/* Widgets */}
      <div className="dashboard-grid">
        <StatusDistributionBar documents={documents} />
        {canViewAudit && <RecentActivity logs={auditLogs} />}
        {!canViewAudit && (
          <div className="panel status-panel">
            <div className="panel-head">
              <div className="panel-head-left">
                <span className="panel-head-icon">💡</span>
                <div>
                  <h3 className="panel-title">Quick Tip</h3>
                  <p className="panel-subtitle">Getting started with DraftDash</p>
                </div>
              </div>
            </div>
            <p className="panel-empty-text">
              {canReview
                ? 'Open the Reviews tab to approve or reject submitted document versions.'
                : 'Open your Workspaces to view shared documents and stay up to date.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;