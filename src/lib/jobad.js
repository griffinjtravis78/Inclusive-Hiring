// Job ad checker: flags requirements and language from Module 5. Advisory, not legal review.
const PERSON_WORDS = ['rock star', 'rockstar', 'ninja', 'guru', 'high-energy', 'high energy', 'young', 'energetic', 'digital native', 'able-bodied', 'healthy', 'no disabilities', 'perfect health', 'must be fit', 'recent graduate', 'native english'];
export function checkAd({ text = '', drives = false, liftingEssential = false, hasPayRange, accommodationContact }) {
  const t = text.toLowerCase();
  const issues = [];
  if (!drives && /driver'?s?\s+licen[cs]e|valid license|own (reliable )?transportation/.test(t)) issues.push({ level: 'fix', msg: 'Driving or transportation requirement, but the job does not involve driving. Remove it.' });
  if (!liftingEssential && /lift(ing)?\s+(up to\s+)?\d+\s*(lb|lbs|pounds)/.test(t)) issues.push({ level: 'fix', msg: 'Lifting requirement, but lifting is not an essential function. Remove it or tie it to the real task and weight.' });
  if (/\b(stand|standing) (for )?(long periods|all day|\d+ hours)/.test(t)) issues.push({ level: 'check', msg: 'Standing requirement. Keep it only if standing is essential, not just how the job has been done.' });
  PERSON_WORDS.forEach((w) => { if (t.includes(w)) issues.push({ level: 'fix', msg: `"${w}" describes a type of person. Describe the work instead.` }); });
  if (!hasPayRange && !/\$\s?\d/.test(t)) issues.push({ level: 'fix', msg: 'No pay range. Add one.' });
  if (!accommodationContact && !/accommodation/.test(t)) issues.push({ level: 'fix', msg: 'No accommodation statement with a named contact.' });
  if (t.split(/\s+/).filter(Boolean).length > 450) issues.push({ level: 'check', msg: 'Long ad. Lead with what the person will do and cut the rest.' });
  return issues;
}
