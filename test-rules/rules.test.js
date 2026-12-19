// Runs only inside the Firestore emulator (CI): npm run test:rules
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, addDoc } from 'firebase/firestore';
import { beforeAll, afterAll, beforeEach, describe, it } from 'vitest';

let env;
const owner = { uid: 'owner1', email: 'owner@biz.com', email_verified: true };
const other = { uid: 'other1', email: 'other@biz.com', email_verified: true };
const mgr = { uid: 'mgr1', email: 'mgr@biz.com', email_verified: true };
const stranger = { uid: 'x1', email: 'x@nowhere.com', email_verified: true };
const admin = { uid: 'adm', email: 'travis@griffinconsult.solutions', email_verified: true, griffinAdmin: true };
const as = ({ uid, ...claims }) => env.authenticatedContext(uid, claims).firestore();

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'ihb-rules-test', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
});
afterAll(async () => env && env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    const d = c.firestore();
    for (const e of [owner.email, other.email, mgr.email]) await setDoc(doc(d, `pilot/${e}`), { addedOn: '2026-12-19' });
    await setDoc(doc(d, 'orgs/A'), { name: 'A', createdBy: owner.uid });
    await setDoc(doc(d, 'orgs/A/members/owner1'), { role: 'owner', email: owner.email });
    await setDoc(doc(d, 'orgs/A/members/mgr1'), { role: 'manager', email: mgr.email });
    await setDoc(doc(d, 'orgs/A/tasks/t1'), { name: 'Count inventory' });
    await setDoc(doc(d, 'orgs/A/auditLog/l1'), { actor: owner.email, action: 'x' });
    await setDoc(doc(d, 'ruleTables/irc44-2026'), { status: 'active' });
  });
});

describe('pilot gate', () => {
  it('blocks people not on the pilot list', async () => {
    await assertFails(addDoc(collection(as(stranger), 'orgs'), { name: 'S', createdBy: stranger.uid }));
    await assertFails(getDoc(doc(as(stranger), 'ruleTables/irc44-2026')));
  });
  it('blocks unverified email even on the pilot list', async () => {
    await assertFails(getDoc(doc(as({ ...owner, email_verified: false }), 'orgs/A')));
  });
});
describe('tenant isolation', () => {
  it('members read their org; others cannot', async () => {
    await assertSucceeds(getDoc(doc(as(owner), 'orgs/A/tasks/t1')));
    await assertFails(getDoc(doc(as(other), 'orgs/A/tasks/t1')));
  });
  it('a pilot user can create their own org and become its owner', async () => {
    const db = as(other);
    await assertSucceeds(setDoc(doc(db, 'orgs/B'), { name: 'B', createdBy: other.uid }));
    await assertSucceeds(setDoc(doc(db, 'orgs/B/members/other1'), { role: 'owner', email: other.email }));
    await assertFails(setDoc(doc(db, 'orgs/A/members/other1'), { role: 'owner', email: other.email }));
  });
  it('managers edit tools but not membership', async () => {
    await assertSucceeds(updateDoc(doc(as(mgr), 'orgs/A/tasks/t1'), { hours: 4 }));
    await assertFails(updateDoc(doc(as(mgr), 'orgs/A/members/mgr1'), { role: 'owner' }));
  });
  it('audit log is append-only', async () => {
    await assertSucceeds(addDoc(collection(as(owner), 'orgs/A/auditLog'), { actor: owner.email, action: 'y' }));
    await assertFails(updateDoc(doc(as(owner), 'orgs/A/auditLog/l1'), { action: 'z' }));
    await assertFails(deleteDoc(doc(as(owner), 'orgs/A/auditLog/l1')));
  });
  it('invites let a person join only with the invited role', async () => {
    await assertSucceeds(setDoc(doc(as(owner), `invites/${other.email}`), { orgId: 'A', role: 'viewer' }));
    await assertFails(setDoc(doc(as(other), 'orgs/A/members/other1'), { role: 'owner', email: other.email }));
    await assertSucceeds(setDoc(doc(as(other), 'orgs/A/members/other1'), { role: 'viewer', email: other.email }));
  });
});
describe('Griffin admin', () => {
  it('only admins write rule tables and the pilot list', async () => {
    await assertFails(updateDoc(doc(as(owner), 'ruleTables/irc44-2026'), { status: 'retired' }));
    await assertSucceeds(updateDoc(doc(as(admin), 'ruleTables/irc44-2026'), { verifiedBy: 'CPA' }));
    await assertFails(setDoc(doc(as(owner), 'pilot/friend@biz.com'), {}));
    await assertSucceeds(setDoc(doc(as(admin), 'pilot/friend@biz.com'), {}));
  });
  it('admins can read any org for cohort reports', async () => {
    await assertSucceeds(getDoc(doc(as(admin), 'orgs/A/tasks/t1')));
  });
});
