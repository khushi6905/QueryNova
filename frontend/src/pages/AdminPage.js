import React, { useState, useEffect } from 'react';
import { adminAPI } from '../utils/api';
import toast from 'react-hot-toast';
import {
  Users, Zap, AlertTriangle, Activity, Shield,
  ToggleLeft, ToggleRight, ChevronDown, Check, X,
  Lock, Database, Eye, Edit3, RefreshCw
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const ROLE_COLORS = { user: '#4da6ff', developer: '#00d4a0', admin: '#6c63ff' };
const PERM_LIST = [
  { k: 'canSelect',   l: 'SELECT',   c: '#4da6ff' },
  { k: 'canInsert',   l: 'INSERT',   c: '#00d4a0' },
  { k: 'canUpdate',   l: 'UPDATE',   c: '#ffd166' },
  { k: 'canDelete',   l: 'DELETE',   c: '#ff4d6d' },
  { k: 'canCreate',   l: 'CREATE',   c: '#6c63ff' },
  { k: 'canDrop',     l: 'DROP',     c: '#ff4d6d' },
  { k: 'canAlter',    l: 'ALTER',    c: '#ffd166' },
  { k: 'canTruncate', l: 'TRUNCATE', c: '#ff4d6d' },
];

const PIE_COLORS = ['#6c63ff', '#00d4a0', '#ff4d6d', '#ffd166', '#4da6ff'];

export default function AdminPage() {
  const [stats, setStats]         = useState(null);
  const [users, setUsers]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [editUser, setEditUser]   = useState(null);   // user whose perms are being edited
  const [permDraft, setPermDraft] = useState({});     // local copy of permissions being edited
  const [saving, setSaving]       = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [s, u] = await Promise.all([adminAPI.getStats(), adminAPI.getUsers()]);
      setStats(s.data.data);
      setUsers(u.data.data);
    } catch { toast.error('Failed to load admin data'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  /* ── toggle active ── */
  const toggleActive = async (id) => {
    try {
      const res = await adminAPI.toggleUser(id);
      setUsers(prev => prev.map(u => u._id === id ? { ...u, isActive: res.data.isActive } : u));
      toast.success('User status updated');
    } catch { toast.error('Failed'); }
  };

  /* ── change role ── */
  const changeRole = async (id, role) => {
    try {
      const res = await adminAPI.updateRole(id, role);
      setUsers(prev => prev.map(u => u._id === id ? res.data.data : u));
      toast.success(`Role updated to ${role}`);
    } catch { toast.error('Failed to update role'); }
  };

  /* ── open perm editor ── */
  const openPermEditor = (user) => {
    setEditUser(user);
    setPermDraft({ ...(user.permissions || {}) });
  };

  /* ── save custom permissions ── */
  const savePerms = async () => {
    setSaving(true);
    try {
      const res = await adminAPI.updatePermissions(editUser._id, permDraft);
      setUsers(prev => prev.map(u => u._id === editUser._id ? res.data.data : u));
      toast.success('Permissions saved');
      setEditUser(null);
    } catch { toast.error('Failed to save permissions'); }
    finally { setSaving(false); }
  };

  /* ── stat cards ── */
  const statCards = [
    { label: 'Total Users',       value: stats?.totalUsers     || 0, icon: Users,         color: '#6c63ff', bg: 'rgba(108,99,255,.15)' },
    { label: 'Total Queries',     value: stats?.totalQueries   || 0, icon: Zap,           color: '#00d4a0', bg: 'rgba(0,212,160,.15)'  },
    { label: 'Queries Today',     value: stats?.activeToday    || 0, icon: Activity,      color: '#4da6ff', bg: 'rgba(77,166,255,.15)' },
    { label: 'Dangerous Queries', value: stats?.dangerousQueries|| 0,icon: AlertTriangle, color: '#ff4d6d', bg: 'rgba(255,77,109,.15)' },
    { label: 'RBAC Blocked',      value: stats?.rbacBlocked    || 0, icon: Lock,          color: '#ffd166', bg: 'rgba(255,209,102,.15)'},
  ];

  const usersByRole = stats?.usersByRole?.map(r => ({ name: r._id, value: r.count })) || [];
  const queryByType = stats?.queryByType?.map(t => ({ name: t._id, count: t.count })) || [];

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 80 }}>
      <div className="spinner" style={{ width: 40, height: 40 }} />
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 38, height: 38, background: 'rgba(255,77,109,.15)', borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Shield size={19} color="var(--red)" />
          </div>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 700 }}>Admin Panel</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>System stats, user management & RBAC configuration</p>
          </div>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={load}><RefreshCw size={14} />Refresh</button>
      </div>

      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 14 }}>
        {statCards.map((c, i) => (
          <div key={i} className="card" style={{ padding: 18 }}>
            <div style={{ width: 38, height: 38, borderRadius: 9, background: c.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
              <c.icon size={17} color={c.color} />
            </div>
            <div style={{ fontSize: 26, fontWeight: 700, marginBottom: 3 }}>{c.value}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.label}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, background: 'var(--bg-card)', padding: 4, borderRadius: 10, width: 'fit-content', border: '1px solid var(--border)' }}>
        {['overview', 'users', 'rbac'].map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} style={{ padding: '7px 18px', background: activeTab === tab ? 'var(--accent)' : 'transparent', border: 'none', borderRadius: 8, color: activeTab === tab ? '#fff' : 'var(--text-muted)', fontSize: 13, fontWeight: 500, cursor: 'pointer', textTransform: 'capitalize' }}>
            {tab === 'rbac' ? 'RBAC Manager' : tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* ── OVERVIEW ── */}
      {activeTab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 18 }}>
          {/* Query by type */}
          <div className="card">
            <h3 style={S.cardTitle}>Queries by Type</h3>
            {queryByType.length > 0 ? (
              <ResponsiveContainer width="100%" height={190}>
                <BarChart data={queryByType} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
                  <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
                  <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)' }} />
                  <Bar dataKey="count" fill="var(--accent)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <Empty />}
          </div>

          {/* Users by role */}
          <div className="card">
            <h3 style={S.cardTitle}>Users by Role</h3>
            {usersByRole.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={140}>
                  <PieChart>
                    <Pie data={usersByRole} cx="50%" cy="50%" outerRadius={60} dataKey="value" paddingAngle={4}>
                      {usersByRole.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)' }} />
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', marginTop: 8 }}>
                  {usersByRole.map((r, i) => (
                    <span key={i} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'var(--text-secondary)' }}>
                      <span style={{ width: 10, height: 10, borderRadius: '50%', background: PIE_COLORS[i % PIE_COLORS.length], display: 'inline-block' }} />
                      {r.name} ({r.value})
                    </span>
                  ))}
                </div>
              </>
            ) : <Empty />}
          </div>

          {/* Recent users */}
          <div className="card">
            <h3 style={S.cardTitle}>Recent Registrations</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {stats?.recentUsers?.map(u => (
                <div key={u._id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={S.avatar}>{u.name[0].toUpperCase()}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.name}</p>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>{u.email}</p>
                  </div>
                  <span style={{ fontSize: 10, padding: '2px 7px', background: `${ROLE_COLORS[u.role] || '#6c63ff'}22`, color: ROLE_COLORS[u.role] || '#6c63ff', borderRadius: 10, textTransform: 'capitalize', flexShrink: 0 }}>{u.role}</span>
                </div>
              ))}
              {!stats?.recentUsers?.length && <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>No users yet</p>}
            </div>
          </div>
        </div>
      )}

      {/* ── USERS ── */}
      {activeTab === 'users' && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h3 style={{ fontSize: 15, fontWeight: 600 }}>All Users ({users.length})</h3>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--bg-input)' }}>
                  {['User', 'Role', 'Queries', 'Joined', 'Status', 'Actions'].map(h => (
                    <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u._id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={S.avatar}>{u.name[0].toUpperCase()}</div>
                        <div>
                          <p style={{ fontSize: 13, fontWeight: 500 }}>{u.name}</p>
                          <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <RoleSelector current={u.role} onChange={role => changeRole(u._id, role)} />
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-secondary)' }}>{u.queryCount || 0}</td>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: 'var(--text-muted)' }}>{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{ fontSize: 11, padding: '3px 9px', background: u.isActive ? 'var(--green-dim)' : 'var(--red-dim)', color: u.isActive ? 'var(--green)' : 'var(--red)', borderRadius: 12 }}>
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <button onClick={() => openPermEditor(u)} style={S.actionBtn} title="Edit permissions">
                          <Edit3 size={14} />
                        </button>
                        <button onClick={() => toggleActive(u._id)} style={S.actionBtn} title="Toggle active">
                          {u.isActive ? <ToggleRight size={18} color="var(--green)" /> : <ToggleLeft size={18} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr><td colSpan={6} style={{ padding: '40px 16px', textAlign: 'center', color: 'var(--text-muted)' }}>No users found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── RBAC MANAGER ── */}
      {activeTab === 'rbac' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>Role Permissions Matrix</h3>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 18 }}>Default permissions granted by each role. Admins can override individual user permissions.</p>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th style={S.th}>Operation</th>
                    <th style={{ ...S.th, color: ROLE_COLORS.user }}>User (Read-only)</th>
                    <th style={{ ...S.th, color: ROLE_COLORS.developer }}>Developer (Read+Write)</th>
                    <th style={{ ...S.th, color: ROLE_COLORS.admin }}>Admin (Full Access)</th>
                  </tr>
                </thead>
                <tbody>
                  {PERM_LIST.map(({ k, l, c }) => {
                    const roleDefaults = {
                      user:      { canSelect:true,  canInsert:false, canUpdate:false, canDelete:false, canCreate:false, canDrop:false, canAlter:false, canTruncate:false },
                      developer: { canSelect:true,  canInsert:true,  canUpdate:true,  canDelete:false, canCreate:true,  canDrop:false, canAlter:false, canTruncate:false },
                      admin:     { canSelect:true,  canInsert:true,  canUpdate:true,  canDelete:true,  canCreate:true,  canDrop:true,  canAlter:true,  canTruncate:true  }
                    };
                    return (
                      <tr key={k} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '11px 16px' }}>
                          <span style={{ padding: '3px 10px', background: `${c}22`, color: c, borderRadius: 8, fontSize: 12, fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{l}</span>
                        </td>
                        {['user', 'developer', 'admin'].map(role => (
                          <td key={role} style={{ padding: '11px 16px', textAlign: 'center' }}>
                            {roleDefaults[role][k]
                              ? <Check size={16} color="var(--green)" />
                              : <X size={16} color="var(--text-muted)" />}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Per-user permission overrides */}
          <div className="card">
            <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>User Permission Overrides</h3>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>Click the edit button on any user in the Users tab to configure custom permissions.</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {users.map(u => (
                <div key={u._id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 14px', background: 'var(--bg-input)', borderRadius: 9 }}>
                  <div style={S.avatar}>{u.name[0].toUpperCase()}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
                      <span style={{ fontSize: 13, fontWeight: 500 }}>{u.name}</span>
                      <span style={{ padding: '1px 8px', background: `${ROLE_COLORS[u.role] || '#6c63ff'}22`, color: ROLE_COLORS[u.role] || '#6c63ff', borderRadius: 10, fontSize: 11, textTransform: 'capitalize' }}>{u.role}</span>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                      {PERM_LIST.map(({ k, l, c }) => (
                        <span key={k} style={{ padding: '2px 7px', fontSize: 10, fontWeight: 600, borderRadius: 5, background: u.permissions?.[k] ? `${c}22` : 'var(--bg-hover)', color: u.permissions?.[k] ? c : 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                          {u.permissions?.[k] ? '✓' : '✗'} {l}
                        </span>
                      ))}
                    </div>
                  </div>
                  <button onClick={() => openPermEditor(u)} className="btn btn-ghost btn-sm"><Edit3 size={13} />Edit</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── PERM EDITOR MODAL ── */}
      {editUser && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 }}>
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 14, padding: 28, width: '100%', maxWidth: 520 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700 }}>Edit Permissions</h3>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>{editUser.name} · {editUser.email}</p>
              </div>
              <button onClick={() => setEditUser(null)} style={S.actionBtn}><X size={16} /></button>
            </div>

            {/* Role selector */}
            <div style={{ marginBottom: 18 }}>
              <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: .5 }}>Role (auto-sets permissions)</p>
              <div style={{ display: 'flex', gap: 8 }}>
                {['user', 'developer', 'admin'].map(r => (
                  <button key={r} onClick={() => changeRole(editUser._id, r)} style={{ flex: 1, padding: '8px 0', borderRadius: 8, border: `1px solid ${editUser.role === r ? ROLE_COLORS[r] : 'var(--border)'}`, background: editUser.role === r ? `${ROLE_COLORS[r]}22` : 'var(--bg-input)', color: editUser.role === r ? ROLE_COLORS[r] : 'var(--text-muted)', fontSize: 13, fontWeight: 600, cursor: 'pointer', textTransform: 'capitalize' }}>
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {/* Permission toggles */}
            <div style={{ marginBottom: 20 }}>
              <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: .5 }}>Custom Permission Overrides</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {PERM_LIST.map(({ k, l, c }) => {
                  const on = permDraft[k] === true;
                  return (
                    <button key={k} onClick={() => setPermDraft(p => ({ ...p, [k]: !p[k] }))}
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', background: on ? `${c}15` : 'var(--bg-input)', border: `1px solid ${on ? c + '55' : 'var(--border)'}`, borderRadius: 8, cursor: 'pointer', transition: 'all .15s' }}>
                      <span style={{ fontSize: 13, fontWeight: 600, color: on ? c : 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{l}</span>
                      <div style={{ width: 34, height: 18, background: on ? c : 'var(--border)', borderRadius: 9, position: 'relative', transition: 'background .15s' }}>
                        <div style={{ position: 'absolute', top: 2, left: on ? 18 : 2, width: 14, height: 14, background: '#fff', borderRadius: '50%', transition: 'left .15s' }} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button className="btn btn-ghost" onClick={() => setEditUser(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={savePerms} disabled={saving}>
                {saving ? <div className="spinner" /> : <><Check size={14} />Save Permissions</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Role selector dropdown ── */
function RoleSelector({ current, onChange }) {
  const [open, setOpen] = useState(false);
  const color = ROLE_COLORS[current] || '#6c63ff';
  return (
    <div style={{ position: 'relative' }}>
      <button onClick={() => setOpen(!open)} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 10px', background: `${color}22`, border: `1px solid ${color}44`, borderRadius: 8, color, fontSize: 12, fontWeight: 600, cursor: 'pointer', textTransform: 'capitalize' }}>
        {current} <ChevronDown size={11} />
      </button>
      {open && (
        <div style={{ position: 'absolute', top: '100%', left: 0, marginTop: 4, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, zIndex: 50, minWidth: 120, overflow: 'hidden', boxShadow: 'var(--shadow)' }}>
          {['user', 'developer', 'admin'].map(r => (
            <button key={r} onClick={() => { onChange(r); setOpen(false); }} style={{ width: '100%', padding: '8px 14px', background: r === current ? `${ROLE_COLORS[r]}22` : 'transparent', border: 'none', color: r === current ? ROLE_COLORS[r] : 'var(--text-secondary)', fontSize: 13, cursor: 'pointer', textAlign: 'left', textTransform: 'capitalize', display: 'flex', alignItems: 'center', gap: 6 }}>
              {r === current && <Check size={11} />}{r}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Empty() {
  return <div style={{ height: 160, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 13 }}>No data yet</div>;
}

const S = {
  cardTitle: { fontSize: 14, fontWeight: 600, marginBottom: 12 },
  avatar: { width: 30, height: 30, borderRadius: '50%', background: 'linear-gradient(135deg, #6c63ff, #4da6ff)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 600, color: '#fff', flexShrink: 0 },
  th: { padding: '10px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', background: 'var(--bg-input)' },
  actionBtn: { background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 5, display: 'flex', alignItems: 'center', borderRadius: 6, transition: 'color .15s' },
};
