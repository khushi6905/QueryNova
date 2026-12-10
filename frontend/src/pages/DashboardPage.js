import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { historyAPI } from '../utils/api';
import { Zap, AlertTriangle, TrendingUp, Code2, Lock, ArrowRight, Shield, Award } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';

const COLORS = ['#6c63ff','#4da6ff','#00d4a0','#ff4d6d','#ffd166','#ff6b9d'];
const ROLE_COLORS = { user:'#4da6ff', developer:'#00d4a0', admin:'#6c63ff' };

const SUGGESTIONS = [
  'Show all employees with salary above 50000',
  'Find top 5 students by CGPA',
  'Get all orders placed in last 30 days',
  'List products below reorder level',
  'Count users registered this month',
  'Show average salary per department',
];

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([historyAPI.getStats(), historyAPI.getAll({ limit: 6 })])
      .then(([s, h]) => { setStats(s.data.data); setRecent(h.data.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const greet = () => {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  };

  const roleColor = ROLE_COLORS[user?.role] || '#6c63ff';

  const statCards = [
    { label: 'Total Queries',  value: stats?.total       || 0, icon: Zap,           color: '#6c63ff', bg: 'rgba(108,99,255,.15)' },
    { label: 'This Week',      value: stats?.recentWeek  || 0, icon: TrendingUp,     color: '#00d4a0', bg: 'rgba(0,212,160,.15)'  },
    { label: 'Dangerous',      value: stats?.dangerous   || 0, icon: AlertTriangle,  color: '#ff4d6d', bg: 'rgba(255,77,109,.15)' },
    { label: 'Query Types',    value: stats?.byType?.length || 0, icon: Code2,       color: '#4da6ff', bg: 'rgba(77,166,255,.15)' },
  ];

  const pieData = stats?.byType?.map(t => ({ name: t._id, value: t.count })) || [];
  const diffData = stats?.byDifficulty?.map(d => ({ name: d._id, count: d.count })) || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700, marginBottom: 4 }}>{greet()}, {user?.name?.split(' ')[0]} 👋</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>What SQL query can we help you generate today?</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {/* Role chip */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px', background: `${roleColor}22`, border: `1px solid ${roleColor}44`, borderRadius: 20 }}>
            <Shield size={13} color={roleColor} />
            <span style={{ fontSize: 12, fontWeight: 600, color: roleColor, textTransform: 'capitalize' }}>{user?.role}</span>
          </div>
          <button className="btn btn-primary" onClick={() => navigate('/generator')}>
            <Zap size={15} />New Query
          </button>
        </div>
      </div>

      {/* RBAC info banner */}
      {user?.role === 'user' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px', background: 'rgba(77,166,255,.1)', border: '1px solid rgba(77,166,255,.3)', borderRadius: 10, fontSize: 13, color: '#4da6ff' }}>
          <Lock size={14} />
          <span>Your role <strong>user</strong> has <strong>read-only (SELECT)</strong> access. Contact an admin for write permissions.</span>
        </div>
      )}
      {user?.role === 'developer' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px', background: 'rgba(0,212,160,.1)', border: '1px solid rgba(0,212,160,.3)', borderRadius: 10, fontSize: 13, color: '#00d4a0' }}>
          <Award size={14} />
          <span>Your role <strong>developer</strong> can <strong>SELECT, INSERT, UPDATE, CREATE</strong>. Contact admin for DELETE / DROP access.</span>
        </div>
      )}

      {/* Stat cards */}
      <div className="grid-4">
        {statCards.map((c, i) => (
          <div key={i} className="card" style={{ padding: 20 }}>
            <div style={{ width: 38, height: 38, borderRadius: 9, background: c.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
              <c.icon size={17} color={c.color} />
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, marginBottom: 3 }}>{loading ? '—' : c.value}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.label}</div>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 18 }}>
        {/* Pie */}
        <div className="card">
          <h3 style={S.cardTitle}>Query Types</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={170}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} dataKey="value" paddingAngle={4}>
                  {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : <EmptyChart />}
        </div>

        {/* Bar */}
        <div className="card">
          <h3 style={S.cardTitle}>By Difficulty</h3>
          {diffData.length > 0 ? (
            <ResponsiveContainer width="100%" height={170}>
              <BarChart data={diffData} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 12 }} />
                <Bar dataKey="count" fill="var(--accent)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <EmptyChart />}
        </div>

        {/* Suggestion prompts */}
        <div className="card">
          <h3 style={S.cardTitle}>Try These Prompts</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {SUGGESTIONS.map((s, i) => (
              <button key={i} onClick={() => navigate('/generator', { state: { prompt: s } })}
                style={{ textAlign: 'left', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, padding: '7px 11px', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, transition: 'all .15s' }}>
                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s}</span>
                <ArrowRight size={11} style={{ flexShrink: 0 }} />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Recent queries */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <h3 style={S.cardTitle}>Recent Queries</h3>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/history')}>View all <ArrowRight size={11} /></button>
        </div>
        {recent.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '36px 0', color: 'var(--text-muted)' }}>
            <Zap size={30} style={{ opacity: .25, marginBottom: 10 }} />
            <p style={{ fontSize: 14, marginBottom: 8 }}>No queries yet</p>
            <button onClick={() => navigate('/generator')} style={{ color: 'var(--accent)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 14 }}>Generate your first one →</button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {recent.map(item => (
              <div key={item._id} onClick={() => navigate('/history')}
                style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 13px', background: 'var(--bg-input)', borderRadius: 9, cursor: 'pointer', border: '1px solid var(--border)', transition: 'background .15s' }}>
                <span className={`badge badge-${item.queryType?.toLowerCase()}`}>{item.queryType}</span>
                <span style={{ flex: 1, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.prompt}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexShrink: 0 }}>
                  {item.isDangerous && <AlertTriangle size={13} color="var(--red)" />}
                  {item.rbacBlocked && <Lock size={13} color="var(--yellow)" title="Was RBAC-blocked" />}
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{new Date(item.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function EmptyChart() {
  return <div style={{ height: 170, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 13 }}>No data yet</div>;
}

const S = { cardTitle: { fontSize: 14, fontWeight: 600, marginBottom: 10 } };
