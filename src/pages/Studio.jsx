import React, { useState } from 'react';
import { useApp } from '../App.jsx';
import { db, audit } from '../lib/backend.js';
import { Field, useCollection, hasPrivacyIssue, money } from '../components/ui.jsx';
import { STARTERS, DEMANDS, METHODS } from '../data/templates.js';
import { roleSummary, annualSavings, groupBy, jobDescription } from '../lib/restructure.js';

const STEPS = [['determine', '1. Determine'], ['arrange', '2. Arrange'], ['organize', '3. Organize'], ['restructure', '4. Restructure'], ['roles', 'Roles and job descriptions']];

export default function Studio() {
  const { org, canEdit } = useApp();
  const base = `orgs/${org.id}`;
  const tasks = useCollection(`${base}/tasks`);
  const roles = useCollection(`${base}/roles`);
  const [step, setStep] = useState('determine');
  const reload = () => { tasks.reload(); roles.reload(); };
  const roleNames = [...new Set([...roles.items.map((r) => r.name), ...tasks.items.map((t) => t.currentRole).filter(Boolean)])].sort();

  return <>
    <h1>Task Restructuring Studio</h1>
    <p className="lead">Break your work into tasks, tag each one, and build roles around the work that needs doing. Describe the work itself, never the kind of person who does it. Every role you build is open to every qualified applicant.</p>
    <div role="tablist" aria-label="Studio steps" className="row" style={{ marginBottom: 16 }}>
      {STEPS.map(([k, label]) => <button key={k} role="tab" aria-selected={step === k} className={step === k ? '' : 'ghost'} onClick={() => setStep(k)}>{label}</button>)}
    </div>
    {tasks.error && <p className="bad" role="alert">{tasks.error}</p>}
    <div role="tabpanel">
      {step === 'determine' && <Determine base={base} tasks={tasks.items} roleNames={roleNames} canEdit={canEdit} reload={reload} industry={org.industry} />}
      {step === 'arrange' && <Arrange base={base} tasks={tasks.items} roleNames={roleNames} canEdit={canEdit} reload={reload} />}
      {step === 'organize' && <Organize tasks={tasks.items} />}
      {step === 'restructure' && <Restructure base={base} tasks={tasks.items} roles={roles.items} roleNames={roleNames} canEdit={canEdit} reload={reload} />}
      {step === 'roles' && <Roles base={base} tasks={tasks.items} roles={roles.items} canEdit={canEdit} reload={reload} />}
    </div>
  </>;
}

function Determine({ base, tasks, roleNames, canEdit, reload, industry }) {
  const { org, user } = useApp();
  const [tpl, setTpl] = useState(STARTERS[industry] ? industry : '');
  const [picked, setPicked] = useState({});
  const [t, setT] = useState({ name: '', currentRole: '', unmet: false });
  const have = new Set(tasks.map((x) => x.name.toLowerCase()));
  async function addPicked() {
    const names = Object.keys(picked).filter((k) => picked[k] && !have.has(k.toLowerCase()));
    for (const name of names) await db.add(`${base}/tasks`, { name, currentRole: '', hours: 0, status: '', timing: '', demand: '', unmet: false });
    await audit(org.id, user, 'tasks_added_from_template', `${names.length} tasks from ${tpl}`);
    setPicked({}); reload();
  }
  async function addOne(e) {
    e.preventDefault();
    if (!t.name || hasPrivacyIssue(t.name)) return;
    await db.add(`${base}/tasks`, { ...t, unmet: t.unmet || !t.currentRole, hours: 0, status: '', timing: '', demand: '' });
    setT({ name: '', currentRole: '', unmet: false }); reload();
  }
  return <div className="grid g2">
    <section className="card" aria-labelledby="tpl-h">
      <h2 id="tpl-h">Start from an industry list</h2>
      <Field label="Industry list" value={tpl} onChange={setTpl} options={Object.keys(STARTERS)} />
      {tpl && <fieldset style={{ border: 0, padding: 0 }}><legend className="hint">Tick the tasks your business does.</legend>
        {STARTERS[tpl].map((n) => <label key={n} style={{ fontWeight: 400 }}><input type="checkbox" style={{ width: 'auto', minHeight: 0, marginRight: 8 }} checked={!!picked[n]} disabled={have.has(n.toLowerCase())} onChange={(e) => setPicked({ ...picked, [n]: e.target.checked })} />{n}{have.has(n.toLowerCase()) ? ' (added)' : ''}</label>)}
      </fieldset>}
      {canEdit && tpl && <button onClick={addPicked} disabled={!Object.values(picked).some(Boolean)}>Add ticked tasks</button>}
    </section>
    <section className="card" aria-labelledby="own-h">
      <h2 id="own-h">Add your own task or unmet need</h2>
      <form onSubmit={addOne}>
        <Field label="Task" value={t.name} onChange={(v) => setT({ ...t, name: v })} guard required />
        <Field label="Current role (leave blank for an unmet need)" value={t.currentRole} onChange={(v) => setT({ ...t, currentRole: v })} list="role-names" guard />
        <datalist id="role-names">{roleNames.map((r) => <option key={r} value={r} />)}</datalist>
        {canEdit && <button disabled={!t.name || hasPrivacyIssue(t.name, t.currentRole)}>Add task</button>}
      </form>
      <p className="hint">{tasks.length} tasks so far. Most businesses end up with 40 to 60. Ask your staff what they do that is not in their job description.</p>
    </section>
  </div>;
}

