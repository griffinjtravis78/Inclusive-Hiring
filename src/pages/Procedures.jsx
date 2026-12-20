import React, { useEffect, useState } from 'react';
import { useApp } from '../App.jsx';
import { db } from '../lib/backend.js';
import { Field, useCollection, hasPrivacyIssue } from '../components/ui.jsx';
import { parseSteps, stepWarnings, roleTasks, onboardingPacket } from '../lib/procedures.js';

export default function Procedures() {
  const { org } = useApp();
  const base = `orgs/${org.id}`;
  const tasks = useCollection(`${base}/tasks`);
  const procs = useCollection(`${base}/procedures`);
  const roles = [...new Set(tasks.items.map((t) => t.newRole || t.currentRole).filter(Boolean))].sort();
  const [role, setRole] = useState('');
  const [details, setDetails] = useState({ start: '', schedule: '', supervisor: '', askFor: '', contact: '' });
  useEffect(() => { if (!role && roles.length) setRole(roles[0]); }, [roles.join('|')]); // eslint-disable-line
  const mine = role ? roleTasks(tasks.items, role) : [];
  const packet = role ? onboardingPacket({ role, orgName: org.name, tasks: tasks.items, procedures: procs.items, details }) : '';
  const written = mine.filter((t) => procs.items.some((p) => p.taskId === t.id && p.steps?.length)).length;
  function printPacket() { document.body.dataset.print = 'packet'; window.print(); delete document.body.dataset.print; }

  return <>
    <h1>Procedures and onboarding</h1>
    <p className="lead">Turn each task into numbered steps, one action per step, in the words your team actually uses. Put the procedure where the work happens, and test it by asking someone new to follow it without help.</p>
    {!tasks.loading && tasks.items.length === 0 ? <section className="card"><p>Build your task list in <a href="#studio">Task Studio</a> first. Procedures are written from the tasks in each role.</p></section> : <>
      <section className="card noprint">
        <Field label="Role" value={role} onChange={setRole} options={roles} />
        {role && <p className="hint">{written} of {mine.length} tasks in this role have a procedure. Essential tasks are listed first.</p>}
      </section>
      {mine.map((t) => <ProcedureEditor key={t.id} base={base} task={t} role={role} saved={procs.items.find((p) => p.taskId === t.id)} reload={procs.reload} />)}
      {role && <section className="card printme packet" aria-labelledby="pk-h">
        <h2 id="pk-h">Onboarding packet</h2>
        <div className="grid g3 noprint">
          <Field label="Start date" type="date" value={details.start} onChange={(v) => setDetails({ ...details, start: v })} />
          <Field label="Schedule" value={details.schedule} onChange={(v) => setDetails({ ...details, schedule: v })} />
          <Field label="Supervisor" value={details.supervisor} onChange={(v) => setDetails({ ...details, supervisor: v })} />
          <Field label="Who to ask about a task" value={details.askFor} onChange={(v) => setDetails({ ...details, askFor: v })} />
          <Field label="Accommodation contact" value={details.contact} onChange={(v) => setDetails({ ...details, contact: v })} />
        </div>
        <pre className="out" aria-label="Onboarding packet preview">{packet}</pre>
        <div className="row noprint"><button type="button" onClick={() => navigator.clipboard?.writeText(packet)}>Copy text</button><button type="button" className="ghost" onClick={printPacket}>Print packet</button></div>
        <p className="hint noprint">The packet is not saved; it is built from your saved procedures each time. Copy or print it for the new hire's first day.</p>
      </section>}
    </>}
  </>;
}

function ProcedureEditor({ base, task, role, saved, reload }) {
  const { canEdit } = useApp();
  const [text, setText] = useState((saved?.steps || []).join('\n'));
  const [tested, setTested] = useState(saved?.tested || '');
  const [msg, setMsg] = useState('');
  useEffect(() => { setText((saved?.steps || []).join('\n')); setTested(saved?.tested || ''); }, [saved?.id]); // eslint-disable-line
  const steps = parseSteps(text);
  const bad = hasPrivacyIssue(text);
  async function save() {
    if (bad) return;
    await db.set(`${base}/procedures/${task.id}`, { taskId: task.id, taskName: task.name, role, steps, tested }, false);
    setMsg('Saved.'); reload();
  }
  return <section className="card noprint" aria-labelledby={`t-${task.id}`}>
    <h3 id={`t-${task.id}`}>{task.name} {task.status === 'Essential' && <span className="tag">Essential</span>}</h3>
    <div className="grid g2">
      <div>
        <Field label="Steps, one per line" multiline rows={7} value={text} onChange={(v) => { setText(v); setMsg(''); }} guard disabled={!canEdit} />
        <Field label="Tested by someone new on" type="date" value={tested} onChange={(v) => { setTested(v); setMsg(''); }} hint="Ask a new person to follow it without help. Fix any step they stumble on." disabled={!canEdit} />
        {canEdit && <p className="row"><button onClick={save} disabled={bad || steps.length === 0}>Save procedure</button><span role="status" className="hint">{msg}</span></p>}
      </div>
      <div aria-live="polite"><h4>Checklist preview</h4>
        {steps.length === 0 ? <p className="hint">Write one action per line. The checklist builds itself here.</p> :
          <ol>{steps.map((s, i) => { const w = stepWarnings(s); return <li key={i}>{s}{w.map((x) => <div key={x} className="hint warn">{x}</div>)}</li>; })}</ol>}
      </div>
    </div>
  </section>;
}
