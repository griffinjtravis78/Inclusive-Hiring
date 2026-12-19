import React, { useState } from 'react';
import { useApp } from '../App.jsx';
import { db } from '../lib/backend.js';
import { Field, CrudTable, useCollection, hasPrivacyIssue } from '../components/ui.jsx';
import { PARTNERS, STATES } from '../data/templates.js';
import { checkAd } from '../lib/jobad.js';

export function Outreach() {
  const { org, user } = useApp();
  const [kind, setKind] = useState('vr');
  const [f, setF] = useState({ title: '', hours: '', pay: '', start: '', duties: '', availability: '', phone: '', yourName: '' });
  const set = (k) => (v) => setF({ ...f, [k]: v });
  const partners = [...(PARTNERS[org.state] || []), ...PARTNERS.ALL];
  const duties = f.duties.split('\n').filter(Boolean).map((d) => `- ${d}`).join('\n');
  const email = kind === 'vr'
    ? `Subject: Hiring: ${f.title || '[job title]'}, ${f.hours || '[hours]'} hours/week, ${org.name}\n\nHello Business Services team,\n\nI own ${org.name}, a ${(org.industry || 'small business').toLowerCase()} with ${org.employees || '[number]'} employees in ${STATES[org.state] || '[state]'}. We are hiring a ${f.title || '[job title]'} for ${f.hours || '[hours]'} hours a week at ${f.pay || '$[pay]'} per hour, starting ${f.start || '[date]'}.\n\nThe main duties are:\n${duties || '- [essential function]'}\n\nThe job description is attached. We welcome applicants referred by your office, and we are open to discussing job coaching and on-the-job training support.\n\nCould we set up a short call? I am available ${f.availability || '[days and times]'}. You can reach me at ${f.phone || '[phone]'} or by replying to this email.\n\nThank you,\n${f.yourName || '[your name]'}\n${org.name}\n${user.email}`
    : `Subject: On-the-Job Training contract question: ${f.title || '[job title]'}\n\nHello,\n\n${org.name} is hiring a ${f.title || '[job title]'} at ${f.pay || '$[pay]'} per hour. I would like to learn whether this role could be supported by an On-the-Job Training contract. Could you tell me:\n- Whether a candidate I am considering may qualify\n- The reimbursement percentage and number of training hours you cover\n- The records you need from me and how often\n- When and how reimbursement is paid\n\nThank you,\n${f.yourName || '[your name]'} · ${f.phone || '[phone]'} · ${user.email}`;
  const bad = hasPrivacyIssue(f.duties, f.title);
  return <>
    <h1>Partner outreach</h1>
    <p className="lead">Build your email to Vocational Rehabilitation or your workforce board. Partners add applicants; they never replace posting on mainstream channels.</p>
    <section className="card"><h2>Partners for {STATES[org.state] || 'your state'}</h2>
      <ul>{partners.map((p) => <li key={p.name}><a href={p.url} target="_blank" rel="noopener">{p.name}</a>{p.contact ? ` · ${p.contact}` : ''}</li>)}</ul>
      <p className="hint">If your VR office is slow to respond, contact a backup partner the same week.</p>
    </section>
    <div className="grid g2">
      <section className="card"><h2>Email details</h2>
        <Field label="Email to" value={kind} onChange={(v) => setKind(v || 'vr')} options={[{ value: 'vr', label: 'VR business services' }, { value: 'ojt', label: 'Workforce board: On-the-Job Training' }]} />
        <Field label="Job title" value={f.title} onChange={set('title')} guard />
        <div className="grid g2"><Field label="Hours per week" value={f.hours} onChange={set('hours')} /><Field label="Pay per hour" value={f.pay} onChange={set('pay')} /></div>
        <Field label="Start date" value={f.start} onChange={set('start')} />
        <Field label="Essential functions, one per line" multiline value={f.duties} onChange={set('duties')} guard />
        <Field label="When you are available for a call" value={f.availability} onChange={set('availability')} />
        <div className="grid g2"><Field label="Your name" value={f.yourName} onChange={set('yourName')} /><Field label="Your phone" value={f.phone} onChange={set('phone')} /></div>
      </section>
      <section className="card"><h2>Your email</h2>
        <pre className="out" aria-label="Email preview">{email}</pre>
        <button type="button" disabled={bad} onClick={() => navigator.clipboard?.writeText(email)}>Copy email</button>
        <p className="hint">Copy it into your own email. Check that it describes the work, includes pay and hours, and that the role is also posted publicly.</p>
      </section>
    </div>
    <CrudTable path={`orgs/${org.id}/outreach`} title="Contacts log" emptyText="Log each partner you contact." guardKeys={['notes']}
      fields={[{ key: 'partner', label: 'Partner', required: true }, { key: 'person', label: 'Contact person' }, { key: 'date', label: 'Date', type: 'date' }, { key: 'status', label: 'Status', options: ['Sent', 'Replied', 'Meeting set', 'Referring candidates', 'No reply'], inline: true }, { key: 'notes', label: 'Notes' }]} />
  </>;
}

