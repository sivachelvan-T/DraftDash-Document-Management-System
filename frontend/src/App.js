import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import './App.css';

import ErrorHandler from './components/ErrorHandler';
import Notification from './components/Notification';
import Login from './components/Login';
import Navbar from './components/layout/Navbar';

import Dashboard from './components/dashboard/Dashboard';

import WorkspaceList from './components/workspace/WorkspaceList';
import WorkspaceForm from './components/workspace/WorkspaceForm';
import WorkspaceDetail from './components/workspace/WorkspaceDetail';

import DocumentList from './components/document/DocumentList';
import DocumentForm from './components/document/DocumentForm';
import DocumentEditor from './components/document/DocumentEditor';
import AllDocumentsList from './components/documents/DocumentList';

import ReviewList from './components/review/ReviewList';

import VersionList from './components/version/VersionList';

import AuditLogList from './components/audit/AuditLogList';

import Settings from './components/settings/Settings';
import UserManagement from './components/admin/UserManagement';
import Invitations from './components/workspace/Invitations';
import InviteMember from './components/workspace/InviteMember';

function RootRedirect() {
  const token = useSelector((state) => state.auth.token);
  // Authenticated users land on the dashboard; guests on the login page
  return <Navigate to={token ? '/dashboard' : '/login'} replace />;
}

function ProtectedRoute({ children }) {
  const token = useSelector((state) => state.auth.token);
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return (
    <>
      <div className="app-bg-decoration" aria-hidden="true" />
      <Navbar />
      <main className="app-main">{children}</main>
    </>
  );
}

function App() {
  return (
    <ErrorHandler>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Notification />
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />

        <Route path="/workspaces" element={<ProtectedRoute><WorkspaceList /></ProtectedRoute>} />
        <Route path="/workspaces/new" element={<ProtectedRoute><WorkspaceForm /></ProtectedRoute>} />
        <Route path="/workspaces/:id" element={<ProtectedRoute><WorkspaceDetail /></ProtectedRoute>} />
        <Route path="/workspaces/:id/edit" element={<ProtectedRoute><WorkspaceForm /></ProtectedRoute>} />

        <Route path="/documents" element={<ProtectedRoute><DocumentList /></ProtectedRoute>} />
        <Route path="/documents/all" element={<ProtectedRoute><AllDocumentsList /></ProtectedRoute>} />
        <Route path="/documents/new" element={<ProtectedRoute><DocumentForm /></ProtectedRoute>} />
        {/* Edit now opens the full editor (title + content + version commits) */}
        <Route path="/documents/:id/edit" element={<ProtectedRoute><DocumentEditor /></ProtectedRoute>} />
        <Route path="/documents/:id/editor" element={<ProtectedRoute><DocumentEditor /></ProtectedRoute>} />

        <Route path="/reviews" element={<ProtectedRoute><ReviewList /></ProtectedRoute>} />

        <Route path="/versions" element={<ProtectedRoute><VersionList /></ProtectedRoute>} />

        <Route path="/audit-logs" element={<ProtectedRoute><AuditLogList /></ProtectedRoute>} />

        {/* Profile (formerly Settings) — shows the user's own ID and details */}
        <Route path="/profile" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
        <Route path="/users" element={<ProtectedRoute><UserManagement /></ProtectedRoute>} />
        <Route path="/invitations" element={<ProtectedRoute><Invitations /></ProtectedRoute>} />
        <Route path="/invitations/new" element={<ProtectedRoute><InviteMember /></ProtectedRoute>} />

        {/* Home (/) resolves by auth state: dashboard for logged-in users, login for guests */}
        <Route path="/" element={<RootRedirect />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
      </BrowserRouter>
    </ErrorHandler>
  );
}

export default App;