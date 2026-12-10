import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Zap, Mail, Lock, User, Eye, EyeOff, ArrowRight, Shield, Code2, UserCircle, Check } from 'lucide-react';

const ROLES = [
  {
    key: 'user',
    icon: UserCircle,
    label: 'User',
    subtitle: 'Read-only access',
    color: '#4da6ff',
    permissions: ['SELECT queries only', 'View query history', 'Save queries', 'Schema explorer'],
    blocked: ['INSERT / UPDATE', 'DELETE / DROP', 'Admin panel']
  },
  {
    key: 'developer',
    icon: Code2,
    label: 'Developer',
    subtitle: 'Read + Write access',
    color: '#00d4a0',
    permissions: ['SELECT queries', 'INSERT & UPDATE', 'CREATE tables', 'View query history', 'Save queries'],
    blocked: ['DELETE / DROP', 'ALTER / TRUNCATE', 'Admin panel']
  },
  {
    key: 'admin',
    icon: Shield,
    label: 'Admin',
    subtitle: 'Full access (contact admin)',
    color: '#6c63ff',
    permissions: ['All SQL operations', 'DELETE / DROP / ALTER', 'Admin panel', 'Manage users & roles'],
    blocked: [],
    disabled: true,
    note: 'Admin role is assigned by an existing admin only'
  }
];

