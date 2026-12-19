// Guardrail for free-text fields: the platform must not hold medical or disability details.
const TERMS = ['diagnos', 'disab', 'autis', 'adhd', 'depress', 'anxiety', 'ptsd', 'bipolar', 'schizo', 'epilep', 'seizure', 'diabet', 'cancer', 'pregnan', 'wheelchair user', 'blind ', 'deaf ', 'medication', 'prescription', 'therapy', 'surgery', 'injury', 'injured', 'doctor', 'medical', 'mental health', 'hiv', 'chronic'];
export function privacyWarnings(text) {
  const t = ` ${String(text || '').toLowerCase()} `;
  return TERMS.filter((w) => t.includes(w));
}
export const PRIVACY_NOTE = 'Do not enter employee names, medical conditions, diagnoses or disability details here. Describe tasks and schedules only.';
