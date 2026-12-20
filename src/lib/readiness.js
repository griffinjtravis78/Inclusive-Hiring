// Readiness audit math: progress and the fix list, sorted by cost bucket, then estimated cost.
import { AUDIT_POINTS, BUCKETS } from '../data/audit.js';

export function auditSummary(answers = {}) {
  const count = (a) => AUDIT_POINTS.filter((p) => answers[p.id]?.answer === a).length;
  const answered = AUDIT_POINTS.filter((p) => answers[p.id]?.answer).length;
  return { total: AUDIT_POINTS.length, answered, yes: count('Yes'), no: count('No'), notSure: count('Not sure'), complete: answered === AUDIT_POINTS.length };
}

export function fixList(answers = {}) {
  const rank = (b) => { const i = BUCKETS.indexOf(b); return i === -1 ? BUCKETS.length : i; };
  return AUDIT_POINTS.filter((p) => answers[p.id]?.answer === 'No')
    .map((p) => { const a = answers[p.id]; return { ...p, bucket: a.bucket || '', cost: Number(a.cost) || 0, note: a.note || '', fixed: !!a.fixed }; })
    .sort((x, y) => rank(x.bucket) - rank(y.bucket) || x.cost - y.cost || x.n - y.n);
}

export function bucketTotals(list) {
  return [...BUCKETS, ''].map((b) => ({ bucket: b || 'Not sorted yet', items: list.filter((f) => f.bucket === b).length, cost: list.filter((f) => f.bucket === b).reduce((a, f) => a + f.cost, 0) }))
    .filter((t) => t.items > 0);
}
