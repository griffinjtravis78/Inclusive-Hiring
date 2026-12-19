import React, { useState } from 'react';
import { useApp } from '../App.jsx';
import { db } from '../lib/backend.js';
import { Field, CrudTable, useCollection, hasPrivacyIssue } from '../components/ui.jsx';

const KINDS = ['30-day', '90-day', '6-month growth review', '12-month growth review'];
export function CheckIns() {
  const { org, canEdit } = useApp();
  const list = useCollection(`orgs/${org.id}/checkins`);
  const blank = { kind: '30-day', role: '', date: new Date().toISOString().slice(0, 10), working: '', blocking: '', balanced: '', change: '', stillEmployed: '', mastered: '', next: '', promotion: '' };
  const [f, setF] = useState(blank);
  const set = (k) => (v) => setF({ ...f, [k]: v });
  const bad = hasPrivacyIssue(f.working, f.blocking, f.change, f.mastered, f.next, f.promotion);
  const growth = f.kind.includes('growth');
  async function save(e) { e.preventDefault(); if (bad) return; await db.add(`orgs/${org.id}/checkins`, f); setF(blank); list.reload(); }
  return <>
    <h1>Check-ins and growth reviews</h1>
    <p className="lead">Ask the new hire, their supervisor and one coworker what is working. Talk about tasks and schedules, never about anyone's disability. Fix workload problems within 5 business days.</p>
    {canEdit && <form className="card" onSubmit={save}>
      <h2>Record a check-in</h2>
      <div className="grid g3"><Field label="Check-in" value={f.kind} onChange={set('kind')} options={KINDS} required /><Field label="Role" value={f.role} onChange={set('role')} guard /><Field label="Date" type="date" value={f.date} onChange={set('date')} /></div>
      {!growth ? <div className="grid g2">
        <Field label="What is working well?" multiline value={f.working} onChange={set('working')} guard />
        <Field label="What is getting in the way?" multiline value={f.blocking} onChange={set('blocking')} guard />
        <Field label="Is the workload balanced?" value={f.balanced} onChange={set('balanced')} options={['Yes', 'No']} />
        <Field label="One change to make" multiline value={f.change} onChange={set('change')} guard />
        {f.kind === '90-day' && <Field label="New hire still employed?" value={f.stillEmployed} onChange={set('stillEmployed')} options={['Yes', 'No']} />}
      </div> : <div className="grid g2">
        <Field label="What has the person mastered?" multiline value={f.mastered} onChange={set('mastered')} guard />
        <Field label="What could they learn next?" multiline value={f.next} onChange={set('next')} guard />
        <Field label="What would a raise or promotion require, and by when?" multiline value={f.promotion} onChange={set('promotion')} guard />
      </div>}
      <button disabled={bad}>Save check-in</button>
    </form>}
    <section className="card"><h2>History</h2>{list.items.length === 0 ? <p className="hint">No check-ins yet.</p> :
      <table><thead><tr><th scope="col">Date</th><th scope="col">Check-in</th><th scope="col">Role</th><th scope="col">Workload balanced</th><th scope="col">Next change or step</th></tr></thead>
        <tbody>{[...list.items].sort((a, b) => String(b.date).localeCompare(String(a.date))).map((c) => <tr key={c.id}><td>{c.date}</td><td>{c.kind}</td><td>{c.role}</td><td>{c.balanced || '—'}</td><td>{c.change || c.next || ''}</td></tr>)}</tbody></table>}</section>
  </>;
}

const COMMS = [
  ['Why we are making this change', 'All staff', 'Owner', 'Team meeting'], ['How your tasks change', 'Affected staff', 'Supervisor', 'One-on-one'],
  ['Proposed roles; your input', 'Affected staff', 'Change lead', 'Meeting and written summary'], ['The new role is posted', 'All staff', 'Owner', 'Team meeting or message'],
  ['Welcome the new team member', 'All staff', 'Supervisor', 'Team huddle'], ["What's working, what to fix (30 days)", 'All staff', 'Owner', 'Pulse survey and huddle'],
  ["What's working, what to fix (90 days)", 'All staff', 'Owner', 'Pulse survey and huddle'],
];
export function ChangePlan() {
  const { org, canEdit } = useApp();
  const comms = useCollection(`orgs/${org.id}/comms`);
  const [k, setK] = useState(0);
  async function seed() { for (const [message, audience, sender, channel] of COMMS) await db.add(`orgs/${org.id}/comms`, { message, audience, sender, channel, date: '', done: 'No' }); comms.reload(); setK(k + 1); }
  return <>
    <h1>Change plan</h1>
    <p className="lead">You sponsor the change. Plan who is affected, when you will talk with them, and how you will reinforce it. One rule for every message: talk about tasks and schedules, never about anyone's disability.</p>
    <CrudTable path={`orgs/${org.id}/stakeholders`} title="Who is affected" guardKeys={['impact', 'concern', 'response']}
      fields={[{ key: 'group', label: 'Group or role', required: true }, { key: 'impact', label: 'How their work changes' }, { key: 'concern', label: 'Likely concern' }, { key: 'response', label: 'Our response' }, { key: 'owner', label: 'Who talks with them' }]} />
    {canEdit && !comms.loading && comms.items.length === 0 && <p><button className="ghost" onClick={seed}>Start from the standard communication calendar</button></p>}
    <CrudTable key={k} path={`orgs/${org.id}/comms`} title="Communication calendar"
      fields={[{ key: 'message', label: 'Message', required: true }, { key: 'audience', label: 'Audience' }, { key: 'sender', label: 'Sender' }, { key: 'channel', label: 'Channel' }, { key: 'date', label: 'Planned date', type: 'date', inline: true }, { key: 'done', label: 'Done?', options: ['Yes', 'No'], inline: true }]} />
    <CrudTable path={`orgs/${org.id}/concerns`} title="Concerns log (tasks and workload only)" guardKeys={['concern', 'fix']}
      fields={[{ key: 'raised', label: 'Date raised', type: 'date', required: true }, { key: 'concern', label: 'Concern', required: true }, { key: 'fix', label: 'Fix', inline: true }, { key: 'resolved', label: 'Date resolved', type: 'date', inline: true }]} />
  </>;
}
