import React, { useEffect, useState } from 'react';
import { useApp } from '../App.jsx';
import { db } from '../lib/backend.js';
import { Field, Stat, hasPrivacyIssue, money } from '../components/ui.jsx';
import { AUDIT_SECTIONS, AUDIT_POINTS, ANSWERS, BUCKETS } from '../data/audit.js';
import { auditSummary, fixList, bucketTotals } from '../lib/readiness.js';

export default function Readiness() {
  const { org, canEdit } = useApp();
  const path = `orgs/${org.id}/readiness/audit`;
  const [answers, setAnswers] = useState({});
  const [auditedOn, setAuditedOn] = useState(new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState('');
  useEffect(() => { db.get(path).then((d) => { if (d) { setAnswers(d.answers || {}); if (d.auditedOn) setAuditedOn(d.auditedOn); } }); }, [path]);
  const set = (id, patch) => { setAnswers((a) => ({ ...a, [id]: { ...(a[id] || {}), ...patch } })); setStatus('Unsaved changes.'); };
  const blocked = hasPrivacyIssue(...Object.values(answers).map((a) => a.note));
  async function save(next = answers) {
    if (blocked) return;
    await db.set(path, { answers: next, auditedOn }, false);
    setStatus('Saved.');
  }
  async function toggleFixed(id, fixed) { const next = { ...answers, [id]: { ...answers[id], fixed } }; setAnswers(next); await save(next); }
  const s = auditSummary(answers);
  const fixes = fixList(answers);
  const open = fixes.filter((f) => !f.fixed);
  const SaveBar = () => canEdit && <p className="row noprint"><button onClick={() => save()} disabled={blocked}>Save audit</button><span role="status" className="hint">{status}</span></p>;

  return <>
    <h1>Readiness audit</h1>
    <p className="lead">Walk through your workplace and your hiring process as an applicant would. Mark each point Yes, No or Not sure. Sort every No into a bucket: fix now at no cost, fix soon at low cost, or plan and budget. Not sure means ask someone, or test it yourself.</p>
    <div className="grid g3 noprint">
      <Stat label="Points answered" value={`${s.answered} of ${s.total}`} /><Stat label="Barriers found" value={`${s.no} (${open.length} open)`} /><Stat label="Not sure yet" value={s.notSure} />
    </div>
    <section className="card noprint"><Field label="Date of this audit" type="date" value={auditedOn} onChange={(v) => { setAuditedOn(v); setStatus('Unsaved changes.'); }} />
      <p className="hint">Photo notes are not available yet. Describe what you saw in the note, and keep any photos in your own files.</p></section>
    {AUDIT_SECTIONS.map((sec) => <section className="card noprint" key={sec.id} aria-labelledby={`h-${sec.id}`}>
      <h2 id={`h-${sec.id}`}>{sec.title}</h2>
      {AUDIT_POINTS.filter((p) => p.section === sec.id).map((p) => { const a = answers[p.id] || {}; return <fieldset key={p.id} className="point">
        <legend><strong>{p.n}.</strong> {p.text}</legend>
        <div className="row" role="radiogroup" aria-label={`Answer for point ${p.n}`}>
          {ANSWERS.map((x) => <label key={x} className="choice"><input type="radio" name={p.id} value={x} checked={a.answer === x} disabled={!canEdit} onChange={() => set(p.id, { answer: x })} /> {x}</label>)}
        </div>
        {a.answer === 'No' && <div className="grid g3">
          <Field label="Bucket" value={a.bucket || ''} onChange={(v) => set(p.id, { bucket: v })} options={BUCKETS} disabled={!canEdit} />
          <Field label="Estimated cost ($)" type="number" min="0" value={a.cost ?? ''} onChange={(v) => set(p.id, { cost: v })} disabled={!canEdit} />
          <Field label="Note: what you found and the fix" multiline value={a.note || ''} onChange={(v) => set(p.id, { note: v })} guard disabled={!canEdit} />
        </div>}
        {a.answer === 'Not sure' && <p className="hint">Ask someone who would know, or test it yourself, then come back and answer.</p>}
      </fieldset>; })}
      <SaveBar />
    </section>)}
    <section className="card printme" aria-labelledby="fix-h">
      <h2 id="fix-h">Fix list</h2>
      {fixes.length === 0 ? <p className="hint">Every No you mark appears here, sorted by bucket and then by cost.</p> : <>
        <p className="hint">Sorted by bucket, then by estimated cost. Fix every no-cost item this week. Audit date: {auditedOn}.</p>
        <table><thead><tr><th scope="col">#</th><th scope="col">Barrier</th><th scope="col">Bucket</th><th scope="col">Estimated cost</th><th scope="col">Note</th><th scope="col">Fixed</th></tr></thead>
          <tbody>{fixes.map((f) => <tr key={f.id}><td>{f.n}</td><td>{f.text}</td><td>{f.bucket || <span className="warn">Not sorted yet</span>}</td><td>{money(f.cost)}</td><td>{f.note}</td>
            <td><input type="checkbox" aria-label={`Point ${f.n} fixed`} style={{ width: 'auto', minHeight: 0 }} checked={f.fixed} disabled={!canEdit} onChange={(e) => toggleFixed(f.id, e.target.checked)} /></td></tr>)}</tbody></table>
        <h3>By bucket</h3>
        <table><thead><tr><th scope="col">Bucket</th><th scope="col">Items</th><th scope="col">Estimated cost</th></tr></thead>
          <tbody>{bucketTotals(fixes).map((t) => <tr key={t.bucket}><th scope="row">{t.bucket}</th><td>{t.items}</td><td>{money(t.cost)}</td></tr>)}</tbody></table>
        <p className="hint">If you rent, check the alterations section of your lease and get the landlord's approval in writing before any permanent change. Barrier-removal spending may qualify for the tax provisions in Module 3; your CPA decides.</p>
        <p className="noprint"><button type="button" className="ghost" onClick={() => window.print()}>Print fix list</button></p>
      </>}
    </section>
  </>;
}
