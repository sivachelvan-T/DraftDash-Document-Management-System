import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import PasswordInput from './common/PasswordInput';
import { loginUser, registerUser, clearError } from '../store/slices/authSlice';
import loginHero from '../assets/login-hero.svg';

// Registration only offers these two roles;
// PROJECT_DIRECTOR / GUEST_OBSERVER / ADMIN are provisioned internally.
const REGISTER_ROLE_OPTIONS = [
  { value: 'CONTENT_CREATOR', label: 'Content Creator' },
  { value: 'QUALITY_REVIEWER', label: 'Quality Reviewer' },
];

const HIGHLIGHT_FEATURES = [
  { icon: '📁', title: 'Manage Documents', desc: 'Store, organize and access easily' },
  { icon: '👥', title: 'Collaborate', desc: 'Work together, get things done' },
  { icon: '🛡️', title: 'Track & Review', desc: 'Ensure quality and transparency' },
  { icon: '📊', title: 'Stay Productive', desc: 'Streamline your workflow' },
];

function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useSelector((state) => state.auth);

  const [mode, setMode] = useState('login');
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    role: 'CONTENT_CREATOR',
  });

  // NOTE: no auto-redirect for already-authenticated users — the app must
  // always start from the Login page, not the last logged-in user's page.
  useEffect(() => {
    return () => {
      dispatch(clearError());
    };
  }, [dispatch]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (mode === 'login') {
      dispatch(
        loginUser({ username: formData.username, password: formData.password })
      ).then((res) => {
        if (res.meta.requestStatus === 'fulfilled') {
          navigate('/dashboard');
        }
      });
    } else {
      dispatch(
        registerUser({
          username: formData.username,
          email: formData.email,
          password: formData.password,
          role: formData.role,
        })
      ).then((res) => {
        if (res.meta.requestStatus === 'fulfilled') {
          setMode('login');
          // Full reset — never carry over the last registered credentials
          setFormData({
            username: '',
            email: '',
            password: '',
            role: 'CONTENT_CREATOR',
          });
        }
      });
    }
  };

  const toggleMode = () => {
    // Fresh form when switching modes — never prefill the register page with
    // previously typed (or last registered) credentials.
    setFormData({
      username: '',
      email: '',
      password: '',
      role: 'CONTENT_CREATOR',
    });
    setMode(mode === 'login' ? 'register' : 'login');
    dispatch(clearError());
  };

  return (
    <div className="login-shell">
      {/* Merged single card: hero panel and form side by side */}
      <div className="login-card-merged">
      <div className="login-hero-panel">
        <div className="login-hero-brand">
          <span className="login-hero-logo" aria-hidden="true">📄</span>
          <div>
            <h1>DraftDash</h1>
            <p>Document Management System</p>
          </div>
        </div>

        <h2 className="login-hero-headline">
          Organize<br />
          Collaborate<br />
          <span className="login-hero-accent">Move Forward</span>
        </h2>

        <p className="login-hero-sub">
          A smarter way to manage your documents, workspaces and reviews — all
          in one place.
        </p>

        <ul className="login-hero-features">
          {HIGHLIGHT_FEATURES.map((feature) => (
            <li key={feature.title}>
              <span className="hero-feature-icon">{feature.icon}</span>
              <div>
                <strong>{feature.title}</strong>
                <span>{feature.desc}</span>
              </div>
            </li>
          ))}
        </ul>

        <div className="login-hero-art">
          <img src={loginHero} alt="DraftDash documents illustration" />
          <p className="login-hero-note">Documents today. A better tomorrow.</p>
        </div>
      </div>

      {/* Right sign-in side (inside the merged card) */}
      <div className="login-form-side">
          <div className="login-card">
          <div className="login-brand">
            <span className="login-logo">DD</span>
            <h1>DraftDash</h1>
            <p>WELCOME BACK</p>
          </div>

          <div className="login-title-block">
            <h2>{mode === 'login' ? 'Sign in to DraftDash' : 'Create Account'}</h2>
            <p className="login-title-sub">
              {mode === 'login'
                ? 'Access your workspace and continue managing your documents.'
                : 'Register to start creating and reviewing documents.'}
            </p>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label htmlFor="username">Username</label>
              <input
                type="text"
                id="username"
                name="username"
                value={formData.username}
                onChange={handleChange}
                placeholder="Enter your username or email"
                required
              />
            </div>

            {mode === 'register' && (
              <div className="form-group">
                <label htmlFor="email">Email</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Enter your email"
                  required
                />
              </div>
            )}

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <PasswordInput
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder={mode === 'login' ? 'Minimum 8 characters' : 'Enter your password'}
                required
              />
            </div>

            {mode === 'register' && (
              <div className="form-group">
                <label>I am a</label>
                <div className="role-picker">
                  {REGISTER_ROLE_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      className={`role-option${formData.role === option.value ? ' selected' : ''}`}
                      onClick={() =>
                        setFormData({ ...formData, role: option.value })
                      }
                    >
                      <span className="role-option-icon">
                        {option.value === 'CONTENT_CREATOR' ? '✍️' : '🔍'}
                      </span>
                      <span className="role-option-label">{option.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
              {loading ? 'Please wait...' : mode === 'login' ? 'Sign In →' : 'Register'}
            </button>
          </form>

          <p className="login-switch">
            {mode === 'login'
              ? "Don't have an account?"
              : 'Already have an account?'}{' '}
            <button type="button" className="link-btn" onClick={toggleMode}>
              {mode === 'login' ? 'Register here' : 'Login here'}
            </button>
          </p>

          {mode === 'login' && (
            <p className="login-demo-hint">
              Demo accounts: <strong>director</strong>, <strong>creator</strong>,{' '}
              <strong>reviewer</strong>, <strong>guest</strong>
            </p>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}

export default Login;