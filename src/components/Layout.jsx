import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { 
  LayoutDashboard, 
  CheckSquare, 
  Pill, 
  Brain, 
  BarChart3, 
  Settings, 
  LogOut, 
  Menu, 
  X,
  Accessibility
} from 'lucide-react';

export default function Layout({ children }) {
  const { currentUser, logout, isFirebase } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [seniorMode, setSeniorMode] = useState(() => {
    return localStorage.getItem('habitflow_senior_mode') === 'true';
  });

  // Apply senior mode class to document body
  useEffect(() => {
    if (seniorMode) {
      document.body.classList.add('senior-mode');
    } else {
      document.body.classList.remove('senior-mode');
    }
    localStorage.setItem('habitflow_senior_mode', seniorMode);
  }, [seniorMode]);

  async function handleLogout() {
    try {
      await logout();
      navigate('/login');
    } catch (err) {
      console.error("Failed to log out", err);
    }
  }

  const navItems = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/habits', label: 'Habits Hub', icon: CheckSquare },
    { path: '/medications', label: 'Meds Schedule', icon: Pill },
    { path: '/ai-generator', label: 'AI Routine Generator', icon: Brain },
    { path: '/analytics', label: 'Analytics Room', icon: BarChart3 },
    { path: '/settings', label: 'Settings', icon: Settings },
  ];

  // Close sidebar on mobile when navigating
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const initials = currentUser?.displayName 
    ? currentUser.displayName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) 
    : 'U';

  return (
    <div className="app-container">
      {/* Mobile Header Toggle */}
      <button 
        style={{
          position: 'fixed',
          top: '1rem',
          right: '1rem',
          zIndex: 1000,
          background: 'var(--bg-card)',
          border: '1px solid var(--border-light)',
          borderRadius: '50%',
          padding: '0.5rem',
          cursor: 'pointer',
          display: 'none' // Controlled by CSS media queries, but standard styles can handle visibility
        }}
        className="mobile-toggle-btn"
        onClick={() => setMobileOpen(!mobileOpen)}
        title="Toggle Menu"
      >
        {mobileOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* CSS adjustments to support mobile-toggle-btn visibility */}
      <style>{`
        @media (max-width: 768px) {
          .mobile-toggle-btn {
            display: flex !important;
          }
        }
      `}</style>

      {/* Sidebar Navigation */}
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <span style={{ fontSize: '1.75rem' }}>⚡</span>
          <span className="sidebar-logo">HabitFlow</span>
        </div>

        <nav className="sidebar-menu">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                end={item.path === '/'}
              >
                <Icon size={20} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-user">
          {/* Senior friendly toggle in sidebar */}
          <button
            onClick={() => setSeniorMode(!seniorMode)}
            style={{
              background: seniorMode ? 'var(--grad-secondary)' : 'rgba(255, 255, 255, 0.03)',
              color: seniorMode ? '#000' : 'var(--text-primary)',
              border: '1px solid var(--border-light)',
              borderRadius: 'var(--radius-md)',
              padding: '0.6rem var(--space-md)',
              cursor: 'pointer',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              transition: 'all 0.2s'
            }}
            title="Toggle Accessibility Scaling"
          >
            <Accessibility size={18} />
            <span>{seniorMode ? 'Senior Mode Active' : 'Enable Senior Mode'}</span>
          </button>

          <div className="user-info">
            <div className="user-avatar">
              {initials}
            </div>
            <div className="user-meta">
              <span className="user-name">{currentUser?.displayName || 'User'}</span>
              <span className="user-email">{currentUser?.email}</span>
            </div>
          </div>

          <button className="logout-btn" onClick={handleLogout}>
            <LogOut size={16} />
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      {/* Main Page Layout Wrapper */}
      <main className="main-layout">
        {children}
      </main>
    </div>
  );
}
