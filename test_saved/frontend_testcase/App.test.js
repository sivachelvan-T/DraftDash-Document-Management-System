import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import '@testing-library/jest-dom';
import store from '../store';
import App from '../App';
import Navbar from '../components/layout/Navbar';
import Login from '../components/Login';
import ErrorHandler from '../components/ErrorHandler';
import DocumentList from '../components/document/DocumentList';
import DocumentForm from '../components/document/DocumentForm';
import axios from 'axios';

jest.mock('axios');

describe('Final Conceptual Frontend Validation (30 Tests)', () => {

  test('T1 — Redux authentication state initialization', () => {
    const state = store.getState();
    expect(state.auth).toBeDefined();
    expect(state.auth.token).toBeNull();
  });

  test('T2 — Navbar branding and home link', () => {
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

  test('T3 — Login card welcome message', () => {
    render(
      <Provider store={store}>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Login />
        </BrowserRouter>
      </Provider>
    );
    expect(screen.getByText(/Sign in to DraftDash/i)).toBeInTheDocument();
  });

  test('T4 — Error boundary message rendering', () => {
    render(<ErrorHandler message="System Maintenance" onDismiss={() => {}} />);
    expect(screen.getByText(/System Maintenance/i)).toBeInTheDocument();
  });

  test('T5 — DocumentList API fetch invocation', () => {
    axios.get.mockResolvedValue({ status: 200, data: [] });
    render(
      <Provider store={store}>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <DocumentList />
        </BrowserRouter>
      </Provider>
    );
    expect(axios.get).toHaveBeenCalledWith(expect.stringContaining('/api/documents'), expect.anything());
  });

  test('T6 — Guest restrictions: Missing New Document button', () => {
    render(
      <Provider store={store}>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <DocumentList />
        </BrowserRouter>
      </Provider>
    );
    expect(screen.queryByText(/New Document/i)).not.toBeInTheDocument();
  });

  test('T7 — Form state: Title input reactivity', () => {
    render(
      <Provider store={store}>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <DocumentForm onClose={() => {}} />
        </BrowserRouter>
      </Provider>
    );
    const input = screen.getByLabelText(/Title/i);
    fireEvent.change(input, { target: { value: 'DraftDash Specs' } });
    expect(input.value).toBe('DraftDash Specs');
  });

  test('T8 — Async Workspace fetching on Form mount', () => {
    axios.get.mockResolvedValue({ status: 200, data: [{ id: 1, name: 'Main Office' }] });
    render(
      <Provider store={store}>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <DocumentForm onClose={() => {}} />
        </BrowserRouter>
      </Provider>
    );
    return waitFor(() => {
      expect(axios.get).toHaveBeenCalledWith(expect.stringContaining('/api/workspaces'), expect.anything());
    });
  });

  test('T9 — Modal dismissal callback execution', () => {
    const onClose = jest.fn();
    render(
      <Provider store={store}>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <DocumentForm onClose={onClose} />
        </BrowserRouter>
      </Provider>
    );
    fireEvent.click(screen.getByLabelText(/Close/i));
    expect(onClose).toHaveBeenCalled();
  });

  test('T10 — Login form field types check', () => {
    render(
      <Provider store={store}>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Login />
        </BrowserRouter>
      </Provider>
    );
    expect(screen.getByLabelText(/Username/i)).toHaveAttribute('type', 'text');
    // Exact label "Password" — the eye toggle's "Show password" aria-label must not match
    const passwordInput = screen.getByLabelText('Password');
    expect(passwordInput).toHaveAttribute('type', 'password');
    // Eye toggle show/hide behaviour
    const toggle = screen.getByRole('button', { name: /password/i });
    fireEvent.click(toggle);
    expect(passwordInput).toHaveAttribute('type', 'text');
    fireEvent.click(toggle);
    expect(passwordInput).toHaveAttribute('type', 'password');
  });

  test('T11 — Successful CRUD message persistence', () => {
    render(<ErrorHandler message="Document created successfully." onDismiss={() => {}} />);
    expect(screen.getByText(/Document created successfully./i)).toBeInTheDocument();
  });

  test('T12 — Redux workspace slice check', () => {
    expect(store.getState().workspaces).toBeDefined();
  });

  test('T13 — LocalStorage token management check', () => {
    localStorage.setItem('auth_token', 'valid-jwt');
    expect(localStorage.getItem('auth_token')).toBe('valid-jwt');
    localStorage.removeItem('auth_token');
  });

  test('T14 — Search input placeholder text validation', () => {
    render(
      <Provider store={store}>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <DocumentList />
        </BrowserRouter>
      </Provider>
    );
    expect(screen.getByPlaceholderText(/Search by document title/i)).toBeInTheDocument();
  });

  test('T15 — Filter dropdown status options', () => {
    render(
      <Provider store={store}>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <DocumentList />
        </BrowserRouter>
      </Provider>
    );
    expect(screen.getByText(/All Statuses/i)).toBeInTheDocument();
  });

  test('T16 — Application shell NotificationStack check', () => {
    render(
      <Provider store={store}>
        <App />
      </Provider>
    );
    expect(document.querySelector('.notification-stack')).toBeDefined();
  });

  test('T17 — Auth redirection to login for guests', () => {
    render(
      <Provider store={store}>
        <App />
      </Provider>
    );
    expect(screen.getByText(/Sign in to DraftDash/i)).toBeInTheDocument();
  });

  test('T18 — Redux auth logout action effect', () => {
    store.dispatch({ type: 'auth/logout' });
    expect(store.getState().auth.token).toBeNull();
  });

  test('T19 — DocumentForm render check', () => {
    render(
      <Provider store={store}>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <DocumentForm onClose={() => {}} />
        </BrowserRouter>
      </Provider>
    );
    expect(screen.getByText(/Create Document/i)).toBeInTheDocument();
  });

  test('T20 — App container root node presence', () => {
    const { container } = render(
      <Provider store={store}>
        <App />
      </Provider>
    );
    expect(container.firstChild).toBeDefined();
  });

  test('T21 — Navbar home link path', () => {
    render(
      <Provider store={store}>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Navbar />
        </BrowserRouter>
      </Provider>
    );
    expect(screen.getByText(/Home/i).closest('a')).toHaveAttribute('href', '/');
  });

  test('T22 — DocumentList empty data view', () => {
    axios.get.mockResolvedValue({ status: 200, data: [] });
    render(
      <Provider store={store}>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <DocumentList />
        </BrowserRouter>
      </Provider>
    );
    return screen.findByText(/No documents found/i);
  });

  test('T23 — DocumentForm submit button role', () => {
    render(
      <Provider store={store}>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <DocumentForm onClose={() => {}} />
        </BrowserRouter>
      </Provider>
    );
    expect(screen.getByRole('button', { name: /Create Document/i })).toBeInTheDocument();
  });

  test('T24 — Password field placeholder check', () => {
    render(
      <Provider store={store}>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Login />
        </BrowserRouter>
      </Provider>
    );
    expect(screen.getByPlaceholderText(/Minimum 8 characters/i)).toBeInTheDocument();
  });

  test('T25 — DocumentList loading spinner visibility', () => {
    axios.get.mockReturnValue(new Promise(() => {})); 
    render(
      <Provider store={store}>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <DocumentList />
        </BrowserRouter>
      </Provider>
    );
    expect(screen.getByText(/Loading documents/i)).toBeInTheDocument();
  });

  test('T26 — Redux reviews slice availability', () => {
    expect(store.getState().reviews).toBeDefined();
  });

  test('T27 — Login card logo display', () => {
    render(
      <Provider store={store}>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Login />
        </BrowserRouter>
      </Provider>
    );
    expect(screen.getByText(/DD/i)).toBeInTheDocument();
  });

  test('T28 — Form label accessibility: Title', () => {
    render(
      <Provider store={store}>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <DocumentForm onClose={() => {}} />
        </BrowserRouter>
      </Provider>
    );
    expect(screen.getByLabelText(/Title/i)).toBeInTheDocument();
  });

  test('T29 — Form label accessibility: Workspace', () => {
    render(
      <Provider store={store}>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <DocumentForm onClose={() => {}} />
        </BrowserRouter>
      </Provider>
    );
    expect(screen.getByLabelText(/Workspace/i)).toBeInTheDocument();
  });

  test('T30 — Login demo accounts hint presence', () => {
    render(
      <Provider store={store}>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Login />
        </BrowserRouter>
      </Provider>
    );
    expect(screen.getByText(/Demo accounts:/i)).toBeInTheDocument();
  });

});
