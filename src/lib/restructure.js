// Pure restructuring math, shared by the Studio and the tests.
// A task belongs to its current role until it is given a new role.

export function roleSummary(tasks, roles) {
  const names = new Set(roles.map((r) => r.name));
  tasks.forEach((t) => { if (t.currentRole) names.add(t.currentRole); if (t.newRole) names.add(t.newRole); });
  return [...names].map((name) => {
    const role = roles.find((r) => r.name === name) || { name, wage: null };
    const before = sum(tasks.filter((t) => t.currentRole === name), 'hours');
    const after = sum(tasks.filter((t) => (t.newRole || t.currentRole) === name), 'hours');
    const change = round1(after - before);
    let check = 'OK';
    if (before === 0 && after > 0) check = 'New role';
    else if (change > 0) check = 'Workload went up: rebalance or plan for it';
    return { name, wage: role.wage, before: round1(before), after: round1(after), change, check };
  }).sort((a, b) => a.name.localeCompare(b.name));
}

export function annualSavings(tasks, roles) {
  const wage = Object.fromEntries(roles.map((r) => [r.name, Number(r.wage) || 0]));
  return Math.round(tasks.reduce((acc, t) => {
    if (!t.newRole || !t.currentRole) return acc;
    const from = Number(t.currentWage ?? wage[t.currentRole]) || 0;
    const to = wage[t.newRole] || 0;
    if (!from || !to) return acc;
    return acc + (from - to) * (Number(t.hours) || 0) * 52;
  }, 0));
}

export function groupBy(tasks, view) {
  const key = { role: (t) => t.currentRole || 'Unmet need (no current role)', demand: (t) => t.demand || 'Not tagged', unmet: (t) => (t.unmet || !t.currentRole ? 'Unmet needs' : 'Assigned work') }[view];
  const out = {};
  tasks.forEach((t) => { const k = key(t); (out[k] ||= []).push(t); });
  return Object.entries(out).sort(([a], [b]) => a.localeCompare(b));
}

export function jobDescription(roleName, tasks, features = {}) {
  const mine = tasks.filter((t) => (t.newRole || t.currentRole) === roleName);
  const essential = mine.filter((t) => t.status === 'Essential');
  const marginal = mine.filter((t) => t.status !== 'Essential');
  const hours = round1(sum(mine, 'hours'));
  const pct = (t) => (hours ? Math.round((Number(t.hours) || 0) / hours * 100) : 0);
  const lines = [
    `${roleName}`, '',
    `Hours: about ${hours} per week${features.schedule ? ` (${features.schedule})` : ''}`,
    features.pay ? `Pay: ${features.pay}` : null,
    '', 'Essential functions',
    ...(essential.length ? essential.map((t) => `- ${t.name} (about ${pct(t)}% of time)`) : ['- None tagged yet']),
    '', 'Marginal functions',
    ...(marginal.length ? marginal.map((t) => `- ${t.name}`) : ['- None']),
    '', 'Job features',
    `- Setting: ${features.setting || '[describe]'}`,
    `- Pace and routine: ${features.pace || '[describe]'}`,
    '', 'Accommodation statement',
    `We provide reasonable accommodations to applicants and employees. To request one, contact ${features.contact || '[name and phone or email]'}.`,
    '', `Written ${new Date().toISOString().slice(0, 10)}. ADA-informed educational template; not legal advice.`,
  ];
  return lines.filter((l) => l !== null).join('\n');
}

const sum = (arr, k) => arr.reduce((a, x) => a + (Number(x[k]) || 0), 0);
const round1 = (n) => Math.round(n * 10) / 10;
