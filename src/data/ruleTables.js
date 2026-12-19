// Versioned rule tables. Seeded into Firestore ruleTables/{ruleId}; edited only by Griffin admins.
// A CPA verifies tax rules each January; OJT is a reference range only.
export const RULE_TABLES = [
  { ruleId: 'irc44-2026', type: 'tax_credit', jurisdiction: 'US', name: 'IRC 44 Disabled Access Credit (Form 8826)',
    parameters: { rate: 0.5, floor: 250, ceiling: 10250, maxCredit: 5000, eligibility: 'Prior-year gross receipts of $1 million or less, or 30 or fewer full-time employees' },
    effectiveFrom: '2026-01-01', effectiveTo: null, sourceUrl: 'https://www.irs.gov/pub/irs-pdf/f8826.pdf', verifiedBy: '', verifiedOn: '', status: 'active' },
  { ruleId: 'irc190-2026', type: 'tax_deduction', jurisdiction: 'US', name: 'IRC 190 barrier-removal deduction',
    parameters: { maxDeduction: 15000 }, effectiveFrom: '2026-01-01', effectiveTo: null, sourceUrl: 'https://www.irs.gov/publications/p535', verifiedBy: '', verifiedOn: '', status: 'active' },
  { ruleId: 'wioa-ojt-ref-2026', type: 'ojt_reference', jurisdiction: 'US', name: 'WIOA On-the-Job Training reference',
    parameters: { typicalRate: 0.5, maxRate: 0.75, note: 'Local workforce boards set the actual rate, hours and cap. Enter only what your board confirms.' },
    effectiveFrom: '2026-01-01', effectiveTo: null, sourceUrl: 'https://www.dol.gov/agencies/eta/wioa', verifiedBy: '', verifiedOn: '', status: 'active' },
];