export default function RegisterPage() {
  const [step, setStep]         = useState(1); // 1 = role select, 2 = details
  const [selectedRole, setRole] = useState('');
  const [form, setForm]         = useState({ name: '', email: '', password: '' });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading]   = useState(false);
  const { register }            = useAuth();
  const navigate                = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 8) { toast.error('Password must be at least 8 characters'); return; }
    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(form.password)) {
      toast.error('Password must contain uppercase, lowercase and number'); return;
    }
    setLoading(true);
    try {
      await register(form.name, form.email, form.password, selectedRole);
      toast.success('Account created!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.message || 'Registration failed');
    } finally { setLoading(false); }
  };

  const strength = !form.password ? 0 :
    (form.password.length >= 8 ? 1 : 0) +
    (/[A-Z]/.test(form.password) ? 1 : 0) +
    (/[0-9]/.test(form.password) ? 1 : 0) +
    (/[^A-Za-z0-9]/.test(form.password) ? 1 : 0);
  const strengthColors = ['','#ff4d6d','#ffd166','#00d4a0','#6c63ff'];
  const strengthLabels = ['','Weak','Fair','Good','Strong'];

  return (
    <div style={S.page}>
      <div style={S.bg} />

      {/* Step 1 — Role Selection */}
      {step === 1 && (
        <div style={{ width: '100%', maxWidth: 720, position: 'relative', zIndex: 1 }}>
          <div style={{ textAlign: 'center', marginBottom: 36 }}>
            <div style={S.logoIcon}><Zap size={26} color="#fff" /></div>
            <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 8 }}>Join QueryNova</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 15 }}>Choose your role to get started</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, marginBottom: 28 }}>
            {ROLES.map(role => {
              const Icon = role.icon;
              const isSelected = selectedRole === role.key;
              const color = role.color;
              return (
                <div key={role.key}
                  onClick={() => !role.disabled && setRole(role.key)}
                  style={{
                    background: 'var(--bg-card)', border: `2px solid ${isSelected ? color : 'var(--border)'}`,
                    borderRadius: 14, padding: 22, cursor: role.disabled ? 'not-allowed' : 'pointer',
                    opacity: role.disabled ? 0.6 : 1, transition: 'all .2s',
                    boxShadow: isSelected ? `0 0 0 4px ${color}22` : 'none', position: 'relative'
                  }}>
                  {isSelected && (
                    <div style={{ position:'absolute', top:12, right:12, width:22, height:22, background:color, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center' }}>
                      <Check size={13} color="#fff" />
                    </div>
                  )}

                  {/* Icon + title */}
                  <div style={{ marginBottom: 14 }}>
                    <div style={{ width:46, height:46, background:`${color}22`, border:`1px solid ${color}44`, borderRadius:12, display:'flex', alignItems:'center', justifyContent:'center', marginBottom:10 }}>
                      <Icon size={22} color={color} />
                    </div>
                    <div style={{ fontSize:17, fontWeight:700, color:'var(--text-primary)', marginBottom:3 }}>{role.label}</div>
                    <div style={{ fontSize:12, color, fontWeight:500 }}>{role.subtitle}</div>
                  </div>

                  <div style={{ borderTop:'1px solid var(--border)', paddingTop:12 }}>
                    <div style={{ fontSize:11, fontWeight:600, color:'var(--text-muted)', marginBottom:6, textTransform:'uppercase', letterSpacing:.5 }}>Allowed</div>
                    {role.permissions.map((p,i) => (
                      <div key={i} style={{ display:'flex', alignItems:'center', gap:6, fontSize:12, color:'var(--text-secondary)', marginBottom:4 }}>
                        <span style={{ color:'var(--green)', flexShrink:0 }}>✓</span>{p}
                      </div>
                    ))}
                    {role.blocked.length > 0 && (
                      <>
                        <div style={{ fontSize:11, fontWeight:600, color:'var(--text-muted)', marginTop:8, marginBottom:6, textTransform:'uppercase', letterSpacing:.5 }}>Restricted</div>
                        {role.blocked.map((b,i) => (
                          <div key={i} style={{ display:'flex', alignItems:'center', gap:6, fontSize:12, color:'var(--text-muted)', marginBottom:4 }}>
                            <span style={{ color:'var(--red)', flexShrink:0 }}>✗</span>{b}
                          </div>
                        ))}
                      </>
                    )}
                    {role.note && <p style={{ fontSize:11, color:'var(--text-muted)', marginTop:8, fontStyle:'italic' }}>{role.note}</p>}
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:14 }}>
            <button className="btn btn-primary" style={{ minWidth:220, justifyContent:'center', height:46, fontSize:15 }}
              onClick={() => selectedRole && setStep(2)} disabled={!selectedRole}>
              Continue as {selectedRole ? ROLES.find(r=>r.key===selectedRole)?.label : '...'} <ArrowRight size={17} />
            </button>
            <p style={{ fontSize:14, color:'var(--text-muted)' }}>
              Already have an account? <Link to="/login" style={{ color:'var(--accent)' }}>Sign in</Link>
            </p>
          </div>
        </div>
      )}

      {/* Step 2 — Account Details */}
      {step === 2 && (
        <div style={{ ...S.card, maxWidth:440, position:'relative', zIndex:1 }}>
          <button onClick={() => setStep(1)} style={{ position:'absolute', top:18, left:18, background:'none', border:'none', cursor:'pointer', color:'var(--text-muted)', fontSize:13, display:'flex', alignItems:'center', gap:5 }}>
            ← Back
          </button>

          <div style={{ textAlign:'center', marginBottom:28 }}>
            <div style={S.logoIcon}><Zap size={22} color="#fff" /></div>
            <h1 style={{ fontSize:22, fontWeight:700, marginBottom:4 }}>Create Account</h1>
            {/* Show selected role */}
            {(() => {
              const r = ROLES.find(x=>x.key===selectedRole);
              return r ? (
                <div style={{ display:'inline-flex', alignItems:'center', gap:6, padding:'4px 14px', background:`${r.color}22`, border:`1px solid ${r.color}44`, borderRadius:20, fontSize:13, color:r.color, marginTop:4 }}>
                  <r.icon size={13}/>{r.label} · {r.subtitle}
                </div>
              ) : null;
            })()}
          </div>

          <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:18 }}>
            <div style={S.field}>
              <label style={S.label}>Full Name</label>
              <div style={S.inputWrap}>
                <User size={15} style={S.inputIcon}/>
                <input type="text" required className="input" style={{ paddingLeft:36 }} placeholder="John Doe"
                  value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))}/>
              </div>
            </div>
            <div style={S.field}>
              <label style={S.label}>Email</label>
              <div style={S.inputWrap}>
                <Mail size={15} style={S.inputIcon}/>
                <input type="email" required className="input" style={{ paddingLeft:36 }} placeholder="you@example.com"
                  value={form.email} onChange={e=>setForm(p=>({...p,email:e.target.value}))}/>
              </div>
            </div>
            <div style={S.field}>
              <label style={S.label}>Password</label>
              <div style={S.inputWrap}>
                <Lock size={15} style={S.inputIcon}/>
                <input type={showPass?'text':'password'} required className="input"
                  style={{ paddingLeft:36, paddingRight:38 }} placeholder="Min. 8 characters"
                  value={form.password} onChange={e=>setForm(p=>({...p,password:e.target.value}))}/>
                <button type="button" onClick={()=>setShowPass(!showPass)} style={S.eyeBtn}>
                  {showPass ? <EyeOff size={15}/> : <Eye size={15}/>}
                </button>
              </div>
              {form.password && (
                <div style={{ marginTop:8 }}>
                  <div style={{ display:'flex', gap:4, marginBottom:3 }}>
                    {[1,2,3,4].map(i=><div key={i} style={{ flex:1, height:3, borderRadius:2, background:i<=strength?strengthColors[strength]:'var(--border)'}}/>)}
                  </div>
                  <span style={{ fontSize:11, color:strengthColors[strength] }}>{strengthLabels[strength]}</span>
                </div>
              )}
            </div>
            <button type="submit" className="btn btn-primary" style={{ width:'100%', justifyContent:'center', height:44 }} disabled={loading}>
              {loading ? <div className="spinner"/> : <><span>Create Account</span><ArrowRight size={15}/></>}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

const S = {
  page: { minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'var(--bg-primary)', padding:24, position:'relative', overflow:'hidden' },
  bg: { position:'absolute', inset:0, background:'radial-gradient(ellipse at 50% 0%, rgba(108,99,255,.15) 0%, transparent 60%)', pointerEvents:'none' },
  card: { width:'100%', background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:16, padding:36 },
  logoIcon: { width:52, height:52, background:'linear-gradient(135deg, #6c63ff, #4da6ff)', borderRadius:13, display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 14px' },
  field: { display:'flex', flexDirection:'column', gap:5 },
  label: { fontSize:13, fontWeight:500, color:'var(--text-secondary)' },
  inputWrap: { position:'relative' },
  inputIcon: { position:'absolute', left:11, top:'50%', transform:'translateY(-50%)', color:'var(--text-muted)', pointerEvents:'none' },
  eyeBtn: { position:'absolute', right:9, top:'50%', transform:'translateY(-50%)', background:'transparent', border:'none', cursor:'pointer', color:'var(--text-muted)', padding:4 }
};
