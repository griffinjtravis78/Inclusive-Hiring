import React from 'react';
import { useApp } from '../App.jsx';
import { useCollection, Stat } from '../components/ui.jsx';
import { STATES } from '../data/templates.js';
import { auditSummary } from '../lib/readiness.js';

export default function Dashboard() {
  const { org } = useApp();
  const b = `orgs/${org.id}`;
  const metrics = useCollection(`${b}/metrics`), tasks = useCollection(`${b}/tasks`), jds = useCollection(`${b}/jobDescriptions`), ads = useCollection(`${b}/jobAds`),
    outreach = useCollection(`${b}/outreach`), apps = useCollection(`${b}/applicants`), checks = useCollection(`${b}/checkins`), comms = useCollection(`${b}/comms`),
    readiness = useCollection(`${b}/readiness`), procs = useCollection(`${b}/procedures`);
  const auditDone = auditSummary(readiness.items.find((r) => r.id === 'audit')?.answers).complete;
  const has = (id) => metrics.items.some((m) => m.id === id);
  const steps = [
    ['Record your baseline', has('baseline'), '#baseline'], ['Complete the readiness audit', auditDone, '#audit'], ['Inventory at least 10 tasks', tasks.items.length >= 10, '#studio'],
    ['Tag every task', tasks.items.length > 0 && tasks.items.every((t) => t.status && t.hours), '#studio'], ['Restructure at least one task', tasks.items.some((t) => t.newRole), '#studio'],
    ['Save a dated job description', jds.items.length > 0, '#studio'], ['Check a job ad', ads.items.length > 0, '#jobad'],
    ['Contact a partner', outreach.items.length > 0, '#outreach'], ['Plan your communications', comms.items.length > 0, '#change'],
    ['Estimate your ROI', has('roi'), '#roi'], ['Write a task procedure', procs.items.some((p) => p.steps?.length), '#procedures'], ['Hold a 30-day check-in', checks.items.some((c) => c.kind === '30-day'), '#checkins'],
  ];
  const done = steps.filter((s) => s[1]).length;
  return <>
    <h1>{org.name}</h1>
    <p className="lead">{STATES[org.state]} · {org.employees} employees · {org.industry} · {org.scope}</p>
    <div className="grid g3">
      <Stat label="Steps complete" value={`${done} of ${steps.length}`} /><Stat label="Tasks inventoried" value={tasks.items.length} />
      <Stat label="Applicants tracked" value={apps.items.length} /><Stat label="Hired" value={apps.items.filter((a) => a.status === 'Hired').length} />
    </div>
    <section className="card"><h2>Your next steps</h2>
      <ul style={{ listStyle: 'none', padding: 0 }}>{steps.map(([label, ok, href]) => <li key={label} style={{ margin: '6px 0' }}>
        <span className={ok ? 'ok' : 'hint'} aria-hidden="true">{ok ? '\u2713' : '\u25CB'}</span> <a href={href}>{label}</a> <span className="sr">{ok ? 'done' : 'not done'}</span></li>)}</ul>
    </section>
  </>;
}
