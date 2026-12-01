import { configureStore } from '@reduxjs/toolkit';
import authReducer, { logout } from './slices/authSlice';
import workspaceReducer from './slices/workspaceSlice';
import documentReducer from './slices/documentSlice';
import reviewReducer from './slices/reviewSlice';
import versionReducer from './slices/versionSlice';
import auditReducer from './slices/auditSlice';
import { notify } from '../components/Notification';

const store = configureStore({
  reducer: {
    auth: authReducer,
    workspaces: workspaceReducer,
    documents: documentReducer,
    reviews: reviewReducer,
    versions: versionReducer,
    audit: auditReducer,
  },
});

// The backend answers 401 when the JWT is missing/expired/invalid. When that
// happens the axios interceptor clears localStorage and raises this event so
// the whole app logs out cleanly (redirect to /login) instead of staying on a
// broken page showing "Failed to load/delete ..." while looking logged in.
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('auth:unauthorized', () => {
    store.dispatch(logout());
    try {
      notify('Your session has expired — please log in again', 'error');
    } catch (e) {
      // notification UI not mounted (e.g. tests) — safe to ignore
    }
  });
}

export default store;