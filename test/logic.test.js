import { describe, it, expect } from 'vitest';
import { roleSummary, annualSavings, groupBy, jobDescription } from '../src/lib/restructure.js';
import { roi, baseline, activeRule, credit44Estimate } from '../src/lib/roi.js';
import { checkAd } from '../src/lib/jobad.js';
import { privacyWarnings } from '../src/lib/privacy.js';
import { RULE_TABLES } from '../src/data/ruleTables.js';

const roles = [{ name: 'Manager', wage: 32 }, { name: 'Ops', wage: 16 }, { name: 'Floor', wage: 18 }];
const tasks = [
  { name: 'Invoices', currentRole: 'Manager', hours: 10, status: 'Marginal', newRole: 'Ops' },
  { name: 'Schedule', currentRole: 'Manager', hours: 3, status: 'Essential' },
  { name: 'Count stock', currentRole: 'Floor', hours: 8, status: 'Marginal', newRole: 'Ops' },
  { name: 'Digitize', currentRole: '', hours: 2, status: 'Marginal', newRole: 'Ops', unmet: true },
];
describe('restructure', () => {
  it('moves hours and flags new roles', () => {
    const s = Object.fromEntries(roleSummary(tasks, roles).map((r) => [r.name, r]));
    expect(s.Manager).toMatchObject({ before: 13, after: 3, check: 'OK' });
    expect(s.Ops).toMatchObject({ before: 0, after: 20, check: 'New role' });
    expect(s.Floor.after).toBe(0);
  });
  it('flags a workload increase', () => {
    const s = roleSummary([...tasks, { name: 'Register', currentRole: 'Cashier', hours: 5 }, { name: 'Restock', currentRole: 'Manager', hours: 1, newRole: 'Cashier' }], roles);
    expect(s.find((r) => r.name === 'Cashier').check).toMatch(/Workload went up/);
  });
  it('computes wage savings, skipping unmet needs', () => {
    expect(annualSavings(tasks, roles)).toBe((32 - 16) * 10 * 52 + (18 - 16) * 8 * 52);
  });
  it('groups views', () => {
    expect(groupBy(tasks, 'unmet').map(([k]) => k)).toEqual(['Assigned work', 'Unmet needs']);
  });
  it('writes essential functions first', () => {
    const jd = jobDescription('Ops', tasks);
    expect(jd.indexOf('Essential functions')).toBeLessThan(jd.indexOf('Invoices'));
    expect(jd).toMatch(/about 20 per week/);
  });
});
describe('roi', () => {
  it('matches the course example (730%)', () => {
    const r = roi({ courseFee: 49.99, accommodationSpend: 300, staffHours: 6, staffRate: 32, ojtWage: 18, ojtHours: 500, ojtRate: 0.5 });
    expect(r.costs).toBeCloseTo(541.99, 2); expect(r.benefits).toBe(4500); expect(Math.round(r.roi * 100)).toBe(730);
  });
  it('baseline', () => {
    const b = baseline({ headcount: 6, separations: 5, wage: 15.5, daysToFill: 21, hoursPerDay: 6, costPerHire: 1300 });
    expect(b.total).toBeCloseTo(11382.5, 1);
  });
  it('picks the active 44 rule and caps the credit', () => {
    const r = activeRule(RULE_TABLES, 'tax_credit', 'US', '2026-12-19');
    expect(r.ruleId).toBe('irc44-2026');
    expect(credit44Estimate(r, 2250)).toBe(1000);
    expect(credit44Estimate(r, 50000)).toBe(5000);
    expect(activeRule(RULE_TABLES, 'wotc', 'US', '2026-12-19')).toBeNull();
  });
});
describe('job ad checker', () => {
  it('flags driving, lifting, person words, pay and accommodation', () => {
    const issues = checkAd({ text: 'Rock star needed! Must have a valid driver license and lift 50 lbs.' });
    expect(issues.length).toBeGreaterThanOrEqual(5);
  });
  it('passes a clean ad', () => {
    expect(checkAd({ text: 'Enter invoices and file records. $16-$18/hr, 20 hrs. For an accommodation, contact Sam at 555-0100.' })).toEqual([]);
  });
});
describe('privacy guard', () => {
  it('catches medical terms', () => { expect(privacyWarnings('Sam has a back injury and takes medication')).toEqual(['medication', 'injury']); });
  it('allows task text', () => { expect(privacyWarnings('Count inventory every Friday')).toEqual([]); });
});

