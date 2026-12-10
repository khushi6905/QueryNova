import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { queryAPI, savedAPI, schemaAPI } from '../utils/api';
import toast from 'react-hot-toast';
import {
  Zap, Copy, Download, Save, AlertTriangle, CheckCircle,
  ChevronDown, ChevronUp, Lock, Unlock, Award,
  Clock, Cpu, HardDrive, TrendingUp, BookOpen,
  Activity, Database, Info, X, Check, Shield,
  FileText, Play, Table, Layers, BookMarked
} from 'lucide-react';

/* ── constants ──────────────────────────────────────────────────────── */
const DB_TYPES = [
  { value:'mysql',      label:'MySQL',      icon:'🐬', color:'#4da6ff' },
  { value:'postgresql', label:'PostgreSQL', icon:'🐘', color:'#6c63ff' },
  { value:'sqlite',     label:'SQLite',     icon:'🪶', color:'#00d4a0' },
];

const SUGGESTIONS = [
  'Show all employees with salary above 50000',
  'Find top 5 students by CGPA',
  'List all orders placed in last 30 days',
  'Show products below reorder level',
  'Get customers with more than 3 orders',
  'Average salary per department',
];

/* ── tiny helpers ───────────────────────────────────────────────────── */
const clr = v => ({ Fast:'var(--green)',Good:'var(--green)',Low:'var(--green)',Excellent:'var(--green)',
  Medium:'var(--yellow)',Average:'var(--yellow)', Slow:'var(--red)',Poor:'var(--red)',High:'var(--red)' }[v] || 'var(--text-muted)');

const Chip = ({ icon:Icon, label, value, color='var(--accent)' }) => (
  <span style={{ display:'inline-flex', alignItems:'center', gap:4, padding:'3px 9px',
    background:`${color}22`, color, borderRadius:7, fontSize:12 }}>
    {Icon && <Icon size={11}/>}<b>{label}:</b> {value}
  </span>
);

const DiffBadge = ({ d }) => {
  const c = { Easy:'#00d4a0', Medium:'#ffd166', Hard:'#ff4d6d' }[d] || 'var(--text-muted)';
  return <span style={{ padding:'2px 9px', background:`${c}22`, color:c, borderRadius:20, fontSize:11, fontWeight:700 }}>{d||'?'}</span>;
};

const ValBadge = ({ s }) => {
  const cfg = { valid:{c:'var(--green)',l:'✓ Valid'}, warning:{c:'var(--yellow)',l:'⚠ Warning'}, invalid:{c:'var(--red)',l:'✗ Invalid'} };
  const { c, l } = cfg[s] || cfg.warning;
  return <span style={{ padding:'3px 11px', background:`${c}22`, color:c, borderRadius:20, fontSize:12, fontWeight:600 }}>{l}</span>;
};

const SpeedChip = ({ icon:Icon, label, value }) => (
  <div style={{ flex:'1 1 80px', padding:'9px 6px', background:'var(--bg-input)', borderRadius:8, textAlign:'center' }}>
    <Icon size={14} color={clr(value)}/>
    <div style={{ fontSize:10, color:'var(--text-muted)', marginTop:2 }}>{label}</div>
    <div style={{ fontSize:11, fontWeight:600, color:clr(value), marginTop:1 }}>{value||'—'}</div>
  </div>
);

/* ── SQL syntax coloring (simple) ───────────────────────────────────── */
function SQLBlock({ sql }) {
  if (!sql) return null;
  const escaped = sql.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const keywords = /\b(SELECT|FROM|WHERE|JOIN|LEFT|RIGHT|INNER|OUTER|ON|GROUP BY|ORDER BY|HAVING|LIMIT|OFFSET|INSERT INTO|UPDATE|DELETE|CREATE|DROP|ALTER|TABLE|INDEX|VALUES|SET|AS|AND|OR|NOT|IN|EXISTS|BETWEEN|LIKE|IS NULL|IS NOT NULL|DISTINCT|COUNT|SUM|AVG|MAX|MIN|UNION|CASE|WHEN|THEN|ELSE|END|WITH|COALESCE|IFNULL|NOW|DATE|CAST)\b/gi;
  const highlighted = escaped
    .replace(/(\b\d+\b)/g, '<span style="color:#ffd166">$1</span>')
    .replace(/('.*?')/g, '<span style="color:#00d4a0">$1</span>')
    .replace(keywords, m => `<span style="color:#6c63ff;font-weight:600">${m}</span>`);
  return (
    <pre style={{ background:'#08081a', border:'1px solid var(--border)', borderRadius:8, padding:'13px 15px',
      fontFamily:'var(--font-mono)', fontSize:12.5, lineHeight:1.85, color:'#e0e0ff',
      overflowX:'auto', whiteSpace:'pre-wrap', wordBreak:'break-word', margin:0 }}
      dangerouslySetInnerHTML={{ __html: highlighted }}
    />
  );
}

