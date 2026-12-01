import React, { useState } from 'react';

/**
 * Password input with an eye toggle to show/hide the text.
 * Drop-in replacement for <input type="password" ... /> — forwards all
 * standard input props (id, name, value, onChange, placeholder, required...).
 *
 * The toggle button carries its accessible name via `title` only (NOT
 * aria-label): title still feeds the accessible name for
 * getByRole('button', { name: /password/i }), but keeps label-text queries
 * like getByLabelText(/Password/i) matching only the <input> itself.
 */
function PasswordInput({ ...inputProps }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="password-input-wrap">
      <input
        {...inputProps}
        type={visible ? 'text' : 'password'}
      />
      <button
        type="button"
        className="password-toggle-btn"
        onClick={() => setVisible((v) => !v)}
        title={visible ? 'Hide password' : 'Show password'}
        tabIndex={-1}
      >
        {/* eye / eye-with-slash */}
        {visible ? (
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
            <line x1="1" y1="1" x2="23" y2="23" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        )}
      </button>
    </div>
  );
}

export default PasswordInput;