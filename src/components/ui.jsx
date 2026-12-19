import React, { useEffect, useState, useCallback, useId } from 'react';
import { db } from '../lib/backend.js';
import { privacyWarnings, PRIVACY_NOTE } from '../lib/privacy.js';

export function Field({ label, hint, value, onChange, type = 'text', options, multiline, guard, required, ...rest }) {
  const id = useId();
  const hintId = hint || guard ? `${id}-h` : undefined;
  const flagged = guard ? privacyWarnings(value) : [];
  let input;
  if (options) {
    input = <select id={id} value={value ?? ''} onChange={(e) => onChange(e.target.value)} aria-describedby={hintId} required={required} {...rest}>
      <option value="">Choose…</option>
      {options.map((o) => typeof o === 'string' ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>;
  } else if (multiline) {
    input = <textarea id={id} value={value ?? ''} onChange={(e) => onChange(e.target.value)} aria-describedby={hintId} required={required} {...rest} />;
  } else {
    input = <input id={id} type={type} value={value ?? ''} onChange={(e) => onChange(type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value)} aria-describedby={hintId} required={required} {...rest} />;
  }
  return <div className="field">
    <label htmlFor={id}>{label}{required ? ' (required)' : ''}</label>
    {input}
    {(hint || guard) && <p className="hint" id={hintId}>{hint}{guard ? (hint ? ' ' : '') + PRIVACY_NOTE : ''}</p>}
    {flagged.length > 0 && <p className="hint warn" role="alert">This looks like medical or disability information ({flagged.join(', ')}). Please remove it before saving.</p>}
  </div>;
}

export const hasPrivacyIssue = (...texts) => texts.some((t) => privacyWarnings(t).length > 0);

export function Stat({ label, value }) {
  return <div className="card"><div className="statlabel">{label}</div><div className="stat">{value}</div></div>;
}

export function useCollection(path) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const reload = useCallback(async () => {
    try { setItems(await db.list(path)); setError(''); } catch (e) { setError(e.message); setItems([]); }
  }, [path]);
  useEffect(() => { reload(); }, [reload]);
  return { items: items || [], loading: items === null, error, reload };
}

// Simple add/edit/delete table for flat records.
export function CrudTable({ path, fields, title, emptyText = 'Nothing here yet.', canEdit = true, guardKeys = [] }) {
  const { items, loading, error, reload } = useCollection(path);
  const blank = Object.fromEntries(fields.map((f) => [f.key, f.default ?? '']));
  const [draft, setDraft] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const blocked = hasPrivacyIssue(...guardKeys.map((k) => draft[k]));
  async function add(e) {
    e.preventDefault();
    if (blocked) return;
    setBusy(true);
    try { await db.add(path, draft); setDraft(blank); setMsg('Saved.'); await reload(); } catch (err) { setMsg('Could not save: ' + err.message); }
    setBusy(false);
  }
  async function patch(id, key, value) { await db.update(`${path}/${id}`, { [key]: value }); reload(); }
  async function remove(id) { if (window.confirm('Delete this row?')) { await db.remove(`${path}/${id}`); reload(); } }
  return <section className="card" aria-labelledby={`${path}-h`}>
    <h2 id={`${path}-h`}>{title}</h2>
    {error && <p className="bad" role="alert">{error}</p>}
    {loading ? <p>Loading…</p> : items.length === 0 ? <p className="hint">{emptyText}</p> :
      <div style={{ overflowX: 'auto' }}><table>
        <thead><tr>{fields.map((f) => <th key={f.key} scope="col">{f.label}</th>)}{canEdit && <th scope="col"><span className="sr">Actions</span></th>}</tr></thead>
        <tbody>{items.map((it) => <tr key={it.id}>
          {fields.map((f) => <td key={f.key}>{canEdit && f.inline
            ? (f.options
              ? <select aria-label={`${f.label} for row`} value={it[f.key] ?? ''} onChange={(e) => patch(it.id, f.key, e.target.value)}><option value="">—</option>{f.options.map((o) => <option key={o}>{o}</option>)}</select>
              : <input aria-label={`${f.label} for row`} type={f.type || 'text'} value={it[f.key] ?? ''} onChange={(e) => patch(it.id, f.key, f.type === 'number' ? Number(e.target.value) : e.target.value)} />)
            : String(it[f.key] ?? '')}</td>)}
          {canEdit && <td><button type="button" className="ghost small" onClick={() => remove(it.id)}>Delete</button></td>}
        </tr>)}</tbody>
      </table></div>}
    {canEdit && <form onSubmit={add} style={{ marginTop: 14 }}>
      <h3>Add</h3>
      <div className="grid g3">{fields.map((f) => <Field key={f.key} label={f.label} type={f.type} options={f.options} value={draft[f.key]} required={f.required} guard={guardKeys.includes(f.key)} onChange={(v) => setDraft({ ...draft, [f.key]: v })} />)}</div>
      <button disabled={busy || blocked}>Add</button> <span role="status" className="hint">{msg}</span>
    </form>}
  </section>;
}

export const money = (n) => (Number(n) || 0).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
export const money2 = (n) => (Number(n) || 0).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
export const pct = (n) => `${Math.round((Number(n) || 0) * 1000) / 10}%`;
