import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import userService from '../../services/userService';

/**
 * Top navbar (Kali-style): brand left, uppercase role-gated links centered
 * in a single line, user info right. If all options don't fit, the font
 * size shrinks first; a "MORE ▾" dropdown is used only as a last resort.
 */
function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useSelector((state) => state.auth);
  const [invitations, setInvitations] = useState([]);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef(null);

  // Single-line fitting: 1 = full size, smaller values shrink text/padding
  const [scale, setScale] = useState(1);
  const [overflowStart, setOverflowStart] = useState(null); // null = all fit
  const navRef = useRef(null);
  const brandRef = useRef(null);
  const userRef = useRef(null);
  const measureRef = useRef(null);

  useEffect(() => {
    userService
      .getMyInvitations()
      .then(setInvitations)
      .catch(() => {});
  }, []);

  // Close the More dropdown on outside click
  useEffect(() => {
    const close = (e) => {
      if (moreRef.current && !moreRef.current.contains(e.target)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const pendingInvitations = invitations.filter(
    (i) => i.status === 'PENDING'
  ).length;

  // Role-based access (mirrors backend AccessPolicy)
  const isDirector = user?.role === 'PROJECT_DIRECTOR';
  const canReview = user?.role === 'QUALITY_REVIEWER' || isDirector;

  // Navigation options (PROFILE is excluded — it has its own navbar button)
  const options = [
    { to: '/', label: 'HOME' },
    { to: '/documents', label: 'DOCUMENTS' },
    { to: '/workspaces', label: 'WORKSPACES' },
  ];
  if (canReview) {
    options.push({ to: '/reviews', label: 'REVIEWS' });
  }
  if (!isDirector) {
    options.push({
      to: '/invitations',
      label: pendingInvitations > 0
        ? `INVITATIONS (${pendingInvitations})`
        : 'INVITATIONS',
    });
  }
  if (isDirector) {
    options.push({ to: '/audit-logs', label: 'AUDIT LOGS' });
    options.push({ to: '/users', label: 'USERS' });
  }

  /**
   * Keep every option on a single line: shrink the font first, and only if
   * even the smallest size doesn't fit, move the remainder into "MORE ▾".
   */
  // The hidden measuring row is only needed in a real browser where element
  // widths are measurable. In jsdom (tests) clientWidth is always 0, so the
  // row is never mounted — keeping the DOM free of duplicated link labels.
  const [canMeasure, setCanMeasure] = useState(false);

  useEffect(() => {
    setCanMeasure(
      Boolean(navRef.current && navRef.current.clientWidth > 0)
    );
  }, []);

  /**
   * Keep every option on a single line: shrink the font first, and only if
   * even the smallest size doesn't fit, move the remainder into "MORE ▾".
   */
  useEffect(() => {
    const recompute = () => {
      const measure = measureRef.current;
      const nav = navRef.current;
      const brand = brandRef.current;
      const userEl = userRef.current;
      if (!measure || !nav || !brand || !userEl) return;

      const baseWidths = Array.from(measure.children).map(
        (el) => el.getBoundingClientRect().width
      );
      if (baseWidths.length === 0) return;

      const gaps = (baseWidths.length - 1) * 6;
      const totalBase = baseWidths.reduce((a, b) => a + b, 0) + gaps;
      const available =
        nav.clientWidth - brand.offsetWidth - userEl.offsetWidth - 48;

      // Nothing measurable (e.g. tests) — render everything at full size
      if (available <= 0) {
        setScale(1);
        setOverflowStart(null);
        return;
      }

      if (totalBase <= available) {
        setScale(1);
        setOverflowStart(null);
        return;
      }

      // Shrink: widths scale roughly linearly with font size
      const minScale = 0.6;
      const scaledTotal = totalBase * minScale;
      if (scaledTotal <= available) {
        setScale(Math.max(minScale, available / totalBase));
        setOverflowStart(null);
        return;
      }

      // Last resort: minimum size + "MORE ▾" for the remainder
      setScale(minScale);
      const scaledWidths = baseWidths.map((w) => w * minScale);
      let used = 0;
      let count = 0;
      const moreReserve = 84;
      for (let i = 0; i < scaledWidths.length; i++) {
        used += scaledWidths[i] + (i > 0 ? 6 : 0);
        if (used + moreReserve > available) break;
        count++;
      }
      setOverflowStart(Math.max(count, 1));
    };

    recompute();
    window.addEventListener('resize', recompute);
    return () => window.removeEventListener('resize', recompute);
  });

  const renderLink = (option) => (
    <NavLink
      key={option.to}
      to={option.to}
      end={option.to === '/'}
      className={({ isActive }) => `navbar-link${isActive ? ' active' : ''}`}
      onClick={() => setMoreOpen(false)}
    >
      {option.label}
    </NavLink>
  );

  // Options rendered in the single line vs collapsed into "MORE ▾"
  const visible =
    overflowStart === null ? options : options.slice(0, overflowStart);
  const overflow =
    overflowStart === null ? [] : options.slice(overflowStart);
  const moreActive = overflow.some(
    (o) => o.to !== '/' && location.pathname.startsWith(o.to)
  );

  return (
    <nav className="navbar">
      <div className="navbar-inner" ref={navRef}>
        <Link to="/" className="navbar-brand" ref={brandRef}>
          <span className="navbar-logo">DD</span>
          DraftDash
        </Link>

        <div className="navbar-links" style={{ '--nav-scale': scale }}>
          {visible.map(renderLink)}
          {overflow.length > 0 && (
            <div className="navbar-more" ref={moreRef}>
              <button
                type="button"
                className={`navbar-link navbar-more-btn${moreOpen || moreActive ? ' active' : ''}`}
                onClick={() => setMoreOpen((v) => !v)}
              >
                MORE <span className="navbar-caret">▾</span>
              </button>
              {moreOpen && (
                <div className="navbar-dropdown">
                  {overflow.map(renderLink)}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="navbar-user" ref={userRef}>
          {user && (
            <>
              <span className="navbar-role">{user.role || 'Member'}</span>
              <span className="navbar-username">{user.username || 'User'}</span>
            </>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => navigate('/profile')}
          >
            Profile
          </button>
        </div>

        {/* Hidden measuring row — natural widths of every option.
            Only rendered in real browsers (canMeasure); in tests/jsdom it is
            omitted so link labels are never duplicated in the DOM. */}
        {canMeasure && (
          <div className="navbar-measure" ref={measureRef} aria-hidden="true">
            {options.map((option) => (
              <span key={option.to + option.label} className="navbar-link">
                {option.label}
              </span>
            ))}
          </div>
        )}
      </div>
    </nav>
  );
}

export default Navbar;