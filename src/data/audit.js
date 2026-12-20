// The 20-Point Accessible Hiring Audit from Module 2 of the course (Lessons 2.2 to 2.5).
export const AUDIT_SECTIONS = [
  { id: 'physical', title: 'Physical access', points: [
    'A step-free route from parking or the sidewalk to the entrance.',
    'Doors that open with little force or have an automatic opener.',
    'Clear paths at least 36 inches wide through work areas.',
    'A restroom an applicant or employee using a wheelchair can use.',
    'Workstations that can be raised, lowered or rearranged.',
    'Signs and labels in large, high-contrast print.',
    'A quiet space that can be used for interviews or breaks.',
  ] },
  { id: 'digital', title: 'Digital access', points: [
    'Your careers page or job posting works with a keyboard alone.',
    'Your application form has labelled fields and works with a screen reader.',
    'Applicants can apply another way, such as email or phone.',
    'Your scheduling, timekeeping and payroll apps work with screen readers and zoom.',
    'Your point-of-sale system can be used by staff with limited reach or vision, or has an alternative.',
    'Any automated screening tool has been checked for accessibility and for screening out qualified people.',
  ] },
  { id: 'hiring', title: 'Hiring process access', points: [
    'Every job posting tells applicants how to request an accommodation.',
    'One named person handles accommodation requests during hiring.',
    'Interview questions can be shared in advance on request.',
    'Interviews can be held in person, by phone or by video.',
  ] },
  { id: 'space', title: 'Leased space and safety', points: [
    'You know what your lease allows before changing the building.',
    'Your emergency plan includes people with mobility, hearing or vision disabilities: visual alarms, a buddy system, clear exits.',
    'You know whether any barrier-removal spending may qualify for the tax provisions in Module 3.',
  ] },
];

// Points numbered 1 to 20 in course order.
export const AUDIT_POINTS = AUDIT_SECTIONS.flatMap((s) => s.points.map((text) => ({ section: s.id, sectionTitle: s.title, text })))
  .map((p, i) => ({ ...p, n: i + 1, id: `p${String(i + 1).padStart(2, '0')}` }));

export const ANSWERS = ['Yes', 'No', 'Not sure'];
export const BUCKETS = ['Fix now (no cost)', 'Fix soon (low cost)', 'Plan and budget'];
