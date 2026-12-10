import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { queryAPI, schemaAPI } from '../utils/api';

const box = { width:'100%', padding:12, marginBottom:12, borderRadius:8, background:'transparent', color:'inherit', border:'1px solid #2a2a45', fontFamily:'monospace' };

export default function ErrorResolverPage() {
  const [form, setForm] = useState({ errorMessage:'', sql:'', dbType:'mysql', schemaId:'' });
  const [schemas, setSchemas] = useState([]);
  const [fix, setFix] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = key => e => setForm({ ...form, [key]: e.target.value });

  useEffect(() => { schemaAPI.getAll().then(r => setSchemas(r.data.data)).catch(() => {}); }, []);

  const resolve = async () => {
    if (!form.errorMessage.trim() && !form.sql.trim()) return toast.error('Paste an error message or SQL');
    setBusy(true); setFix(null);
    try {
      const res = await queryAPI.autoFix(form.sql, form.errorMessage, form.dbType, form.schemaId || undefined);
      setFix(res.data.data);
    } catch (err) { toast.error(err.message || 'Failed to fix'); }
    finally { setBusy(false); }
  };

  return (
    <div className="card">
      <h2 style={{ marginBottom:12 }}>Error Resolver</h2>
      <textarea style={box} rows={4} placeholder="Paste the database error message" value={form.errorMessage} onChange={set('errorMessage')} />
      <textarea style={box} rows={5} placeholder="Paste the failing SQL (recommended)" value={form.sql} onChange={set('sql')} />
      <select style={box} value={form.dbType} onChange={set('dbType')}>
        <option value="mysql">MySQL</option><option value="postgresql">PostgreSQL</option><option value="sqlite">SQLite</option>
      </select>
      <select style={box} value={form.schemaId} onChange={set('schemaId')}>
        <option value="">No schema</option>
        {schemas.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
      </select>
      <button className="btn btn-primary" onClick={resolve} disabled={busy}>{busy ? 'Fixing...' : 'Fix error'}</button>
      {fix && (
        <div style={{ marginTop:16 }}>
          <h3>Corrected SQL</h3>
          <pre style={{ ...box, whiteSpace:'pre-wrap' }}>{fix.fixedSQL}</pre>
          <h3>Reason</h3>
          <p>{fix.reason}</p>
          <ul style={{ paddingLeft:20 }}>{fix.changesMade?.map((c, i) => <li key={i}>{c}</li>)}</ul>
        </div>
      )}
    </div>
  );
}
