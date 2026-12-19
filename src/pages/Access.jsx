import React, { useState } from 'react';
import { auth, db, DEMO } from '../lib/backend.js';
import { Field } from '../components/ui.jsx';
import { STATES } from '../data/templates.js';

export function SignIn() {
  const [mode, setMode] = useState('in');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState('');
  async function go(e) {
    e.preventDefault(); setMsg('');
    try {
      if (mode === 'reset') { await auth.reset(email); setMsg('If that email has an account, a reset link is on its way.'); return; }
      if (mode === 'up') { if (pw.length < 10) return setMsg('Use at least 10 characters.'); await auth.signUp(email, pw); setMsg('Check your email to verify your address, then sign in.'); return; }
      await auth.signIn(email, pw);
    } catch (err) { setMsg(err.code === 'auth/invalid-credential' ? 'Email or password is incorrect.' : err.message); }
  }
  return <div className="card" style={{ maxWidth: 460, margin: '24px auto' }}>
    <h1>{mode === 'up' ? 'Create your account' : mode === 'reset' ? 'Reset your password' : 'Sign in'}</h1>
    <p className="lead">The platform is in an invitation-only pilot. Use the email Simmons &amp; Griffin Ventures invited.</p>
    {DEMO && <p className="hint">Demo mode: any email and password work. Use an @griffinconsult.solutions email to see the platform admin view.</p>}
    <form onSubmit={go}>
      <Field label="Email" type="email" value={email} onChange={setEmail} required autoComplete="email" />
      {mode !== 'reset' && <Field label="Password" type="password" value={pw} onChange={setPw} required autoComplete={mode === 'up' ? 'new-password' : 'current-password'} hint={mode === 'up' ? 'At least 10 characters.' : undefined} />}
      <button>{mode === 'up' ? 'Create account' : mode === 'reset' ? 'Send reset link' : 'Sign in'}</button>
      <p role="status" className="hint">{msg}</p>
    </form>
    <div className="row" style={{ marginTop: 8 }}>
      {mode !== 'in' && <button className="ghost small" onClick={() => setMode('in')}>Back to sign in</button>}
      {mode === 'in' && <button className="ghost small" onClick={() => setMode('up')}>Create an account</button>}
      {mode === 'in' && <button className="ghost small" onClick={() => setMode('reset')}>Forgot password</button>}
    </div>
  </div>;
}

export function NoAccess({ email, verify }) {
  return <div className="card" style={{ maxWidth: 560, margin: '24px auto' }}>
    <h1>{verify ? 'Verify your email' : 'Pilot access only'}</h1>
    {verify ? <p>We sent a verification link to {email}. Open it, then sign in again.</p>
      : <p>{email} is not on the pilot list yet. To join the pilot, contact Simmons &amp; Griffin Ventures.</p>}
    <button className="ghost" onClick={() => auth.signOut()}>Sign out</button>
  </div>;
}

export function OrgSetup({ user, onDone }) {
  const [f, setF] = useState({ name: '', state: '', employees: '', industry: '', scope: '' });
  const [msg, setMsg] = useState('');
  const set = (k) => (v) => setF({ ...f, [k]: v });
  async function create(e) {
    e.preventDefault();
    try {
      const orgId = await db.add('orgs', { ...f, createdBy: user.uid });
      await db.set(`orgs/${orgId}/members/${user.uid}`, { email: user.email, role: 'owner' }, false);
      await db.set(`users/${user.uid}`, { orgId, email: user.email });
      onDone();
    } catch (err) { setMsg('Could not create the business: ' + err.message); }
  }
  return <div className="card" style={{ maxWidth: 620, margin: '24px auto' }}>
    <h1>Set up your business</h1>
    <p className="lead">You will be the owner. You can invite supervisors from the Team page.</p>
    <form onSubmit={create}>
      <Field label="Business name" value={f.name} onChange={set('name')} required />
      <div className="grid g2">
        <Field label="State" value={f.state} onChange={set('state')} options={Object.entries(STATES).map(([value, label]) => ({ value, label }))} required />
        <Field label="Number of employees" type="number" min="1" value={f.employees} onChange={set('employees')} required />
      </div>
      <Field label="Industry" value={f.industry} onChange={set('industry')} options={['Retail and cafe', 'Warehouse and fulfillment', 'Office and administration', 'Light manufacturing', 'Hospitality', 'Other']} required />
      <Field label="Transition scope" value={f.scope} onChange={set('scope')} options={['Pilot: one department or role', 'Whole business']} required />
      <button>Create business</button> <span role="status" className="hint">{msg}</span>
    </form>
  </div>;
}