function Arrange({ base, tasks, roleNames, canEdit, reload }) {
  const patch = async (id, k, v) => { await db.update(`${base}/tasks/${id}`, { [k]: v }); reload(); };
  const remove = async (id) => { if (confirm('Delete this task?')) { await db.remove(`${base}/tasks/${id}`); reload(); } };
  const untagged = tasks.filter((t) => !t.status || !t.hours).length;
  return <section className="card" aria-labelledby="arr-h">
    <h2 id="arr-h">Tag each task</h2>
    <p className="hint">A task is likely essential if the job exists to do it, few others could do it, or it takes special skill. {untagged} task(s) still need tagging.</p>
    <div style={{ overflowX: 'auto' }}><table>
      <thead><tr><th scope="col">Task</th><th scope="col">Current role</th><th scope="col">Pay ($/hr)</th><th scope="col">Essential or marginal</th><th scope="col">Hours/week</th><th scope="col">Timing</th><th scope="col">Main demand</th><th scope="col"><span className="sr">Delete</span></th></tr></thead>
      <tbody>{[...tasks].sort((a, b) => a.name.localeCompare(b.name)).map((t) => <tr key={t.id}>
        <th scope="row">{t.name}</th>
        <td><input aria-label={`Current role for ${t.name}`} list="roles-dl" defaultValue={t.currentRole} disabled={!canEdit} onBlur={(e) => e.target.value !== (t.currentRole || '') && patch(t.id, 'currentRole', e.target.value)} /></td>
        <td><input aria-label={`Current pay for ${t.name}`} type="number" min="0" step="0.25" defaultValue={t.currentWage ?? ''} disabled={!canEdit} onBlur={(e) => patch(t.id, 'currentWage', e.target.value === '' ? null : Number(e.target.value))} /></td>
        <td><select aria-label={`Essential or marginal: ${t.name}`} value={t.status || ''} disabled={!canEdit} onChange={(e) => patch(t.id, 'status', e.target.value)}><option value="">—</option><option>Essential</option><option>Marginal</option></select></td>
        <td><input aria-label={`Hours per week for ${t.name}`} type="number" min="0" step="0.5" defaultValue={t.hours || ''} disabled={!canEdit} onBlur={(e) => patch(t.id, 'hours', Number(e.target.value) || 0)} /></td>
        <td><select aria-label={`Timing for ${t.name}`} value={t.timing || ''} disabled={!canEdit} onChange={(e) => patch(t.id, 'timing', e.target.value)}><option value="">—</option><option>Fixed time</option><option>Anytime</option></select></td>
        <td><select aria-label={`Main demand for ${t.name}`} value={t.demand || ''} disabled={!canEdit} onChange={(e) => patch(t.id, 'demand', e.target.value)}><option value="">—</option>{DEMANDS.map((d) => <option key={d}>{d}</option>)}</select></td>
        <td>{canEdit && <button className="ghost small" onClick={() => remove(t.id)}>Delete</button>}</td>
      </tr>)}</tbody>
    </table></div>
    <datalist id="roles-dl">{roleNames.map((r) => <option key={r} value={r} />)}</datalist>
  </section>;
}

