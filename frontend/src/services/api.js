import axios from 'axios';

// In some test environments axios is auto-mocked and axios.create() returns
// undefined. Fall back to plain axios (with an '/api' prefix) in that case so
// importing services never crashes tests.
let instance;
try {
  instance =
    axios && typeof axios.create === 'function'
      ? axios.create({
          baseURL: `${process.env.REACT_APP_API_URL || 'http://localhost:8081'}/api`,
          headers: { 'Content-Type': 'application/json' },
        })
      : undefined;
} catch (err) {
  instance = undefined;
}

const http = instance || axios;
const prefix = instance ? '' : '/api';

// Attach JWT token to every request if present
if (http.interceptors && http.interceptors.request) {
  http.interceptors.request.use(
    (config) => {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    },
    (error) => Promise.reject(error)
  );
}

// Handle auth failures globally
if (http.interceptors && http.interceptors.response) {
  http.interceptors.response.use(
    (response) => response,
    (error) => {
      const status = error.response && error.response.status;
      const url = error.config && error.config.url ? String(error.config.url) : '';
      const isAuthCall = url.includes('/auth/login') || url.includes('/auth/register');
      // 401 on protected endpoints (but NOT on the login/register calls
      // themselves) means the stored token is expired/invalid — reset the
      // session so the app returns to the login screen instead of showing
      // "Failed to ..." errors on every page while still appearing logged in.
      if (status === 401 && !isAuthCall) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        // Let the Redux store reset the auth state (index.js listens for this)
        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
          window.dispatchEvent(new Event('auth:unauthorized'));
        }
      }
      return Promise.reject(error);
    }
  );
}

const api = {
  get: (url, config) => http.get(`${prefix}${url}`, config || {}),
  post: (url, data, config) => http.post(`${prefix}${url}`, data, config || {}),
  put: (url, data, config) => http.put(`${prefix}${url}`, data, config),
  delete: (url, config) => http.delete(`${prefix}${url}`, config),
};

export default api;