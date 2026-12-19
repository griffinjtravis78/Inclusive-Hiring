# Inclusive Hiring Platform

Simmons & Griffin Ventures' companion platform to the Griffin Academy course (training by Griffin Consulting) **IHB-100 Inclusive Hiring for Small Businesses**. Internal pilot.

**Tools:** Task Restructuring Studio (inventory, essential/marginal tagging, three views, restructuring with workload balance, ADA-informed job descriptions), baseline, ROI and incentives on dated rule tables, partner outreach builder, job ad checker, applicant source tracking, 30/90-day and 6/12-month check-ins, change plan, team invites, and a platform admin area (pilot list, rule tables with CPA verification, cohort reports).

**Stack:** React + Vite, Firebase Authentication, Cloud Firestore, Firebase Hosting. Multi-tenant: every record lives under `orgs/{orgId}` and `firestore.rules` restricts it to that organization's members. Access is limited to verified emails on the pilot list.

**Privacy:** free-text fields warn and block saving when text looks like medical or disability information. The platform is meant to hold tasks, schedules and pay, never health details.

| Command | What it does |
|---|---|
| `npm run dev` | Local development (demo mode without Firebase config) |
| `npm test` | Calculation tests |
| `npm run test:rules` | Security rules tests in the Firestore emulator (needs Java) |
| `npm run build` | Production build into `dist/` |

Setup and deployment: see [SETUP.md](SETUP.md). Educational tools only; not legal, tax or accounting advice.