function Organize({ tasks }) {
  const [view, setView] = useState('role');
  const groups = groupBy(tasks, view);
  return <section className="card" aria-labelledby="org-h">
    <h2 id="org-h">See the patterns</h2>
    <Field label="Group tasks by" value={view} onChange={(v) => setView(v || 'role')} options={[{ value: 'role', label: 'Current role (where is highly paid time going to routine work?)' }, { value: 'demand', label: 'Job features: main demand' }, { value: 'unmet', label: 'Unmet needs' }]} />
    <div className="cols">{groups.map(([name, list]) => <div className="col" key={name}>
      <h3>{name} <span className="tag">{list.reduce((a, t) => a + (Number(t.hours) || 0), 0)} h/wk</span></h3>
      {list.map((t) => <div className="taskcard" key={t.id}><div>{t.name}</div><div className="meta">{[t.status, t.hours ? `${t.hours} h/wk` : '', t.timing, t.demand].filter(Boolean).join(' · ')}</div></div>)}
    </div>)}</div>
  </section>;
}

function Restructure({ base, tasks, roles, roleNames, canEdit, reload }) {
  const { org, user } = useApp();
  const [newRole, setNewRole] = useState('');
  const targets = [...new Set([...roleNames, ...roles.map((r) => r.name)])].sort();
  async function move(t, role, method) {
    await db.update(`${base}/tasks/${t.id}`, { newRole: role, method: role ? method || t.method || 'Carve' : '' });
    await audit(org.id, user, 'task_reassigned', `${t.name}: ${t.currentRole || 'unmet need'} -> ${role || '(back to current role)'} ${role ? `(${method || t.method || 'Carve'})` : ''}`);
    reload();
  }
  async function addRole(e) {
    e.preventDefault();
    if (!newRole || hasPrivacyIssue(newRole)) return;
    await db.add(`${base}/roles`, { name: newRole, wage: null });
    setNewRole(''); reload();
  }
  const summary = roleSummary(tasks, roles);
  return <>
    <section className="card" aria-labelledby="re-h">
      <h2 id="re-h">Move tasks between roles</h2>
      <p className="hint">For each task, choose where it goes and how: Swap (trade marginal tasks), Carve (build a new role), Share (split a role), Modify (change when or how). Moves are keyboard-friendly menus and every move is recorded in the audit log.</p>
      {canEdit && <form onSubmit={addRole} className="row"><div style={{ flex: 1 }}><Field label="Create a new role" value={newRole} onChange={setNewRole} guard /></div><button disabled={!newRole}>Add role</button></form>}
      <div style={{ overflowX: 'auto' }}><table>
        <thead><tr><th scope="col">Task</th><th scope="col">Now</th><th scope="col">Hours</th><th scope="col">Essential?</th><th scope="col">Moves to</th><th scope="col">Method</th></tr></thead>
        <tbody>{[...tasks].sort((a, b) => (a.currentRole || '').localeCompare(b.currentRole || '')).map((t) => <tr key={t.id}>
          <th scope="row">{t.name}</th><td>{t.currentRole || <span className="tag">Unmet need</span>}</td><td>{t.hours || 0}</td><td>{t.status || '—'}</td>
          <td><select aria-label={`New role for ${t.name}`} value={t.newRole || ''} disabled={!canEdit} onChange={(e) => move(t, e.target.value, t.method)}><option value="">Stays with current role</option>{targets.filter((r) => r !== t.currentRole).map((r) => <option key={r}>{r}</option>)}</select></td>
          <td><select aria-label={`Method for ${t.name}`} value={t.method || ''} disabled={!canEdit || !t.newRole} onChange={(e) => move(t, t.newRole, e.target.value)}><option value="">—</option>{METHODS.map((m) => <option key={m}>{m}</option>)}</select></td>
        </tr>)}</tbody>
      </table></div>
    </section>
    <BalanceTable summary={summary} savings={annualSavings(tasks, roles)} />
  </>;
}

