import React, { useEffect, useState } from 'react';
import { useApp } from '../App.jsx';
import { db } from '../lib/backend.js';
import { Field, useCollection } from '../components/ui.jsx';
import { RULE_TABLES } from '../data/ruleTables.js';

export function Team() {
  const { org, member } = useApp();
  const members = useCollection(`orgs/${org.id}/members`);
  const [inv, setInv] = useState({ email: '', role: 'manager' });
  const [msg, setMsg] = useState('');
  const owner = member?.role === 'owner';
  async function invite(e) {
    e.preventDefault();
    try { await db.set(`invites/${inv.email.trim().toLowerCase()}`, { orgId: org.id, role: inv.role, orgName: org.name }, false); setMsg(`Invited ${inv.email}. They also need to be on the pilot list.`); setInv({ email: '', role: 'manager' }); }
    catch (err) { setMsg('Could not invite: ' + err.message); }
  }
  async function setRole(id, role) { await db.update(`orgs/${org.id}/members/${id}`, { role }); members.reload(); }
  return <>
    <h1>Team</h1>
    <p className="lead">Owners manage the team. Managers can edit tools. Viewers can read only.</p>
    <section className="card"><h2>Members</h2><table><thead><tr><th scope="col">Email</th><th scope="col">Role</th></tr></thead>
      <tbody>{members.items.map((m) => <tr key={m.id}><td>{m.email}</td><td>{owner && m.role !== 'owner'
        ? <select aria-label={`Role for ${m.email}`} value={m.role} onChange={(e) => setRole(m.id, e.target.value)}><option>manager</option><option>viewer</option></select> : m.role}</td></tr>)}</tbody></table></section>
    {owner && <form className="card" onSubmit={invite}><h2>Invite a supervisor</h2>
      <div className="grid g2"><Field label="Email" type="email" value={inv.email} onChange={(v) => setInv({ ...inv, email: v })} required /><Field label="Role" value={inv.role} onChange={(v) => setInv({ ...inv, role: v })} options={['manager', 'viewer']} required /></div>
      <button>Send invite</button> <span role="status" className="hint">{msg}</span>
      <p className="hint">They sign up at this site with the same email and join your business automatically.</p></form>}
  </>;
}

export function Admin() {
  const pilot = useCollection('pilot');
  const rules = useCollection('ruleTables');
  const orgs = useCollection('orgs');
  const cohorts = useCollection('cohorts');
  const [email, setEmail] = useState('');
  const [cohort, setCohort] = useState({ name: '', sponsor: '' });
  const [stats, setStats] = useState({});
  useEffect(() => {
    (async () => {
      const out = {};
      for (const o of orgs.items) {
        const [tasks, ads, checks, apps] = await Promise.all(['tasks', 'jobAds', 'checkins', 'applicants'].map((c) => db.list(`orgs/${o.id}/${c}`).catch(() => [])));
        out[o.id] = { tasks: tasks.length, restructured: tasks.filter((t) => t.newRole).length, ads: ads.length, checks: checks.length, hired: apps.filter((a) => a.status === 'Hired').length };
      }
      setStats(out);
    })();
  }, [orgs.items]);
  async function addPilot(e) { e.preventDefault(); await db.set(`pilot/${email.trim().toLowerCase()}`, { addedOn: new Date().toISOString().slice(0, 10) }, false); setEmail(''); pilot.reload(); }
  async function seedRules() { for (const r of RULE_TABLES) await db.set(`ruleTables/${r.ruleId}`, r, false); rules.reload(); }
  async function verify(r) { const by = prompt('Verified by (CPA name)'); if (by) { await db.update(`ruleTables/${r.id}`, { verifiedBy: by, verifiedOn: new Date().toISOString().slice(0, 10) }); rules.reload(); } }
  async function addCohort(e) { e.preventDefault(); await db.add('cohorts', { ...cohort, orgIds: [] }); setCohort({ name: '', sponsor: '' }); cohorts.reload(); }
  async function toggle(c, orgId) { const ids = new Set(c.orgIds || []); ids.has(orgId) ? ids.delete(orgId) : ids.add(orgId); await db.update(`cohorts/${c.id}`, { orgIds: [...ids] }); cohorts.reload(); }
  return <>
    <h1>Platform admin</h1>
    <section className="card"><h2>Pilot list</h2>
      <form onSubmit={addPilot} className="row"><div style={{ flex: 1 }}><Field label="Add an email to the pilot" type="email" value={email} onChange={setEmail} required /></div><button>Add</button></form>
      <ul>{pilot.items.map((p) => <li key={p.id}>{p.id} <button className="ghost small" onClick={async () => { await db.remove(`pilot/${p.id}`); pilot.reload(); }}>Remove</button></li>)}</ul>
    </section>
    <section className="card"><h2>Rule tables</h2>
      {rules.items.length === 0 && <button onClick={seedRules}>Load the starting rule tables</button>}
      <table><thead><tr><th scope="col">Rule</th><th scope="col">In force</th><th scope="col">Status</th><th scope="col">Verified</th><th scope="col"><span className="sr">Actions</span></th></tr></thead>
        <tbody>{rules.items.map((r) => <tr key={r.id}><td><a href={r.sourceUrl} target="_blank" rel="noopener">{r.name}</a></td><td>{r.effectiveFrom} to {r.effectiveTo || 'open'}</td><td>{r.status}</td><td>{r.verifiedBy ? `${r.verifiedBy}, ${r.verifiedOn}` : <span className="warn">Not yet verified by a CPA</span>}</td><td><button className="ghost small" onClick={() => verify(r)}>Record CPA check</button></td></tr>)}</tbody></table>
      <p className="hint">The Work Opportunity Tax Credit has no rule and no calculator.</p>
    </section>
    <section className="card"><h2>Cohorts</h2>
      <form onSubmit={addCohort} className="grid g3"><Field label="Cohort name" value={cohort.name} onChange={(v) => setCohort({ ...cohort, name: v })} required /><Field label="Sponsor (chamber, workforce board, VR)" value={cohort.sponsor} onChange={(v) => setCohort({ ...cohort, sponsor: v })} /><div><button>Create cohort</button></div></form>
      {cohorts.items.map((c) => <div key={c.id} style={{ marginTop: 16 }}><h3>{c.name} <span className="hint">{c.sponsor}</span></h3>
        <table><thead><tr><th scope="col">In cohort</th><th scope="col">Business</th><th scope="col">State</th><th scope="col">Tasks</th><th scope="col">Restructured</th><th scope="col">Job ads checked</th><th scope="col">Check-ins</th><th scope="col">Hires</th></tr></thead>
          <tbody>{orgs.items.map((o) => { const s = stats[o.id] || {}; return <tr key={o.id}><td><input type="checkbox" aria-label={`${o.name} in ${c.name}`} style={{ width: 'auto', minHeight: 0 }} checked={(c.orgIds || []).includes(o.id)} onChange={() => toggle(c, o.id)} /></td><td>{o.name}</td><td>{o.state}</td><td>{s.tasks ?? '…'}</td><td>{s.restructured ?? '…'}</td><td>{s.ads ?? '…'}</td><td>{s.checks ?? '…'}</td><td>{s.hired ?? '…'}</td></tr>; })}</tbody></table></div>)}
      <p className="hint">Cohort reports show counts only; sponsors never see task text, applicants or check-in answers.</p>
    </section>
  </>;
}
