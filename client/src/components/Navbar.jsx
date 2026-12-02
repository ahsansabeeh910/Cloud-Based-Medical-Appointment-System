import { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  FiActivity, FiMenu, FiX, FiHome, FiSearch, FiCalendar,
  FiUser, FiLogOut, FiChevronDown, FiGrid, FiClock, FiSun, FiMoon
} from 'react-icons/fi';
import './Navbar.css';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('mediconnect-theme') || 'light');
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    localStorage.setItem('mediconnect-theme', theme);
  }, [theme]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [navigate]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleLogout = () => {
    logout();
    setDropdownOpen(false);
    navigate('/login');
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const getDashboardPath = () => {
    if (!user) return '/';
    if (user.role === 'admin') return '/admin';
    return user.role === 'doctor' ? '/doctor/dashboard' : '/dashboard';
  };

  return (
    <>
      <nav className={`navbar ${scrolled ? 'scrolled' : ''}`} aria-label="Main Navigation">
        <div className="navbar-inner">
          <Link to="/" className="navbar-logo">
            <span className="navbar-logo-icon"><FiActivity aria-hidden="true" /></span>
            <span className="navbar-logo-text">MediConnect</span>
          </Link>

          <div className="navbar-links">
            <NavLink to="/" end className={({ isActive }) => `navbar-link ${isActive ? 'active' : ''}`}>
              <FiHome size={16} aria-hidden="true" /> Home
            </NavLink>
            <NavLink to="/doctors" className={({ isActive }) => `navbar-link ${isActive ? 'active' : ''}`}>
              <FiSearch size={16} aria-hidden="true" /> Find Doctors
            </NavLink>
            {isAuthenticated && (
              <>
                <NavLink to={getDashboardPath()} className={({ isActive }) => `navbar-link ${isActive ? 'active' : ''}`}>
                  <FiGrid size={16} aria-hidden="true" /> Dashboard
                </NavLink>
                <NavLink to="/appointments" className={({ isActive }) => `navbar-link ${isActive ? 'active' : ''}`}>
                  <FiCalendar size={16} aria-hidden="true" /> Appointments
                </NavLink>
              </>
            )}
          </div>

          <div className="navbar-right">
            <button
              type="button"
              className="navbar-theme-toggle"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
              title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
            >
              {theme === 'light' ? <FiMoon size={18} /> : <FiSun size={18} />}
            </button>

            {isAuthenticated ? (
              <div className="navbar-user" ref={dropdownRef}>
                <button
                  type="button"
                  className={`navbar-user-btn ${dropdownOpen ? 'open' : ''}`}
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  aria-expanded={dropdownOpen}
                  aria-haspopup="menu"
                >
                  <div className="navbar-avatar">{getInitials(user?.name)}</div>
                  <div className="navbar-user-info">
                    <span className="navbar-user-name">{user?.name || 'User'}</span>
                    <span className="navbar-user-role">{user?.role || 'patient'}</span>
                  </div>
                  <FiChevronDown className="navbar-chevron" aria-hidden="true" />
                </button>

                {dropdownOpen && (
                  <div className="navbar-dropdown" role="menu">
                    <Link
                      to={getDashboardPath()}
                      className="navbar-dropdown-item"
                      onClick={() => setDropdownOpen(false)}
                    >
                      <FiGrid size={16} /> Dashboard
                    </Link>
                    <Link
                      to="/profile"
                      className="navbar-dropdown-item"
                      onClick={() => setDropdownOpen(false)}
                    >
                      <FiUser size={16} /> Profile & Health Vault
                    </Link>
                    <Link
                      to="/appointments"
                      className="navbar-dropdown-item"
                      onClick={() => setDropdownOpen(false)}
                    >
                      <FiClock size={16} /> Appointments
                    </Link>
                    <div className="navbar-dropdown-divider" />
                    {user.role === 'admin' && (
                      <Link to="/admin" className="navbar-dropdown-item" onClick={() => setDropdownOpen(false)}>
                        <FiActivity size={16} /> Admin Panel
                      </Link>
                    )}
                    <button type="button" className="navbar-dropdown-item danger" onClick={handleLogout}>
                      <FiLogOut size={16} /> Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost">Login</Link>
                <Link to="/register" className="btn btn-primary">Get Started</Link>
              </>
            )}

            <button
              type="button"
              className="navbar-mobile-toggle"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <FiX /> : <FiMenu />}
            </button>
          </div>
        </div>
      </nav>

      <div className={`navbar-mobile-menu ${mobileOpen ? 'open' : ''}`}>
        <NavLink to="/" end className={({ isActive }) => `navbar-mobile-link ${isActive ? 'active' : ''}`} onClick={() => setMobileOpen(false)}>
          <FiHome size={18} /> Home
        </NavLink>
        <NavLink to="/doctors" className={({ isActive }) => `navbar-mobile-link ${isActive ? 'active' : ''}`} onClick={() => setMobileOpen(false)}>
          <FiSearch size={18} /> Find Doctors
        </NavLink>
        {isAuthenticated && (
          <>
            <NavLink to={getDashboardPath()} className={({ isActive }) => `navbar-mobile-link ${isActive ? 'active' : ''}`} onClick={() => setMobileOpen(false)}>
              <FiGrid size={18} /> Dashboard
            </NavLink>
            <NavLink to="/appointments" className={({ isActive }) => `navbar-mobile-link ${isActive ? 'active' : ''}`} onClick={() => setMobileOpen(false)}>
              <FiCalendar size={18} /> Appointments
            </NavLink>
            <NavLink to="/profile" className={({ isActive }) => `navbar-mobile-link ${isActive ? 'active' : ''}`} onClick={() => setMobileOpen(false)}>
              <FiUser size={18} /> Profile & Health Vault
            </NavLink>
            <button type="button" className="navbar-mobile-link" style={{ color: 'var(--error)' }} onClick={() => { handleLogout(); setMobileOpen(false); }}>
              <FiLogOut size={18} /> Logout
            </button>
          </>
        )}
        {!isAuthenticated && (
          <>
            <NavLink to="/login" className="navbar-mobile-link" onClick={() => setMobileOpen(false)}>
              <FiUser size={18} /> Login
            </NavLink>
            <NavLink to="/register" className="navbar-mobile-link" onClick={() => setMobileOpen(false)}>
              <FiUser size={18} /> Register
            </NavLink>
          </>
        )}
      </div>
    </>
  );
}