function BalanceTable({ summary, savings }) {
  return <section className="card" aria-labelledby="bal-h">
    <h2 id="bal-h">Workload balance</h2>
    <table><thead><tr><th scope="col">Role</th><th scope="col">Hours now</th><th scope="col">Hours after</th><th scope="col">Change</th><th scope="col">Check</th></tr></thead>
      <tbody>{summary.map((r) => <tr key={r.name}><th scope="row">{r.name}</th><td>{r.before}</td><td>{r.after}</td><td>{r.change > 0 ? '+' : ''}{r.change}</td><td className={r.check === 'OK' ? 'ok' : 'warn'}>{r.check}</td></tr>)}</tbody></table>
    <p>Estimated annual wage difference: <strong>{money(savings)}</strong>. <span className="hint">Real only if the freed hours go to work you would otherwise pay for. Set pay for each role on the Roles step.</span></p>
  </section>;
}

function Roles({ base, tasks, roles, canEdit, reload }) {
  const [sel, setSel] = useState('');
  const [features, setFeatures] = useState({ schedule: '', pay: '', setting: '', pace: '', contact: '' });
  const summary = roleSummary(tasks, roles);
  const roleDoc = (name) => roles.find((r) => r.name === name);
  async function setWage(name, wage) {
    const r = roleDoc(name);
    if (r) await db.update(`${base}/roles/${r.id}`, { wage: Number(wage) || null });
    else await db.add(`${base}/roles`, { name, wage: Number(wage) || null });
    reload();
  }
  const jd = sel ? jobDescription(sel, tasks, features) : '';
  async function saveJd() {
    await db.add(`${base}/jobDescriptions`, { role: sel, text: jd, essentialAudit: tasks.filter((t) => (t.newRole || t.currentRole) === sel).map((t) => ({ task: t.name, status: t.status || '', hours: t.hours || 0 })) });
    alert('Saved with today\'s date. Find saved descriptions below.');
    reload();
  }
  const saved = useCollection(`${base}/jobDescriptions`);
  return <>
    <section className="card" aria-labelledby="pay-h">
      <h2 id="pay-h">Role pay</h2>
      <table><thead><tr><th scope="col">Role</th><th scope="col">Pay ($/hr)</th><th scope="col">Hours after</th></tr></thead>
        <tbody>{summary.map((r) => <tr key={r.name}><th scope="row">{r.name}</th><td><input aria-label={`Pay for ${r.name}`} type="number" min="0" step="0.25" defaultValue={r.wage ?? tasks.find((t) => t.currentRole === r.name && t.currentWage)?.currentWage ?? ''} disabled={!canEdit} onBlur={(e) => setWage(r.name, e.target.value)} /></td><td>{r.after}</td></tr>)}</tbody></table>
    </section>
    <section className="card" aria-labelledby="jd-h">
      <h2 id="jd-h">ADA-informed job description</h2>
      <p className="hint">Essential functions come first, written from the tasks in the role. Date and save it before you post the job.</p>
      <div className="grid g3">
        <Field label="Role" value={sel} onChange={setSel} options={summary.map((r) => r.name)} />
        <Field label="Schedule" value={features.schedule} onChange={(v) => setFeatures({ ...features, schedule: v })} />
        <Field label="Pay range" value={features.pay} onChange={(v) => setFeatures({ ...features, pay: v })} />
        <Field label="Setting" value={features.setting} onChange={(v) => setFeatures({ ...features, setting: v })} />
        <Field label="Pace and routine" value={features.pace} onChange={(v) => setFeatures({ ...features, pace: v })} />
        <Field label="Accommodation contact" value={features.contact} onChange={(v) => setFeatures({ ...features, contact: v })} />
      </div>
      {jd && <><pre className="out" aria-label="Job description preview">{jd}</pre>
        <div className="row"><button type="button" onClick={() => navigator.clipboard?.writeText(jd)}>Copy text</button>{canEdit && <button type="button" className="ghost" onClick={saveJd}>Save dated copy</button>}</div></>}
      {saved.items.length > 0 && <><h3>Saved descriptions</h3><ul>{saved.items.map((d) => <li key={d.id}>{d.role} · {String(d.createdAt?.toDate?.() ?? d.createdAt ?? '').slice(0, 10)}</li>)}</ul></>}
    </section>
  </>;
}
