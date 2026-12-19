// ROI and baseline math. Only documented benefits count.
export function roi(i) {
  const n = (k) => Number(i[k]) || 0;
  const staffCost = n('staffHours') * n('staffRate');
  const costs = n('courseFee') + n('accommodationSpend') + staffCost;
  const ojt = n('ojtWage') * n('ojtHours') * n('ojtRate');
  const benefits = ojt + n('credit44') + n('deduction190Value') + n('turnoverSavings');
  return { staffCost, costs, ojt, benefits, net: benefits - costs, roi: costs ? (benefits - costs) / costs : 0 };
}

export function baseline(b) {
  const n = (k) => Number(b[k]) || 0;
  const turnoverRate = n('headcount') ? n('separations') / n('headcount') : 0;
  const recruitingCost = n('separations') * n('costPerHire');
  const coveredHours = n('separations') * n('daysToFill') * n('hoursPerDay');
  const overtimePremium = coveredHours * n('wage') * 0.5;
  return { turnoverRate, recruitingCost, coveredHours, overtimePremium, total: recruitingCost + overtimePremium };
}

// Pick the rule in force on a date: active, effectiveFrom <= date < effectiveTo.
export function activeRule(rules, type, jurisdiction, date) {
  const d = String(date || new Date().toISOString().slice(0, 10));
  return rules
    .filter((r) => r.type === type && r.jurisdiction === jurisdiction && r.status === 'active' && r.effectiveFrom <= d && (!r.effectiveTo || d < r.effectiveTo))
    .sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom))[0] || null;
}

// IRC 44: 50% of eligible spending above the floor, up to the ceiling. Estimate only.
export function credit44Estimate(rule, spend) {
  if (!rule) return 0;
  const { rate, floor, ceiling, maxCredit } = rule.parameters;
  const eligible = Math.max(0, Math.min(Number(spend) || 0, ceiling) - floor);
  return Math.min(maxCredit, eligible * rate);
}
