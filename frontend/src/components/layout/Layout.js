import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard, Zap, History, Bookmark, Database,
  Settings, Shield, LogOut, Menu, X, ChevronRight
} from 'lucide-react';

const ROLE_COLORS = { user: '#4da6ff', developer: '#00d4a0', admin: '#6c63ff' };

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/generator',  icon: Zap,             label: 'SQL Generator' },
  { to: '/fix',        icon: Zap,             label: 'Error Resolver' },
  { to: '/history',    icon: History,          label: 'History' },
  { to: '/saved',      icon: Bookmark,         label: 'Saved Queries' },
  { to: '/schema',     icon: Database,         label: 'Schema Explorer' },
  { to: '/settings',   icon: Settings,         label: 'Settings' },
];

export default function Layout() {
  const { user, logout, isAdmin } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const roleColor = ROLE_COLORS[user?.role] || '#6c63ff';

  const handleLogout = () => { logout(); navigate('/login'); };

  const SidebarContent = () => (
    <div style={S.sidebar}>
      {/* Logo */}
      <div style={S.logo}>
        <div style={S.logoIcon}><Zap size={19} color="#fff" /></div>
        {!collapsed && <span style={S.logoText}>QueryNova</span>}
      </div>

      <div style={S.divider} />

      {/* Nav */}
      <nav style={S.nav}>
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to} onClick={() => setMobileOpen(false)}
            style={({ isActive }) => ({ ...S.navItem, ...(isActive ? S.navItemActive : {}) })}>
            <Icon size={17} />
            {!collapsed && <><span style={{ flex: 1 }}>{label}</span><ChevronRight size={12} style={{ opacity: .4 }} /></>}
          </NavLink>
        ))}
        {isAdmin && (
          <NavLink to="/admin" onClick={() => setMobileOpen(false)}
            style={({ isActive }) => ({ ...S.navItem, ...(isActive ? S.navItemActive : {}), marginTop: 8, borderTop: '1px solid var(--border)', paddingTop: 12 })}>
            <Shield size={17} />
            {!collapsed && <><span style={{ flex: 1 }}>Admin Panel</span><ChevronRight size={12} style={{ opacity: .4 }} /></>}
          </NavLink>
        )}
      </nav>

      <div style={{ flex: 1 }} />

      {/* Role badge */}
      {!collapsed && (
        <div style={{ margin: '0 12px 10px', padding: '7px 12px', background: `${roleColor}15`, border: `1px solid ${roleColor}33`, borderRadius: 8, display: 'flex', alignItems: 'center', gap: 7 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: roleColor, flexShrink: 0 }} />
          <span style={{ fontSize: 11, fontWeight: 600, color: roleColor, textTransform: 'capitalize' }}>{user?.role} Access</span>
        </div>
      )}

      {/* User footer */}
      <div style={S.userSection}>
        <div style={S.avatar}>{user?.name?.[0]?.toUpperCase() || 'U'}</div>
        {!collapsed && (
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={S.userName}>{user?.name}</div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'capitalize' }}>{user?.role}</div>
          </div>
        )}
        <button onClick={handleLogout} style={S.logoutBtn} title="Logout"><LogOut size={15} /></button>
      </div>
    </div>
  );

  return (
    <div style={S.layout}>
      {mobileOpen && <div style={S.overlay} onClick={() => setMobileOpen(false)} />}

      {/* Desktop sidebar */}
      <div style={{ ...S.sidebarWrapper, width: collapsed ? 68 : 238 }} className="desktop-sidebar">
        <SidebarContent />
        <button style={S.collapseBtn} onClick={() => setCollapsed(!collapsed)}>
          {collapsed ? <ChevronRight size={14} /> : <Menu size={14} />}
        </button>
      </div>

      {/* Mobile sidebar */}
      <div style={{ ...S.mobileSidebar, transform: mobileOpen ? 'translateX(0)' : 'translateX(-100%)' }}>
        <SidebarContent />
      </div>

      {/* Main */}
      <div style={{ ...S.main, marginLeft: collapsed ? 68 : 238 }}>
        <header style={S.topbar}>
          <button style={S.menuBtn} onClick={() => setMobileOpen(!mobileOpen)} className="mobile-menu-btn">
            {mobileOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '3px 10px', background: 'var(--accent-dim)', color: 'var(--accent)', borderRadius: 20, fontSize: 11, fontWeight: 500 }}>
              <Zap size={11} />{user?.queryCount || 0} queries
            </div>
            <div style={S.avatar}>{user?.name?.[0]?.toUpperCase() || 'U'}</div>
          </div>
        </header>
        <main style={S.content}><Outlet /></main>
      </div>

      <style>{`
        @media (max-width: 768px) { .desktop-sidebar { display: none !important; } .mobile-menu-btn { display: flex !important; } }
        @media (min-width: 769px) { .mobile-menu-btn { display: none !important; } }
      `}</style>
    </div>
  );
}

const S = {
  layout: { display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' },
  sidebarWrapper: { position: 'fixed', top: 0, left: 0, height: '100vh', background: 'var(--bg-secondary)', borderRight: '1px solid var(--border)', transition: 'width .2s ease', zIndex: 100, overflow: 'hidden' },
  mobileSidebar: { position: 'fixed', top: 0, left: 0, height: '100vh', width: 238, background: 'var(--bg-secondary)', borderRight: '1px solid var(--border)', transition: 'transform .3s ease', zIndex: 200 },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,.6)', zIndex: 150, backdropFilter: 'blur(2px)' },
  sidebar: { display: 'flex', flexDirection: 'column', height: '100%', padding: '18px 0', overflow: 'hidden' },
  logo: { display: 'flex', alignItems: 'center', gap: 9, padding: '0 16px 0 18px', marginBottom: 2 },
  logoIcon: { width: 32, height: 32, background: 'linear-gradient(135deg, #6c63ff, #4da6ff)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  logoText: { fontWeight: 700, fontSize: 17, color: 'var(--text-primary)' },
  divider: { height: 1, background: 'var(--border)', margin: '14px 0' },
  nav: { display: 'flex', flexDirection: 'column', gap: 2, padding: '0 8px' },
  navItem: { display: 'flex', alignItems: 'center', gap: 9, padding: '9px 11px', borderRadius: 8, color: 'var(--text-secondary)', textDecoration: 'none', fontSize: 13, fontWeight: 500, transition: 'all .15s ease', whiteSpace: 'nowrap', overflow: 'hidden' },
  navItemActive: { background: 'var(--accent-dim)', color: 'var(--accent)', borderLeft: '2px solid var(--accent)', paddingLeft: 9 },
  userSection: { display: 'flex', alignItems: 'center', gap: 9, padding: '12px 14px 0', borderTop: '1px solid var(--border)', marginTop: 8 },
  avatar: { width: 30, height: 30, borderRadius: '50%', background: 'linear-gradient(135deg, #6c63ff, #4da6ff)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 600, color: '#fff', flexShrink: 0 },
  userName: { fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis' },
  logoutBtn: { background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4, borderRadius: 6, display: 'flex', alignItems: 'center' },
  collapseBtn: { position: 'absolute', bottom: 90, right: -11, width: 22, height: 22, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' },
  main: { flex: 1, display: 'flex', flexDirection: 'column', minHeight: '100vh', transition: 'margin-left .2s ease' },
  topbar: { height: 58, background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 22px', position: 'sticky', top: 0, zIndex: 50 },
  menuBtn: { background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: 4 },
  content: { flex: 1, padding: 22, overflow: 'auto' }
};
