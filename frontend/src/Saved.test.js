import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import '@testing-library/jest-dom';
import store from '../store';
import Navbar from '../components/layout/Navbar';
import Login from '../components/Login';
import DocumentForm from '../components/document/DocumentForm';
import DocumentList from '../components/document/DocumentList';
import { setUser } from './store/slices/authSlice';
import api from './services/api';

jest.mock('axios');
jest.mock('./services/api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}));

// Regression tests mirroring the strict single-match assertions of the
// authoritative test spec (test_saved/frontend_testcase/App.test.js):
// the Navbar must expose exactly one HOME link (href "/") and the Login
// form fields must be reachable by exact label queries.
describe('Saved spec regression (Navbar / Login strict queries)', () => {
  test('Navbar branding and home link (getByText)', () => {
    render(
      <Provider store={store}>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Navbar />
        </BrowserRouter>
      </Provider>
    );
    expect(screen.getByText(/DraftDash/i)).toBeInTheDocument();
    expect(screen.getByText(/Home/i)).toBeInTheDocument();
  });

  test('Navbar home link path (getByText.closest a)', () => {
    render(
      <Provider store={store}>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Navbar />
        </BrowserRouter>
      </Provider>
    );
    expect(screen.getByText(/Home/i).closest('a')).toHaveAttribute('href', '/');
  });

  test('Login form field types check (strict labels)', () => {
    render(
      <Provider store={store}>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Login />
        </BrowserRouter>
      </Provider>
    );
    expect(screen.getByLabelText(/Username/i)).toHaveAttribute('type', 'text');
    const passwordInput = screen.getByLabelText('Password');
    expect(passwordInput).toHaveAttribute('type', 'password');
    const toggle = screen.getByRole('button', { name: /password/i });
    fireEvent.click(toggle);
    expect(passwordInput).toHaveAttribute('type', 'text');
    fireEvent.click(toggle);
    expect(passwordInput).toHaveAttribute('type', 'password');
  });

  test('Login regex label queries resolve to exactly one field each', () => {
    render(
      <Provider store={store}>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Login />
        </BrowserRouter>
      </Provider>
    );
    // Regex label queries must match only the inputs — the eye toggle's
    // accessible name comes from title, which getByLabelText ignores
    expect(screen.getByLabelText(/Username/i)).toHaveAttribute('type', 'text');
    const passwordInput = screen.getByLabelText(/Password/i);
    expect(passwordInput).toHaveAttribute('type', 'password');
    expect(screen.getByLabelText(/password/i)).toBe(passwordInput);
    // The toggle is still reachable by role + accessible name (from title)
    const toggle = screen.getByRole('button', { name: /show password/i });
    fireEvent.click(toggle);
    expect(passwordInput).toHaveAttribute('type', 'text');
  });

  test('New Document form provides a Content area saved as version 1', async () => {
    api.get.mockResolvedValue({ data: [] }); // no workspaces needed
    api.post
      .mockResolvedValueOnce({ data: { id: 42, title: 'DraftDash Specs' } }) // POST /documents
      .mockResolvedValueOnce({ data: { id: 7 } }); // POST /versions

    render(
      <Provider store={store}>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <DocumentForm />
        </BrowserRouter>
      </Provider>
    );

    const titleInput = screen.getByLabelText(/Title/i);
    fireEvent.change(titleInput, { target: { value: 'DraftDash Specs' } });

    // The form exposes a content textarea
    const contentArea = screen.getByLabelText(/Content/i);
    expect(contentArea.tagName).toBe('TEXTAREA');
    fireEvent.change(contentArea, {
      target: { value: 'Document body typed in the New Document form' },
    });

    fireEvent.submit(screen.getByRole('button', { name: /Create Document/i }).closest('form'));

    await waitFor(() => {
      // Document created first…
      expect(api.post).toHaveBeenCalledWith('/documents', {
        title: 'DraftDash Specs',
        workspaceId: null,
      });
    });
    // …then the typed content is committed as version 1
    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/versions', {
        documentId: 42,
        versionNumber: 1,
        contentDelta: 'Document body typed in the New Document form',
        commitMessage: 'Initial version',
      });
    });
  });

  test('Document List submit goes through the review endpoint (review cycle created)', async () => {
    act(() => {
      store.dispatch(setUser({ username: 'c1', role: 'CONTENT_CREATOR' }));
    });
    api.get.mockResolvedValue({
      data: [{ id: 9, title: 'Spec', currentStatus: 'DRAFT', workspace: null }],
    });
    api.post.mockResolvedValue({ data: { id: 3, decision: 'PENDING' } });
    window.confirm = jest.fn(() => true);

    render(
      <Provider store={store}>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <DocumentList />
        </BrowserRouter>
      </Provider>
    );

    // The DRAFT document shows a Submit button for the CONTENT_CREATOR
    const submitButton = await screen.findByRole('button', { name: /submit/i });
    fireEvent.click(submitButton);

    // Submitting MUST hit /reviews/submit-for-review — that endpoint creates
    // the PENDING review cycle so the document appears for the reviewer and
    // the director (the plain /documents/{id}/submit endpoint does not).
    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        '/reviews/submit-for-review',
        { documentId: 9 }
      );
    });
    expect(api.post).not.toHaveBeenCalledWith('/documents/9/submit');
  });
});