/* ── Alternative Card ───────────────────────────────────────────────── */
function AltCard({ alt, idx, rec, selected, onSelect, onCopy, onDl, onSave, onExplain, dbType }) {
  const [open, setOpen] = useState(rec);
  const p = alt.optimizationProfile || {};
  const score = p.overallScore;
  const scoreColor = score>=80?'var(--green)':score>=60?'var(--yellow)':'var(--red)';
  const dbInfo = DB_TYPES.find(d=>d.value===dbType) || DB_TYPES[0];

  return (
    <div style={{ background:'var(--bg-card)', borderRadius:13, padding:18,
      border: selected ? '2px solid var(--accent)' : rec ? '1px solid var(--green)' : '1px solid var(--border)',
      position:'relative', transition:'border-color .2s' }}>
      {rec && <div style={{ position:'absolute', top:-1, right:16, background:'var(--green)', color:'#000', fontSize:10, fontWeight:700, padding:'2px 10px', borderRadius:'0 0 8px 8px' }}>★ RECOMMENDED</div>}

      {/* header */}
      <div style={{ display:'flex', alignItems:'flex-start', gap:10, marginBottom:10, paddingTop: rec?4:0 }}>
        <div onClick={()=>onSelect(idx)} style={{ width:28, height:28, borderRadius:'50%', background:selected?'var(--accent)':'var(--bg-hover)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:13, fontWeight:700, cursor:'pointer', color:selected?'#fff':'var(--text-muted)', flexShrink:0, marginTop:1 }}>{idx+1}</div>
        <div style={{ flex:1 }}>
          <div style={{ display:'flex', alignItems:'center', gap:7, flexWrap:'wrap', marginBottom:4 }}>
            <span style={{ fontWeight:700, fontSize:14 }}>{alt.label||`Option ${idx+1}`}</span>
            <DiffBadge d={alt.difficulty}/>
            {score!=null && <span style={{ padding:'2px 9px', background:`${scoreColor}22`, color:scoreColor, borderRadius:20, fontSize:11, fontWeight:700 }}>{score}/100</span>}
            <span style={{ padding:'2px 8px', background:`${dbInfo.color}22`, color:dbInfo.color, borderRadius:8, fontSize:11, fontWeight:600 }}>{dbInfo.icon} {dbInfo.label}</span>
            {alt.isDangerous && <span style={{ display:'flex', alignItems:'center', gap:3, padding:'2px 8px', background:'var(--red-dim)', color:'var(--red)', borderRadius:12, fontSize:11 }}><AlertTriangle size={10}/>{alt.riskLevel}</span>}
          </div>
          <p style={{ fontSize:12, color:'var(--text-muted)', lineHeight:1.5 }}>{alt.description}</p>
        </div>
        <button onClick={()=>setOpen(!open)} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--text-muted)', padding:4 }}>
          {open ? <ChevronUp size={15}/> : <ChevronDown size={15}/>}
        </button>
      </div>

      {/* perf badges */}
      {p.executionSpeed && (
        <div style={{ display:'flex', gap:5, marginBottom:10 }}>
          <SpeedChip icon={Zap} label="Speed" value={p.executionSpeed}/>
          <SpeedChip icon={HardDrive} label="Memory" value={p.memoryUsage}/>
          <SpeedChip icon={Cpu} label="CPU" value={p.cpuUsage}/>
          <SpeedChip icon={TrendingUp} label="Scale" value={p.scalability}/>
          <SpeedChip icon={BookOpen} label="Readability" value={p.readability}/>
        </div>
      )}

      {open && (
        <>
          {alt.isDangerous && (
            <div style={{ background:'var(--red-dim)', border:'1px solid rgba(255,77,109,.3)', borderRadius:8, padding:'9px 12px', marginBottom:10, display:'flex', gap:8, alignItems:'center', fontSize:12, color:'var(--red)' }}>
              <AlertTriangle size={13}/><span><b>Danger:</b> {alt.dangerReason}</span>
            </div>
          )}

          <SQLBlock sql={alt.sql}/>

          {/* info chips */}
          <div style={{ display:'flex', gap:7, flexWrap:'wrap', margin:'10px 0' }}>
            {alt.tablesUsed?.length>0 && <Chip icon={Database} label="Tables" value={alt.tablesUsed.join(', ')} color="var(--accent)"/>}
            {alt.affectedTables?.length>0 && <Chip icon={AlertTriangle} label="Affected Tables" value={alt.affectedTables.join(', ')} color="var(--red)"/>}
            {alt.estimatedRows && <Chip icon={Activity} label="~Rows Returned" value={alt.estimatedRows} color="var(--blue)"/>}
            {alt.estimatedAffectedRows && alt.estimatedAffectedRows!=='Unknown' && <Chip icon={Table} label="Rows Affected" value={alt.estimatedAffectedRows} color="var(--yellow)"/>}
          </div>

          {/* concepts */}
          {alt.concepts?.length>0 && (
            <div style={{ display:'flex', gap:5, flexWrap:'wrap', marginBottom:10 }}>
              {alt.concepts.map((c,i)=><span key={i} style={{ padding:'2px 9px', background:'var(--accent-dim)', color:'var(--accent)', borderRadius:20, fontSize:11, fontFamily:'var(--font-mono)' }}>{c}</span>)}
            </div>
          )}

          {/* explanation inline */}
          {alt.explanation && (
            <div style={{ padding:'10px 13px', background:'var(--bg-input)', borderRadius:8, marginBottom:10 }}>
              <p style={{ fontSize:11, fontWeight:600, color:'var(--text-muted)', marginBottom:5, textTransform:'uppercase', letterSpacing:.4 }}>📖 Explanation</p>
              <p style={{ fontSize:13, color:'var(--text-secondary)', lineHeight:1.7 }}>{alt.explanation}</p>
              {alt.stepByStep?.length>0 && (
                <div style={{ marginTop:8 }}>
                  {alt.stepByStep.map((s,i)=>(
                    <div key={i} style={{ display:'flex', gap:8, fontSize:12, color:'var(--text-muted)', marginBottom:3 }}>
                      <span style={{ color:'var(--accent)', fontWeight:700, flexShrink:0 }}>Step {i+1}</span>{s}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* pros/cons */}
          {(alt.pros?.length>0||alt.cons?.length>0) && (
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginBottom:10 }}>
              {alt.pros?.length>0 && <div style={{ background:'var(--green-dim)', borderRadius:8, padding:'9px 11px' }}>
                <p style={{ fontSize:11, fontWeight:700, color:'var(--green)', marginBottom:5, textTransform:'uppercase' }}>Pros</p>
                {alt.pros.map((x,i)=><p key={i} style={{ fontSize:12, color:'var(--text-secondary)', marginBottom:2 }}>+ {x}</p>)}
              </div>}
              {alt.cons?.length>0 && <div style={{ background:'var(--red-dim)', borderRadius:8, padding:'9px 11px' }}>
                <p style={{ fontSize:11, fontWeight:700, color:'var(--red)', marginBottom:5, textTransform:'uppercase' }}>Cons</p>
                {alt.cons.map((x,i)=><p key={i} style={{ fontSize:12, color:'var(--text-secondary)', marginBottom:2 }}>− {x}</p>)}
              </div>}
            </div>
          )}

          {alt.validationNotes && (
            <div style={{ fontSize:12, color:'var(--text-muted)', padding:'7px 11px', background:'var(--bg-input)', borderRadius:7, marginBottom:10, display:'flex', gap:7 }}>
              <Info size={12} style={{ flexShrink:0, marginTop:1 }}/>{alt.validationNotes}
            </div>
          )}

          <div style={{ display:'flex', gap:7, paddingTop:10, borderTop:'1px solid var(--border)', flexWrap:'wrap' }}>
            <button onClick={()=>onSelect(idx)} className="btn btn-sm" style={{ background:selected?'var(--accent-dim)':'var(--bg-hover)', color:selected?'var(--accent)':'var(--text-secondary)', border:`1px solid ${selected?'var(--accent)':'var(--border)'}` }}>
              {selected?<><Check size={12}/>Selected</>:'Select'}
            </button>
            <button onClick={()=>onCopy(alt.sql)} className="btn btn-ghost btn-sm"><Copy size={12}/>Copy</button>
            <button onClick={()=>onDl(alt.sql,alt.label)} className="btn btn-ghost btn-sm"><Download size={12}/>Download</button>
            <button onClick={()=>onSave(alt.sql,alt.label)} className="btn btn-ghost btn-sm"><Save size={12}/>Save</button>
          </div>
        </>
      )}
    </div>
  );
}

/* ── Performance Panel ──────────────────────────────────────────────── */
function PerfPanel({ profile }) {
  if (!profile) return <p style={{ color:'var(--text-muted)', fontSize:13 }}>No data yet.</p>;
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
      <div style={{ display:'flex', gap:7, flexWrap:'wrap' }}>
        {[['Exec Time',profile.executionTimeEstimate,Clock],['Memory',profile.memoryUsageEstimate,HardDrive],['CPU',profile.cpuUsageEstimate,Cpu],['I/O',profile.ioOperations,Activity]].map(([l,v,I])=>(
          <div key={l} style={{ flex:'1 1 110px', padding:'12px 8px', background:'var(--bg-input)', borderRadius:10, textAlign:'center' }}>
            <I size={17} color="var(--accent)" style={{ marginBottom:5 }}/>
            <div style={{ fontSize:11, color:'var(--text-muted)', marginBottom:2 }}>{l}</div>
            <div style={{ fontSize:12, fontWeight:600 }}>{v||'—'}</div>
          </div>
        ))}
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
        <div style={{ padding:'9px 11px', background:'var(--bg-input)', borderRadius:8 }}>
          <p style={{ fontSize:11, color:'var(--text-muted)', marginBottom:3 }}>Index Usage</p>
          <p style={{ fontSize:12, color:'var(--text-secondary)' }}>{profile.indexUsage||'—'}</p>
        </div>
        <div style={{ padding:'9px 11px', background:'var(--bg-input)', borderRadius:8 }}>
          <p style={{ fontSize:11, color:'var(--text-muted)', marginBottom:3 }}>Join Complexity</p>
          <p style={{ fontSize:12, color:'var(--text-secondary)' }}>{profile.joinComplexity||'—'}</p>
        </div>
      </div>
      {profile.scalabilityScore!=null && (
        <div>
          <div style={{ display:'flex', justifyContent:'space-between', marginBottom:5 }}>
            <span style={{ fontSize:12, color:'var(--text-muted)' }}>Scalability Score</span>
            <span style={{ fontSize:12, fontWeight:700, color:profile.scalabilityScore>=70?'var(--green)':profile.scalabilityScore>=50?'var(--yellow)':'var(--red)' }}>{profile.scalabilityScore}/100</span>
          </div>
          <div style={{ height:5, background:'var(--border)', borderRadius:3, overflow:'hidden' }}>
            <div style={{ height:'100%', width:`${profile.scalabilityScore}%`, background:profile.scalabilityScore>=70?'var(--green)':profile.scalabilityScore>=50?'var(--yellow)':'var(--red)', borderRadius:3 }}/>
          </div>
        </div>
      )}
      {profile.bottlenecks?.length>0 && (
        <div style={{ padding:'9px 11px', background:'var(--yellow-dim)', border:'1px solid rgba(255,209,102,.3)', borderRadius:8 }}>
          <p style={{ fontSize:12, fontWeight:600, color:'var(--yellow)', marginBottom:5 }}>⚠ Bottlenecks</p>
          {profile.bottlenecks.map((b,i)=><p key={i} style={{ fontSize:12, color:'var(--text-secondary)', marginBottom:2 }}>• {b}</p>)}
        </div>
      )}
      {profile.indexSuggestions?.length>0 && (
        <div style={{ padding:'9px 11px', background:'var(--accent-dim)', borderRadius:8 }}>
          <p style={{ fontSize:12, fontWeight:600, color:'var(--accent)', marginBottom:5 }}>💡 Index Suggestions</p>
          {profile.indexSuggestions.map((s,i)=><p key={i} style={{ fontSize:11, color:'var(--text-secondary)', fontFamily:'var(--font-mono)', marginBottom:3 }}>{s}</p>)}
        </div>
      )}
      {profile.overallPerformance && (
        <div style={{ display:'flex', alignItems:'center', gap:8, padding:'9px 11px', background:'var(--bg-input)', borderRadius:8 }}>
          <span style={{ fontSize:12, color:'var(--text-muted)' }}>Overall:</span>
          <span style={{ fontWeight:600, fontSize:13, color:['Excellent','Good'].includes(profile.overallPerformance)?'var(--green)':profile.overallPerformance==='Fair'?'var(--yellow)':'var(--red)' }}>{profile.overallPerformance}</span>
        </div>
      )}
      {profile.explanation && <p style={{ fontSize:13, color:'var(--text-muted)', lineHeight:1.7 }}>{profile.explanation}</p>}
    </div>
  );
}

/* ── Validation Panel ───────────────────────────────────────────────── */
function ValPanel({ v }) {
  if (!v) return null;
  const allGood = !v.syntaxErrors?.length && !v.schemaErrors?.length && !v.warnings?.length;
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
      <div style={{ display:'flex', alignItems:'center', gap:9 }}>
        <ValBadge s={v.status}/><span style={{ fontSize:13, color:'var(--text-muted)' }}>{v.summary}</span>
      </div>
      {v.syntaxErrors?.length>0 && <ErrBox items={v.syntaxErrors} label="Syntax Errors" color="var(--red)"/>}
      {v.schemaErrors?.length>0 && <ErrBox items={v.schemaErrors} label="Schema Errors (unknown tables/columns)" color="var(--red)"/>}
      {v.warnings?.length>0 && <ErrBox items={v.warnings} label="Warnings" color="var(--yellow)"/>}
      {v.suggestions?.length>0 && <ErrBox items={v.suggestions} label="Suggestions" color="var(--accent)"/>}
      {allGood && (
        <div style={{ display:'flex', alignItems:'center', gap:8, padding:'10px 12px', background:'var(--green-dim)', borderRadius:8, fontSize:13, color:'var(--green)' }}>
          <CheckCircle size={14}/>All validation checks passed!
        </div>
      )}
    </div>
  );
}
function ErrBox({ items, label, color }) {
  return (
    <div style={{ padding:'9px 12px', background:`${color}15`, border:`1px solid ${color}33`, borderRadius:8 }}>
      <p style={{ fontSize:12, fontWeight:600, color, marginBottom:5 }}>{label}</p>
      {items.map((e,i)=><p key={i} style={{ fontSize:12, color:'var(--text-secondary)', marginBottom:2 }}>• {e}</p>)}
    </div>
  );
}

/* ── RBAC Panel ─────────────────────────────────────────────────────── */
const PERM_LIST = [
  {k:'canSelect',l:'SELECT',c:'#4da6ff'},{k:'canInsert',l:'INSERT',c:'#00d4a0'},
  {k:'canUpdate',l:'UPDATE',c:'#ffd166'},{k:'canDelete',l:'DELETE',c:'#ff4d6d'},
  {k:'canCreate',l:'CREATE',c:'#6c63ff'},{k:'canDrop',l:'DROP',c:'#ff4d6d'},
  {k:'canAlter',l:'ALTER',c:'#ffd166'},{k:'canTruncate',l:'TRUNCATE',c:'#ff4d6d'}
];
function RBACPanel({ rbac, user }) {
  const perms = user?.permissions || {};
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
      <div style={{ padding:'12px 15px', background:rbac?.allowed?'var(--green-dim)':'var(--red-dim)', border:`1px solid ${rbac?.allowed?'rgba(0,212,160,.3)':'rgba(255,77,109,.3)'}`, borderRadius:10, display:'flex', gap:11, alignItems:'center' }}>
        {rbac?.allowed ? <Unlock size={18} color="var(--green)"/> : <Lock size={18} color="var(--red)"/>}
        <div>
          <p style={{ fontSize:13, fontWeight:700, color:rbac?.allowed?'var(--green)':'var(--red)', marginBottom:2 }}>{rbac?.allowed?'Query Permitted':'Query Blocked'}</p>
          {rbac?.reason && <p style={{ fontSize:12, color:'var(--text-muted)' }}>{rbac.reason}</p>}
          {!rbac?.allowed && rbac?.requiredRole && <p style={{ fontSize:12, color:'var(--yellow)', marginTop:3 }}>Required: <b>{rbac.requiredRole}</b></p>}
        </div>
      </div>
      <div style={{ display:'flex', alignItems:'center', gap:8 }}>
        <span style={{ fontSize:13, color:'var(--text-muted)' }}>Your Role:</span>
        <span style={{ padding:'4px 13px', background:'var(--accent-dim)', color:'var(--accent)', borderRadius:20, fontSize:13, fontWeight:600, textTransform:'capitalize', display:'inline-flex', alignItems:'center', gap:5 }}>
          <Shield size={12}/>{user?.role||'user'}
        </span>
      </div>
      <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
        {PERM_LIST.map(({k,l,c})=>(
          <span key={k} style={{ padding:'5px 12px', borderRadius:8, fontSize:12, fontWeight:600, background:perms[k]?`${c}22`:'var(--bg-input)', color:perms[k]?c:'var(--text-muted)', border:`1px solid ${perms[k]?`${c}44`:'var(--border)'}`, display:'flex', alignItems:'center', gap:4 }}>
            {perms[k]?<Check size={11}/>:<X size={11}/>}{l}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ── Schema Explorer sidebar ────────────────────────────────────────── */
function SchemaViewer({ schemas, selectedSchemaId }) {
  const [openSchema, setOpenSchema] = useState(null);
  const [openTable, setOpenTable]   = useState(null);
  const schema = schemas.find(s=>s._id===selectedSchemaId);
  if (!schema) return (
    <div style={{ padding:'16px', textAlign:'center', color:'var(--text-muted)', fontSize:13 }}>
      <Database size={28} style={{ opacity:.2, marginBottom:8 }}/><p>No schema selected</p>
    </div>
  );
  return (
    <div style={{ fontSize:12 }}>
      <div style={{ padding:'10px 14px', fontWeight:600, color:'var(--text-primary)', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', gap:6 }}>
        <Database size={13} color="var(--accent)"/>{schema.name}
        <span style={{ marginLeft:'auto', color:'var(--text-muted)', fontSize:11 }}>{schema.tables?.length||0} tables</span>
      </div>
      {schema.tables?.map((t,ti)=>(
        <div key={ti}>
          <div onClick={()=>setOpenTable(openTable===ti?null:ti)} style={{ padding:'8px 14px', cursor:'pointer', display:'flex', alignItems:'center', gap:7, color:'var(--blue)', borderBottom:'1px solid var(--border)', background:'var(--bg-input)' }}>
            <Table size={11}/><span style={{ fontFamily:'var(--font-mono)', fontWeight:600 }}>{t.name}</span>
            <span style={{ marginLeft:'auto', color:'var(--text-muted)' }}>{t.columns?.length||0}</span>
            {openTable===ti?<ChevronUp size={11}/>:<ChevronDown size={11}/>}
          </div>
          {openTable===ti && t.columns?.map((c,ci)=>(
            <div key={ci} style={{ padding:'5px 20px', display:'flex', gap:10, borderBottom:'1px solid var(--border)', background:'var(--bg-primary)' }}>
              <span style={{ fontFamily:'var(--font-mono)', color:'var(--text-primary)', minWidth:90, fontSize:11 }}>{c.name}</span>
              <span style={{ color:'var(--text-muted)', fontSize:10 }}>{c.type}</span>
              <div style={{ marginLeft:'auto', display:'flex', gap:4 }}>
                {c.isPrimaryKey && <span style={{ fontSize:9, padding:'1px 5px', background:'rgba(255,209,102,.2)', color:'#ffd166', borderRadius:4 }}>PK</span>}
                {c.isForeignKey && <span style={{ fontSize:9, padding:'1px 5px', background:'rgba(77,166,255,.2)', color:'#4da6ff', borderRadius:4 }}>FK</span>}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/* ── PDF Export ─────────────────────────────────────────────────────── */
function exportToPDF(result, prompt, dbType, user) {
  const dbLabel = DB_TYPES.find(d=>d.value===dbType)?.label || dbType;
  const rec = result.alternatives?.[result.recommendedIndex];
  const p = result.performanceProfile || {};
  const v = result.validation || {};

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>QueryNova Report</title>
<style>
  * { box-sizing:border-box; margin:0; padding:0; }
  body { font-family: Arial, sans-serif; color: #1a1a2e; background:#fff; padding:32px; font-size:13px; }
  h1 { font-size:22px; color:#6c63ff; margin-bottom:4px; }
  h2 { font-size:15px; color:#333; margin:20px 0 8px; border-bottom:2px solid #6c63ff33; padding-bottom:4px; }
  h3 { font-size:13px; font-weight:700; margin:12px 0 6px; }
  .header { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:24px; padding-bottom:14px; border-bottom:2px solid #6c63ff; }
  .meta { font-size:11px; color:#666; margin-top:4px; }
  .badge { display:inline-block; padding:2px 9px; border-radius:20px; font-size:11px; font-weight:700; margin-right:5px; }
  .badge-easy { background:#00d4a022; color:#00d4a0; }
  .badge-medium { background:#ffd16622; color:#ffd166; }
  .badge-hard { background:#ff4d6d22; color:#ff4d6d; }
  .badge-valid { background:#00d4a022; color:#00d4a0; }
  .badge-warning { background:#ffd16622; color:#ffd166; }
  .badge-invalid { background:#ff4d6d22; color:#ff4d6d; }
  .badge-db { background:#6c63ff22; color:#6c63ff; }
  pre.sql { background:#08081a; color:#e0e0ff; padding:14px; border-radius:8px; font-size:12px; line-height:1.7; white-space:pre-wrap; word-break:break-word; margin:8px 0; font-family:monospace; }
  .grid2 { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin:8px 0; }
  .box { background:#f5f5ff; border:1px solid #e0e0ff; border-radius:8px; padding:12px; }
  .box-label { font-size:10px; font-weight:700; color:#888; text-transform:uppercase; letter-spacing:.5px; margin-bottom:5px; }
  .box-val { font-size:13px; font-weight:600; color:#333; }
  .perf-row { display:flex; gap:10px; margin:8px 0; }
  .perf-chip { flex:1; background:#f5f5ff; border-radius:8px; padding:10px 8px; text-align:center; }
  .perf-chip-label { font-size:10px; color:#888; margin-bottom:3px; }
  .perf-chip-val { font-size:12px; font-weight:700; }
  .alt-card { border:1px solid #e0e0ff; border-radius:10px; padding:14px; margin:10px 0; }
  .alt-card.recommended { border-color:#00d4a0; border-width:2px; }
  .pros-cons { display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-top:10px; }
  .pros { background:#00d4a011; border-radius:8px; padding:10px; }
  .cons { background:#ff4d6d11; border-radius:8px; padding:10px; }
  .section-label { font-size:10px; font-weight:700; color:#888; text-transform:uppercase; letter-spacing:.5px; margin-bottom:6px; }
  li { margin-bottom:3px; }
  .chip-row { display:flex; flex-wrap:wrap; gap:6px; margin:6px 0; }
  .chip { display:inline-block; padding:2px 9px; border-radius:6px; font-size:11px; background:#6c63ff22; color:#6c63ff; }
  .scalebar-wrap { margin:8px 0; }
  .scalebar-bg { height:6px; background:#e0e0ff; border-radius:3px; overflow:hidden; }
  .scalebar-fill { height:100%; border-radius:3px; }
  .footer { margin-top:32px; padding-top:12px; border-top:1px solid #e0e0ff; font-size:11px; color:#aaa; text-align:center; }
  @media print { body { padding:16px; } }
</style>
</head>
<body>
<div class="header">
  <div>
    <h1>⚡ QueryNova Report</h1>
    <div class="meta">Generated on ${new Date().toLocaleString()} · User: ${user?.name||'—'} (${user?.role||'user'}) · DB: <b>${dbLabel}</b></div>
  </div>
  <div>
    <span class="badge badge-db">${dbLabel}</span>
    <span class="badge badge-${v.status||'valid'}">${v.status==='valid'?'✓ Valid':v.status==='warning'?'⚠ Warning':'✗ Invalid'}</span>
  </div>
</div>

<h2>📝 Prompt</h2>
<div style="background:#f5f5ff;border-radius:8px;padding:12px;font-style:italic;color:#333;">"${prompt}"</div>

<h2>⭐ Recommended Query</h2>
${rec ? `
<div style="background:#00d4a011;border:2px solid #00d4a0;border-radius:10px;padding:14px;margin-bottom:4px;">
  <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
    <b style="font-size:14px;">${rec.label}</b>
    <span class="badge badge-${(rec.difficulty||'easy').toLowerCase()}">${rec.difficulty}</span>
    ${rec.optimizationProfile?.overallScore ? `<span class="badge" style="background:#6c63ff22;color:#6c63ff;">${rec.optimizationProfile.overallScore}/100</span>` : ''}
  </div>
  <pre class="sql">${(rec.sql||'').replace(/</g,'&lt;')}</pre>
  ${rec.explanation ? `<p style="color:#555;line-height:1.7;margin-top:8px;">${rec.explanation}</p>` : ''}
  <div class="chip-row" style="margin-top:8px;">
    ${(rec.tablesUsed||[]).map(t=>`<span class="chip">📋 ${t}</span>`).join('')}
    ${rec.estimatedRows ? `<span class="chip" style="background:#4da6ff22;color:#4da6ff;">~Rows: ${rec.estimatedRows}</span>` : ''}
    ${rec.estimatedAffectedRows && rec.estimatedAffectedRows!=='Unknown' ? `<span class="chip" style="background:#ffd16622;color:#ffd166;">Affected: ${rec.estimatedAffectedRows}</span>` : ''}
  </div>
</div>` : '<p>No recommended query</p>'}

<h2>📊 Performance Analysis</h2>
<div class="perf-row">
  ${[['Exec Time',p.executionTimeEstimate],['Memory',p.memoryUsageEstimate],['CPU',p.cpuUsageEstimate],['I/O',p.ioOperations]].map(([l,v2])=>`
  <div class="perf-chip"><div class="perf-chip-label">${l}</div><div class="perf-chip-val">${v2||'—'}</div></div>`).join('')}
</div>
<div class="grid2">
  <div class="box"><div class="box-label">Index Usage</div><div class="box-val">${p.indexUsage||'—'}</div></div>
  <div class="box"><div class="box-label">Join Complexity</div><div class="box-val">${p.joinComplexity||'—'}</div></div>
  <div class="box"><div class="box-label">Overall Performance</div><div class="box-val">${p.overallPerformance||'—'}</div></div>
  <div class="box"><div class="box-label">Scalability Score</div><div class="box-val">${p.scalabilityScore||'—'}/100</div></div>
</div>
${p.scalabilityScore!=null?`<div class="scalebar-wrap"><div style="display:flex;justify-content:space-between;font-size:11px;color:#888;margin-bottom:4px;"><span>Scalability</span><span>${p.scalabilityScore}/100</span></div><div class="scalebar-bg"><div class="scalebar-fill" style="width:${p.scalabilityScore}%;background:${p.scalabilityScore>=70?'#00d4a0':p.scalabilityScore>=50?'#ffd166':'#ff4d6d'};"></div></div></div>`:''}
${p.bottlenecks?.length ? `<h3>⚠ Bottlenecks</h3><ul>${p.bottlenecks.map(b=>`<li>${b}</li>`).join('')}</ul>` : ''}
${p.indexSuggestions?.length ? `<h3>💡 Index Suggestions</h3><ul>${p.indexSuggestions.map(s=>`<li><code>${s}</code></li>`).join('')}</ul>` : ''}

<h2>✓ Validation Report</h2>
<p>Status: <span class="badge badge-${v.status||'valid'}">${v.summary||'—'}</span></p>
${v.syntaxErrors?.length ? `<h3>Syntax Errors</h3><ul>${v.syntaxErrors.map(e=>`<li>${e}</li>`).join('')}</ul>` : ''}
${v.schemaErrors?.length ? `<h3>Schema Errors</h3><ul>${v.schemaErrors.map(e=>`<li>${e}</li>`).join('')}</ul>` : ''}
${v.warnings?.length ? `<h3>Warnings</h3><ul>${v.warnings.map(w=>`<li>${w}</li>`).join('')}</ul>` : ''}
${v.suggestions?.length ? `<h3>Suggestions</h3><ul>${v.suggestions.map(s=>`<li>${s}</li>`).join('')}</ul>` : ''}
${!v.syntaxErrors?.length && !v.schemaErrors?.length && !v.warnings?.length ? '<p style="color:#00d4a0;font-weight:600;">✓ All validation checks passed!</p>' : ''}

<h2>⚡ All SQL Alternatives</h2>
${(result.alternatives||[]).map((alt,i)=>`
<div class="alt-card ${i===result.recommendedIndex?'recommended':''}">
  <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
    <span style="width:22px;height:22px;border-radius:50%;background:${i===result.recommendedIndex?'#00d4a0':'#e0e0ff'};color:${i===result.recommendedIndex?'#000':'#333'};display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;">${i+1}</span>
    <b>${alt.label}</b>
    <span class="badge badge-${(alt.difficulty||'easy').toLowerCase()}">${alt.difficulty}</span>
    ${alt.optimizationProfile?.overallScore ? `<span class="badge" style="background:#6c63ff22;color:#6c63ff;">${alt.optimizationProfile.overallScore}/100</span>` : ''}
    ${i===result.recommendedIndex ? '<span style="color:#00d4a0;font-size:11px;font-weight:700;">★ RECOMMENDED</span>' : ''}
  </div>
  <p style="color:#666;font-size:12px;margin-bottom:8px;">${alt.description||''}</p>
  <pre class="sql">${(alt.sql||'').replace(/</g,'&lt;')}</pre>
  ${alt.explanation ? `<p style="color:#555;font-size:12px;line-height:1.6;margin-top:6px;">${alt.explanation}</p>` : ''}
  ${(alt.tablesUsed?.length||alt.estimatedRows) ? `<div class="chip-row">${(alt.tablesUsed||[]).map(t=>`<span class="chip">📋 ${t}</span>`).join('')}${alt.estimatedRows?`<span class="chip" style="background:#4da6ff22;color:#4da6ff;">~${alt.estimatedRows}</span>`:''}${alt.estimatedAffectedRows&&alt.estimatedAffectedRows!=='Unknown'?`<span class="chip" style="background:#ffd16622;color:#ffd166;">Affected: ${alt.estimatedAffectedRows}</span>`:''}</div>` : ''}
  ${alt.concepts?.length ? `<div class="chip-row">${alt.concepts.map(c=>`<span style="padding:2px 8px;border-radius:10px;font-size:10px;background:#6c63ff15;color:#6c63ff;font-family:monospace;">${c}</span>`).join('')}</div>` : ''}
  ${(alt.pros?.length||alt.cons?.length) ? `<div class="pros-cons">${alt.pros?.length?`<div class="pros"><div class="section-label">Pros</div>${alt.pros.map(p2=>`<div>+ ${p2}</div>`).join('')}</div>`:''}${alt.cons?.length?`<div class="cons"><div class="section-label">Cons</div>${alt.cons.map(c2=>`<div>− ${c2}</div>`).join('')}</div>`:''}</div>` : ''}
</div>`).join('')}

<div class="footer">QueryNova AI SQL Generator · ${new Date().toLocaleDateString()} · ${dbLabel} · ${user?.name||'—'}</div>
</body></html>`;

  const w = window.open('','_blank','width=900,height=700');
  w.document.write(html);
  w.document.close();
  w.focus();
  setTimeout(()=>{ w.print(); }, 600);
}

/* ── MAIN PAGE ──────────────────────────────────────────────────────── */
export default function GeneratorPage() {
  const location = useLocation();
  const [prompt, setPrompt]         = useState(location.state?.prompt || '');
  const [loading, setLoading]       = useState(false);
  const [result, setResult]         = useState(null);
  const [schemas, setSchemas]       = useState([]);
  const [selSchema, setSelSchema]   = useState('');
  const [dbType, setDbType]         = useState('mysql');
  const [activeTab, setActiveTab]   = useState('alternatives');
  const [selIdx, setSelIdx]         = useState(0);
  const [saveModal, setSaveModal]   = useState({ open:false, sql:'', title:'' });
  const [currentUser, setCurrentUser] = useState(null);
  const [showSchema, setShowSchema] = useState(false);

  const [total, setTotal] = useState(0);
  const [warning, setWarning] = useState('');

  useEffect(() => {
    queryAPI.count().then(r=>setTotal(r.data.data.totalQueries)).catch(()=>{});
    schemaAPI.getAll().then(r=>setSchemas(r.data.data)).catch(()=>{});
    try { setCurrentUser(JSON.parse(localStorage.getItem('user'))); } catch {}
  }, []);
  useEffect(() => {
    if (location.state?.prompt) { setPrompt(location.state.prompt); window.history.replaceState({},document.title); }
  }, [location.state]);

  const generate = async () => {
    if (!prompt.trim()) { toast.error('Enter a prompt'); return; }
    setLoading(true); setResult(null); setWarning('');
    try {
      const res = await queryAPI.generate({ prompt, schemaId: selSchema||undefined, dbType });
      setResult(res.data.data);
      setTotal(res.data.data.totalQueries);
      setSelIdx(res.data.data.recommendedIndex||0);
      setActiveTab('alternatives');
      toast.success(`3 ${DB_TYPES.find(d=>d.value===dbType)?.label} queries generated!`);
    } catch(err) { setWarning(err.message||'Generation failed'); }
    finally { setLoading(false); }
  };

  const copy = sql => navigator.clipboard.writeText(sql).then(()=>toast.success('Copied!'));
  const dl   = (sql,label='query') => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([sql],{type:'text/plain'}));
    a.download = `${(label||'query').replace(/\s+/g,'_').toLowerCase()}.sql`;
    a.click(); toast.success('Downloaded!');
  };
  const openSave = (sql,label) => setSaveModal({open:true,sql,title:label||''});
  const doSave = async () => {
    if (!saveModal.title.trim()) { toast.error('Enter a title'); return; }
    try {
      await savedAPI.save({title:saveModal.title,sql:saveModal.sql,prompt});
      toast.success('Saved!'); setSaveModal({open:false,sql:'',title:''});
    } catch { toast.error('Failed to save'); }
  };

  const TABS = [
    { key:'alternatives', label:'⚡ Alternatives', badge:result?.alternatives?.length },
    { key:'validation',   label:'✓ Validation' },
    { key:'performance',  label:'📊 Performance' },
    { key:'rbac',         label:'🔐 Permissions' },
  ];

  const dbInfo = DB_TYPES.find(d=>d.value===dbType)||DB_TYPES[0];

  return (
    <div style={{ display:'flex', gap:0, minHeight:'calc(100vh - 58px)' }}>
      {/* Schema sidebar */}
      {showSchema && selSchema && (
        <div style={{ width:240, flexShrink:0, background:'var(--bg-secondary)', borderRight:'1px solid var(--border)', overflow:'auto', maxHeight:'calc(100vh - 58px)', position:'sticky', top:0 }}>
          <div style={{ padding:'10px 14px', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
            <span style={{ fontSize:12, fontWeight:600, color:'var(--text-muted)' }}>SCHEMA EXPLORER</span>
            <button onClick={()=>setShowSchema(false)} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--text-muted)', padding:2 }}><X size={14}/></button>
          </div>
          <SchemaViewer schemas={schemas} selectedSchemaId={selSchema}/>
        </div>
      )}

      {/* Main content */}
      <div style={{ flex:1, padding:22, display:'flex', flexDirection:'column', gap:18, minWidth:0 }}>
        <div>
          <h1 style={{ fontSize:22, fontWeight:700, marginBottom:3 }}>SQL Generator</h1>
          <p style={{ fontSize:13, color:'var(--text-muted)' }}>Describe your query → get 3 alternatives with explanation, performance analysis, and PDF export</p>
        </div>

        {/* Prompt card */}
        <div className="card" style={{ padding:0, overflow:'hidden' }}>
          {/* Suggestion chips */}
          <div style={{ display:'flex', alignItems:'center', gap:7, padding:'8px 16px', borderBottom:'1px solid var(--border)', flexWrap:'wrap' }}>
            <span style={{ fontSize:11, color:'var(--text-muted)', fontWeight:600, flexShrink:0 }}>TRY:</span>
            {SUGGESTIONS.map((s,i)=>(
              <button key={i} onClick={()=>setPrompt(s)} style={{ padding:'3px 10px', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:20, fontSize:11, color:'var(--text-muted)', cursor:'pointer', whiteSpace:'nowrap' }}>{s}</button>
            ))}
          </div>

          <div style={{ padding:'14px 18px 16px' }}>
            <textarea value={prompt} onChange={e=>setPrompt(e.target.value)}
              onKeyDown={e=>(e.ctrlKey||e.metaKey)&&e.key==='Enter'&&generate()}
              placeholder="Describe what data you need in plain English..."
              style={{ width:'100%', padding:'12px 14px', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:9, color:'var(--text-primary)', fontFamily:'var(--font-sans)', fontSize:14, outline:'none', resize:'vertical', lineHeight:1.7, marginBottom:10, minHeight:80 }}
            />

            {/* Controls row */}
            <div style={{ display:'flex', alignItems:'center', gap:10, flexWrap:'wrap' }}>
              {/* DB Type selector */}
              <div style={{ display:'flex', gap:0, border:'1px solid var(--border)', borderRadius:8, overflow:'hidden' }}>
                {DB_TYPES.map(db=>(
                  <button key={db.value} onClick={()=>setDbType(db.value)} style={{ padding:'7px 13px', background:dbType===db.value?`${db.color}22`:'var(--bg-input)', border:'none', borderRight:'1px solid var(--border)', color:dbType===db.value?db.color:'var(--text-muted)', fontSize:12, fontWeight:dbType===db.value?700:400, cursor:'pointer', display:'flex', alignItems:'center', gap:4, transition:'all .15s' }}>
                    {db.icon} {db.label}
                  </button>
                ))}
              </div>

              {/* Schema selector */}
              {schemas.length>0 ? (
                <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                  <select value={selSchema} onChange={e=>setSelSchema(e.target.value)} style={{ padding:'7px 11px', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:8, color:'var(--text-secondary)', fontSize:12, outline:'none' }}>
                    <option value="">No schema</option>
                    {schemas.map(s=><option key={s._id} value={s._id}>{s.name}</option>)}
                  </select>
                  {selSchema && (
                    <button onClick={()=>setShowSchema(!showSchema)} className="btn btn-ghost btn-sm" style={{ padding:'6px 10px' }}>
                      <Layers size={13}/>{showSchema?'Hide':'Show'} Tables
                    </button>
                  )}
                </div>
              ) : (
                <span style={{ fontSize:12, color:'var(--text-muted)' }}><Database size={12} style={{ marginRight:4, verticalAlign:'middle' }}/>Add a schema for smarter SQL</span>
              )}

              <span style={{ fontSize:11, color:'var(--text-muted)', marginLeft:'auto' }}>Ctrl+Enter</span>
              <button className="btn btn-primary" onClick={generate} disabled={loading} style={{ minWidth:190 }}>
                {loading ? <><div className="spinner"/>Generating…</> : <><Zap size={15}/>Generate 3 {dbInfo.icon} Alternatives</>}
              </button>
            </div>
          </div>
        </div>

        <p style={{ fontSize:13, color:'var(--text-muted)', margin:'10px 0' }}>Total queries generated: <b>{total}</b></p>
        {(warning || result?.schemaWarning) && (
          <div role="alert" style={{ border:'1px solid var(--yellow)', color:'var(--yellow)', borderRadius:10, padding:'10px 14px', marginBottom:14 }}>
            ⚠️ {warning || result.schemaWarning}
          </div>
        )}

        {/* Results */}
        {result && (
          <div className="fade-in">
            {/* RBAC block banner */}
            {!result.rbac?.allowed && (
              <div style={{ background:'var(--red-dim)', border:'1px solid rgba(255,77,109,.4)', borderRadius:10, padding:'12px 16px', marginBottom:14, display:'flex', gap:10, alignItems:'center' }}>
                <Lock size={18} color="var(--red)"/>
                <div>
                  <p style={{ fontWeight:700, color:'var(--red)', marginBottom:2 }}>Query Blocked</p>
                  <p style={{ fontSize:12, color:'var(--text-muted)' }}>{result.rbac?.reason}</p>
                  {result.rbac?.requiredRole && <p style={{ fontSize:12, color:'var(--yellow)', marginTop:2 }}>Required role: <b>{result.rbac.requiredRole}</b></p>}
                </div>
              </div>
            )}

            {/* Summary bar */}
            <div style={{ display:'flex', alignItems:'center', gap:8, padding:'10px 14px', background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:10, marginBottom:14, flexWrap:'wrap' }}>
              <Award size={14} color="var(--green)"/>
              <span style={{ fontSize:13, color:'var(--text-muted)' }}>Recommended:</span>
              <span style={{ fontSize:13, fontWeight:600 }}>{result.alternatives?.[result.recommendedIndex]?.label}</span>
              {result.recommendedReason && <span style={{ fontSize:12, color:'var(--text-muted)' }}>— {result.recommendedReason}</span>}
              <div style={{ marginLeft:'auto', display:'flex', gap:6, alignItems:'center', flexWrap:'wrap' }}>
                <span style={{ padding:'3px 10px', background:`${dbInfo.color}22`, color:dbInfo.color, borderRadius:20, fontSize:12, fontWeight:600 }}>{dbInfo.icon} {dbInfo.label}</span>
                <ValBadge s={result.validation?.status}/>
                {/* PDF export button */}
                <button className="btn btn-sm" onClick={()=>exportToPDF(result,prompt,dbType,currentUser)}
                  style={{ background:'var(--red-dim)', color:'var(--red)', border:'1px solid rgba(255,77,109,.3)' }}>
                  <FileText size={13}/>Export PDF
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div style={{ display:'flex', borderBottom:'1px solid var(--border)', marginBottom:14, overflowX:'auto' }}>
              {TABS.map(t=>(
                <button key={t.key} onClick={()=>setActiveTab(t.key)} style={{ padding:'9px 16px', background:'transparent', border:'none', color:activeTab===t.key?'var(--accent)':'var(--text-muted)', fontSize:13, fontWeight:500, cursor:'pointer', whiteSpace:'nowrap', borderBottom:activeTab===t.key?'2px solid var(--accent)':'2px solid transparent', display:'flex', alignItems:'center', gap:5 }}>
                  {t.label}
                  {t.badge && <span style={{ padding:'1px 6px', background:'var(--accent-dim)', color:'var(--accent)', borderRadius:10, fontSize:11 }}>{t.badge}</span>}
                </button>
              ))}
            </div>

            {/* Alternative cards */}
            {activeTab==='alternatives' && (
              <div style={{ display:'flex', flexDirection:'column', gap:13 }}>
                {result.alternatives?.map((alt,i)=>(
                  <AltCard key={i} alt={alt} idx={i} rec={i===result.recommendedIndex} selected={i===selIdx}
                    onSelect={setSelIdx} onCopy={copy} onDl={dl} onSave={openSave} dbType={dbType}/>
                ))}
              </div>
            )}

            {activeTab==='validation' && (
              <div className="card">
                <h3 style={{ fontSize:15, fontWeight:600, marginBottom:14 }}>Validation Report
                  <span style={{ fontSize:12, fontWeight:400, color:'var(--text-muted)', marginLeft:8 }}>— {dbInfo.icon} {dbInfo.label}</span>
                </h3>
                <ValPanel v={result.validation}/>
              </div>
            )}

            {activeTab==='performance' && (
              <div className="card">
                <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14 }}>
                  <h3 style={{ fontSize:15, fontWeight:600 }}>Performance Analysis</h3>
                  <button className="btn btn-sm" onClick={()=>exportToPDF(result,prompt,dbType,currentUser)}
                    style={{ background:'var(--red-dim)', color:'var(--red)', border:'1px solid rgba(255,77,109,.3)' }}>
                    <FileText size={13}/>Export PDF
                  </button>
                </div>
                <PerfPanel profile={result.performanceProfile}/>
              </div>
            )}

            {activeTab==='rbac' && (
              <div className="card">
                <h3 style={{ fontSize:15, fontWeight:600, marginBottom:14 }}>Role-Based Access Control</h3>
                <RBACPanel rbac={result.rbac} user={currentUser}/>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Save modal */}
      {saveModal.open && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.75)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000 }}>
          <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:13, padding:26, width:'100%', maxWidth:400 }}>
            <h3 style={{ marginBottom:14, fontSize:15 }}>Save Query</h3>
            <input className="input" placeholder="Title..." value={saveModal.title} onChange={e=>setSaveModal(p=>({...p,title:e.target.value}))} style={{ marginBottom:14 }}/>
            <div style={{ display:'flex', gap:9, justifyContent:'flex-end' }}>
              <button className="btn btn-ghost" onClick={()=>setSaveModal({open:false,sql:'',title:''})}>Cancel</button>
              <button className="btn btn-primary" onClick={doSave}><Save size={13}/>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
