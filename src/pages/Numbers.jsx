import React, { useEffect, useState } from 'react';
import { useApp } from '../App.jsx';
import { db } from '../lib/backend.js';
import { Field, useCollection, money, money2, pct } from '../components/ui.jsx';
import { roi, baseline, activeRule, credit44Estimate } from '../lib/roi.js';
import { RULE_TABLES } from '../data/ruleTables.js';
import { DEMO } from '../lib/backend.js';

function useDocForm(path, defaults) {
  const [v, setV] = useState(defaults);
  const [saved, setSaved] = useState('');
  useEffect(() => { db.get(path).then((d) => d && setV({ ...defaults, ...d })); }, [path]); // eslint-disable-line
  const save = async () => { const { id, updatedAt, ...rest } = v; await db.set(path, rest); setSaved('Saved.'); };
  return [v, (k) => (x) => { setV({ ...v, [k]: x }); setSaved(''); }, save, saved];
}

export function Baseline() {
  const { org, canEdit } = useApp();
  const [b, set, save, saved] = useDocForm(`orgs/${org.id}/metrics/baseline`, { area: '', recordedOn: new Date().toISOString().slice(0, 10), headcount: '', separations: '', wage: '', daysToFill: '', hoursPerDay: '', costPerHire: 1300 });
  const r = baseline(b);
  return <>
    <h1>Baseline</h1>
    <p className="lead">Record your starting point for the area you chose, so you can prove what changed at 90 days.</p>
    <div className="grid g2">
      <section className="card"><h2>Your numbers</h2>
        <Field label="Area measured" value={b.area} onChange={set('area')} hint="One department, one role, or the whole business." />
        <Field label="Date recorded" type="date" value={b.recordedOn} onChange={set('recordedOn')} />
        <Field label="People normally employed in this area" type="number" min="0" value={b.headcount} onChange={set('headcount')} />
        <Field label="People who left in the last 12 months" type="number" min="0" value={b.separations} onChange={set('separations')} />
        <Field label="Average hourly wage ($)" type="number" min="0" step="0.25" value={b.wage} onChange={set('wage')} />
        <Field label="Average days an opening stayed unfilled" type="number" min="0" value={b.daysToFill} onChange={set('daysToFill')} />
        <Field label="Hours per day the open shift needs covering" type="number" min="0" value={b.hoursPerDay} onChange={set('hoursPerDay')} />
        <Field label="Recruiting cost per hire ($)" type="number" min="0" value={b.costPerHire} onChange={set('costPerHire')} hint="Default: SHRM 2026 median nonexecutive cost per hire ($1,300)." />
        {canEdit && <button onClick={save}>Save baseline</button>} <span role="status" className="hint">{saved}</span>
      </section>
      <section className="card" aria-live="polite"><h2>Results</h2>
        <p>Annual turnover rate: <strong>{pct(r.turnoverRate)}</strong></p>
        <p>Recruiting cost for a year of turnover: <strong>{money(r.recruitingCost)}</strong></p>
        <p>Open-shift hours covered by others: <strong>{Math.round(r.coveredHours)}</strong></p>
        <p>Overtime premium if covered at time-and-a-half: <strong>{money(r.overtimePremium)}</strong></p>
        <p>Estimated yearly cost of turnover: <strong>{money(r.total)}</strong></p>
        <p className="hint">Conservative: leaves out lost sales, training time and your own hours.</p>
      </section>
    </div>
  </>;
}

export function Roi() {
  const { org, canEdit } = useApp();
  const [i, set, save, saved] = useDocForm(`orgs/${org.id}/metrics/roi`, { courseFee: 49.99, accommodationSpend: '', staffHours: '', staffRate: '', ojtWage: '', ojtHours: '', ojtRate: '', ojtConfirmed: false, credit44: '', deduction190Value: '', turnoverSavings: '', asOf: new Date().toISOString().slice(0, 10) });
  const rules = useCollection('ruleTables');
  const table = DEMO || rules.items.length === 0 ? RULE_TABLES : rules.items;
  const r44 = activeRule(table, 'tax_credit', 'US', i.asOf);
  const ojtRef = activeRule(table, 'ojt_reference', 'US', i.asOf);
  const r = roi(i);
  return <>
    <h1>ROI and incentives</h1>
    <p className="lead">Enter your costs, then only benefits you can document. Estimates only, not a guarantee. Your CPA decides tax questions; your local workforce board sets OJT terms.</p>
    <div className="grid g2">
      <section className="card"><h2>Costs</h2>
        <Field label="Course fee ($)" type="number" value={i.courseFee} onChange={set('courseFee')} />
        <Field label="Accommodation spending ($)" type="number" min="0" value={i.accommodationSpend} onChange={set('accommodationSpend')} />
        <Field label="Hours you and supervisors spend on training and planning" type="number" min="0" value={i.staffHours} onChange={set('staffHours')} />
        <Field label="Average hourly pay of those people ($)" type="number" min="0" value={i.staffRate} onChange={set('staffRate')} />
        <h2>Documented benefits</h2>
        <Field label="New hire's hourly wage under an OJT contract ($)" type="number" min="0" value={i.ojtWage} onChange={set('ojtWage')} />
        <Field label="Training hours your board will reimburse" type="number" min="0" value={i.ojtHours} onChange={set('ojtHours')} />
        <Field label="Reimbursement rate your board confirmed (for example 0.5 for 50%)" type="number" min="0" max="1" step="0.05" value={i.ojtRate} onChange={set('ojtRate')} hint={ojtRef ? ojtRef.parameters.note : ''} />
        <Field label="IRC 44 credit your CPA confirmed ($)" type="number" min="0" value={i.credit44} onChange={set('credit44')} hint={r44 ? `Reference: ${r44.name}. Rough estimate for ${money2(i.accommodationSpend || 0)} of eligible spending: ${money2(credit44Estimate(r44, i.accommodationSpend))}. Source: ${r44.sourceUrl}` : 'No active rule on this date.'} />
        <Field label="Tax value of IRC 190 deduction your CPA confirmed ($)" type="number" min="0" value={i.deduction190Value} onChange={set('deduction190Value')} />
        <Field label="Turnover savings measured against your baseline ($)" type="number" min="0" value={i.turnoverSavings} onChange={set('turnoverSavings')} />
        <Field label="Rules as of" type="date" value={i.asOf} onChange={set('asOf')} />
        {canEdit && <button onClick={save}>Save</button>} <span role="status" className="hint">{saved}</span>
      </section>
      <section className="card" aria-live="polite"><h2>First-year result</h2>
        <p>Total costs: <strong>{money2(r.costs)}</strong></p>
        <p>OJT reimbursement: <strong>{money2(r.ojt)}</strong></p>
        <p>Total documented benefits: <strong>{money2(r.benefits)}</strong></p>
        <p>Net benefit: <strong>{money2(r.net)}</strong></p>
        <p className="stat">{Math.round(r.roi * 100)}% ROI</p>
        <p className="hint">The Work Opportunity Tax Credit is not included; it expired on December 31, 2025 and has not been reauthorized.</p>
      </section>
    </div>
  </>;
}
