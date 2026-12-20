import React, { useEffect, useState, createContext, useContext } from 'react';
import { auth, db, DEMO } from './lib/backend.js';
import { SignIn, NoAccess, OrgSetup } from './pages/Access.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Studio from './pages/Studio.jsx';
import { Baseline, Roi } from './pages/Numbers.jsx';
import { Outreach, JobAd, Applicants } from './pages/Hiring.jsx';
import { CheckIns, ChangePlan } from './pages/Change.jsx';
import Readiness from './pages/Readiness.jsx';
import Procedures from './pages/Procedures.jsx';
import { Team, Admin } from './pages/Admin.jsx';

export const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

const PAGES = [
  ['dashboard', 'Dashboard', Dashboard], ['baseline', 'Baseline', Baseline], ['audit', 'Readiness audit', Readiness], ['studio', 'Task Studio', Studio],
  ['roi', 'ROI', Roi], ['outreach', 'Outreach', Outreach], ['jobad', 'Job ad checker', JobAd], ['applicants', 'Applicants', Applicants],
  ['procedures', 'Procedures', Procedures], ['checkins', 'Check-ins', CheckIns], ['change', 'Change plan', ChangePlan], ['team', 'Team', Team],
];

function useHash() {
  const [h, setH] = useState(() => location.hash.slice(1) || 'dashboard');
  useEffect(() => { const f = () => setH(location.hash.slice(1) || 'dashboard'); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return h;
}

export default function App() {
  const [user, setUser] = useState(undefined);
  const [state, setState] = useState({ phase: 'loading' });
  const page = useHash();

  useEffect(() => auth.onUser(setUser), []);
  useEffect(() => { if (user !== undefined) resolve(); }, [user]); // eslint-disable-line

  async function resolve() {
    if (!user) return setState({ phase: 'signin' });
    try {
      const claims = (await user.getToken()).claims || {};
      const isAdmin = !!claims.griffinAdmin;
      if (!DEMO && !user.emailVerified) return setState({ phase: 'verify' });
      const pilot = DEMO || isAdmin || !!(await db.get(`pilot/${user.email.toLowerCase()}`));
      if (!pilot) return setState({ phase: 'noaccess' });
      let profile = await db.get(`users/${user.uid}`);
      if (!profile?.orgId) {
        const invite = await db.get(`invites/${user.email.toLowerCase()}`);
        if (invite) {
          await db.set(`orgs/${invite.orgId}/members/${user.uid}`, { email: user.email, role: invite.role }, false);
          await db.set(`users/${user.uid}`, { orgId: invite.orgId, email: user.email });
          await db.remove(`invites/${user.email.toLowerCase()}`);
          profile = { orgId: invite.orgId };
        }
      }
      if (!profile?.orgId) return setState({ phase: 'setup', isAdmin });
      const org = await db.get(`orgs/${profile.orgId}`);
      const member = await db.get(`orgs/${profile.orgId}/members/${user.uid}`);
      setState({ phase: 'app', org, member, isAdmin });
    } catch (e) {
      setState({ phase: 'error', message: e.message });
    }
  }

  if (state.phase === 'loading') return <p style={{ padding: 24 }} role="status">Loading…</p>;
  const shell = (content, nav = null) => <>
    <a className="skip" href="#content">Skip to main content</a>
    <header className="top">
      <div className="brand">INCLUSIVE HIRING PLATFORM<small>SIMMONS &amp; GRIFFIN VENTURES · PILOT</small></div>
      {user && <div className="row"><span className="hint">{user.email}</span><button className="ghost small" onClick={() => auth.signOut()}>Sign out</button></div>}
    </header>
    {nav}
    {DEMO && <p className="notice" style={{ margin: '12px 24px 0' }}><strong>Demo mode:</strong> no Firebase project is connected, so data stays in this browser only. Do not enter real business data.</p>}
    <main id="content" tabIndex={-1}>{content}</main>
    <footer className="foot">Inclusive Hiring Platform by Simmons &amp; Griffin Ventures. Training by Griffin Consulting through Griffin Academy. Educational tools, not legal, tax or accounting advice. Consult your own attorney and CPA. Do not enter medical or disability information.</footer>
  </>;

  if (state.phase === 'signin') return shell(<SignIn />);
  if (state.phase === 'verify') return shell(<NoAccess verify email={user.email} />);
  if (state.phase === 'noaccess') return shell(<NoAccess email={user.email} />);
  if (state.phase === 'error') return shell(<p className="bad" role="alert">Something went wrong: {state.message}</p>);
  if (state.phase === 'setup') return shell(<OrgSetup user={user} onDone={resolve} />);

  const pages = state.isAdmin ? [...PAGES, ['admin', 'Platform admin', Admin]] : PAGES;
  const found = pages.find(([k]) => k === page) || pages[0];
  const Page = found[2];
  const canEdit = ['owner', 'manager'].includes(state.member?.role);
  const nav = <nav className="main" aria-label="Platform">{pages.map(([k, label]) => <a key={k} href={`#${k}`} aria-current={k === found[0] ? 'page' : undefined}>{label}</a>)}</nav>;
  return <Ctx.Provider value={{ user, org: state.org, member: state.member, isAdmin: state.isAdmin, canEdit, reload: resolve }}>
    {shell(<Page key={found[0]} />, nav)}
  </Ctx.Provider>;
}