export function JobAd() {
  const { org, canEdit } = useApp();
  const [a, setA] = useState({ title: '', text: '', drives: false, liftingEssential: false });
  const issues = checkAd(a);
  const saved = useCollection(`orgs/${org.id}/jobAds`);
  const bad = hasPrivacyIssue(a.text);
  async function save() { await db.add(`orgs/${org.id}/jobAds`, { title: a.title, text: a.text, issues: issues.length }); saved.reload(); }
  return <>
    <h1>Job ad checker</h1>
    <p className="lead">Paste your ad. The checker flags requirements that are not tied to essential functions and words that describe a type of person instead of the work. It is advice, not legal review.</p>
    <div className="grid g2">
      <section className="card"><h2>Your ad</h2>
        <Field label="Job title" value={a.title} onChange={(v) => setA({ ...a, title: v })} />
        <Field label="Ad text" multiline rows={12} value={a.text} onChange={(v) => setA({ ...a, text: v })} guard />
        <label style={{ fontWeight: 400 }}><input type="checkbox" style={{ width: 'auto', minHeight: 0, marginRight: 8 }} checked={a.drives} onChange={(e) => setA({ ...a, drives: e.target.checked })} />Driving is an essential function of this job</label>
        <label style={{ fontWeight: 400 }}><input type="checkbox" style={{ width: 'auto', minHeight: 0, marginRight: 8 }} checked={a.liftingEssential} onChange={(e) => setA({ ...a, liftingEssential: e.target.checked })} />Lifting is an essential function of this job</label>
      </section>
      <section className="card" aria-live="polite"><h2>Results</h2>
        {!a.text ? <p className="hint">Paste an ad to check it.</p> : issues.length === 0 ? <p className="ok">No issues found. Run the three-question review: Is every requirement essential? Is the role posted on mainstream channels? Does anything describe a type of person rather than the work?</p>
          : <ul>{issues.map((x, k) => <li key={k} className={x.level === 'fix' ? 'bad' : 'warn'}><strong>{x.level === 'fix' ? 'Fix:' : 'Check:'}</strong> {x.msg}</li>)}</ul>}
        {canEdit && a.text && <button onClick={save} disabled={bad}>Save this version</button>}
      </section>
    </div>
    {saved.items.length > 0 && <section className="card"><h2>Saved versions</h2><ul>{saved.items.map((s) => <li key={s.id}>{s.title || 'Untitled'}: {s.issues} issue(s)</li>)}</ul></section>}
  </>;
}

const SOURCES = ['Job board', 'Website', 'Walk-in', 'Referral', 'VR business services', 'Job center', 'Center for Independent Living', 'Other partner'];
export function Applicants() {
  const { org } = useApp();
  const list = useCollection(`orgs/${org.id}/applicants`);
  const counts = SOURCES.map((s) => [s, list.items.filter((a) => a.source === s).length, list.items.filter((a) => a.source === s && a.status === 'Hired').length]);
  return <>
    <h1>Applicants by source</h1>
    <p className="lead">Track where applicants come from so you can see which channels work. Use an applicant ID, not health or disability details.</p>
    <CrudTable path={`orgs/${org.id}/applicants`} title="Applicants" guardKeys={['notes']}
      fields={[{ key: 'applicantId', label: 'Applicant ID', required: true }, { key: 'role', label: 'Role' }, { key: 'source', label: 'Source', options: SOURCES, inline: true }, { key: 'applied', label: 'Date applied', type: 'date' }, { key: 'score', label: 'Interview score (of 30)', type: 'number', inline: true }, { key: 'status', label: 'Status', options: ['Applied', 'Interviewed', 'Offered', 'Hired', 'Not selected'], inline: true }, { key: 'notes', label: 'Notes' }]} />
    <section className="card"><h2>By source</h2><table><thead><tr><th scope="col">Source</th><th scope="col">Applicants</th><th scope="col">Hired</th></tr></thead>
      <tbody>{counts.map(([s, n, h]) => <tr key={s}><th scope="row">{s}</th><td>{n}</td><td>{h}</td></tr>)}</tbody></table></section>
  </>;
}