import { AUDIT_POINTS } from '../src/data/audit.js';
import { auditSummary, fixList, bucketTotals } from '../src/lib/readiness.js';
import { parseSteps, stepWarnings, roleTasks, onboardingPacket } from '../src/lib/procedures.js';

describe('readiness audit', () => {
  const answers = {
    p01: { answer: 'No', bucket: 'Plan and budget', cost: 4000 },
    p03: { answer: 'No', bucket: 'Fix now (no cost)', cost: 0, note: 'Move the display rack' },
    p10: { answer: 'No', bucket: 'Fix now (no cost)', cost: 0 },
    p05: { answer: 'No', bucket: 'Fix soon (low cost)', cost: 300, fixed: true },
    p09: { answer: 'No' },
    p02: { answer: 'Yes' }, p04: { answer: 'Not sure' },
  };
  it('has the 20 course points in order', () => {
    expect(AUDIT_POINTS).toHaveLength(20);
    expect(AUDIT_POINTS[19]).toMatchObject({ n: 20, section: 'space' });
    expect(AUDIT_POINTS.filter((p) => p.section === 'digital').map((p) => p.n)).toEqual([8, 9, 10, 11, 12, 13]);
  });
  it('summarizes progress', () => {
    expect(auditSummary(answers)).toMatchObject({ answered: 7, yes: 1, no: 5, notSure: 1, complete: false });
    expect(auditSummary(Object.fromEntries(AUDIT_POINTS.map((p) => [p.id, { answer: 'Yes' }]))).complete).toBe(true);
  });
  it('sorts the fix list by bucket, then cost, then point', () => {
    expect(fixList(answers).map((f) => f.n)).toEqual([3, 10, 5, 1, 9]);
    expect(bucketTotals(fixList(answers)).map((t) => [t.bucket, t.items, t.cost])).toEqual([
      ['Fix now (no cost)', 2, 0], ['Fix soon (low cost)', 1, 300], ['Plan and budget', 1, 4000], ['Not sorted yet', 1, 0]]);
  });
});

describe('procedures', () => {
  it('parses numbered or bulleted steps', () => {
    expect(parseSteps('1. Count the drawer\n2) Log in\n\n- Print the report\n')).toEqual(['Count the drawer', 'Log in', 'Print the report']);
  });
  it('flags long, double and wordy steps', () => {
    expect(stepWarnings('Count the drawer')).toEqual([]);
    expect(stepWarnings('Count the drawer and then log in').join()).toMatch(/more than one action/);
    expect(stepWarnings('Utilize the scanner').join()).toMatch(/"use"/);
    expect(stepWarnings('word '.repeat(21)).join()).toMatch(/Long step/);
  });
  it('builds a packet for the restructured role, essential tasks first', () => {
    const tasks = [{ id: 'a', name: 'Restock', currentRole: 'Floor', newRole: 'Ops', status: 'Marginal', hours: 4 },
      { id: 'b', name: 'Invoices', currentRole: 'Manager', newRole: 'Ops', status: 'Essential', hours: 10 },
      { id: 'c', name: 'Schedule', currentRole: 'Manager', status: 'Essential' }];
    expect(roleTasks(tasks, 'Ops').map((t) => t.id)).toEqual(['b', 'a']);
    const text = onboardingPacket({ role: 'Ops', orgName: 'Shop', tasks, procedures: [{ taskId: 'b', steps: ['Open the inbox', 'Enter each invoice'] }], details: { supervisor: 'Dana' } });
    expect(text).toMatch(/Your supervisor: Dana/);
    expect(text).toMatch(/\[ \] 2\. Enter each invoice/);
    expect(text).toMatch(/How to: Restock\n\[Procedure not written yet\]/);
    expect(text).not.toMatch(/Schedule/);
  });
});
