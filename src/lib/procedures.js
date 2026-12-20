// Plain-language procedures (Lesson 6.2): numbered steps, one action per step, in the team's own words.
export function parseSteps(text = '') {
  return String(text).split('\n').map((s) => s.replace(/^\s*(\d+[.)]|[-*\u2022])\s*/, '').trim()).filter(Boolean);
}

const LONG_WORDS = { utilize: 'use', commence: 'start', terminate: 'end', facilitate: 'help', approximately: 'about', subsequently: 'then', prior: 'before', ensure: 'make sure', verify: 'check', initiate: 'start', remainder: 'rest', sufficient: 'enough', additional: 'more', assistance: 'help' };

export function stepWarnings(step) {
  const out = [];
  const words = step.split(/\s+/).filter(Boolean);
  if (words.length > 20) out.push('Long step. Keep it to one short action.');
  if (/;|\band then\b|\bthen\b.*\band\b/i.test(step)) out.push('Looks like more than one action. Split it into two steps.');
  Object.entries(LONG_WORDS).forEach(([w, plain]) => { if (new RegExp(`\\b${w}\\b`, 'i').test(step)) out.push(`Say "${plain}" instead of "${w}".`); });
  return out;
}

// Tasks for a role after restructuring, essential first.
export function roleTasks(tasks, role) {
  return tasks.filter((t) => (t.newRole || t.currentRole) === role)
    .sort((a, b) => (a.status === 'Essential' ? 0 : 1) - (b.status === 'Essential' ? 0 : 1) || a.name.localeCompare(b.name));
}

export function onboardingPacket({ role, orgName, tasks, procedures, details = {} }) {
  const mine = roleTasks(tasks, role);
  const lines = [`${role}: onboarding packet`, orgName || '', ''];
  if (details.start) lines.push(`Start date: ${details.start}`);
  if (details.schedule) lines.push(`Schedule: ${details.schedule}`);
  if (details.supervisor) lines.push(`Your supervisor: ${details.supervisor}`);
  if (details.askFor) lines.push(`Questions about a task: ask ${details.askFor}`);
  if (details.contact) lines.push(`To request an accommodation: ${details.contact}`);
  lines.push('', 'Your tasks');
  mine.forEach((t) => lines.push(`- ${t.name}${t.status === 'Essential' ? ' (essential)' : ''}${t.hours ? `, about ${t.hours} h/week` : ''}`));
  mine.forEach((t) => {
    const p = procedures.find((x) => x.taskId === t.id);
    const steps = p?.steps || [];
    lines.push('', `How to: ${t.name}`);
    if (!steps.length) lines.push('[Procedure not written yet]');
    steps.forEach((s, i) => lines.push(`[ ] ${i + 1}. ${s}`));
  });
  lines.push('', `Prepared ${new Date().toISOString().slice(0, 10)}. Tell your supervisor if any step is unclear; we will fix the procedure, not blame the reader.`);
  return lines.join('\n');
}
