// One small interface over Firebase, with a local "demo mode" when no Firebase config is set.
// Demo mode keeps data in this browser only and is meant for previews and testing.
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut as fbSignOut, sendPasswordResetEmail, sendEmailVerification } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc, collection, getDocs, serverTimestamp } from 'firebase/firestore';

const cfg = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};
export const DEMO = !cfg.apiKey;

let fb = null;
if (!DEMO) {
  const app = initializeApp(cfg);
  fb = { auth: getAuth(app), db: getFirestore(app) };
}

// ------------------------------------------------------------------ demo store
const KEY = 'ihb-demo-store';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
const save = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage full or blocked */ } };
const uid = () => Math.random().toString(36).slice(2, 12);
let demoUser = null; const listeners = new Set();
try { demoUser = JSON.parse(sessionStorage.getItem('ihb-demo-user') || 'null'); } catch { demoUser = null; }

export const auth = {
  onUser(cb) {
    if (!DEMO) return onAuthStateChanged(fb.auth, (u) => cb(u ? { uid: u.uid, email: u.email, emailVerified: u.emailVerified, getToken: () => u.getIdTokenResult() } : null));
    listeners.add(cb); cb(demoUser); return () => listeners.delete(cb);
  },
  async signIn(email, password) {
    if (!DEMO) return signInWithEmailAndPassword(fb.auth, email, password);
    demoUser = { uid: 'demo-' + email.toLowerCase(), email: email.toLowerCase(), emailVerified: true, getToken: async () => ({ claims: { griffinAdmin: email.toLowerCase().endsWith('@griffinconsult.solutions') } }) };
    sessionStorage.setItem('ihb-demo-user', JSON.stringify({ uid: demoUser.uid, email: demoUser.email, emailVerified: true }));
    demoUser.getToken = async () => ({ claims: { griffinAdmin: demoUser.email.endsWith('@griffinconsult.solutions') } });
    listeners.forEach((l) => l(demoUser));
  },
  async signUp(email, password) {
    if (!DEMO) { const c = await createUserWithEmailAndPassword(fb.auth, email, password); await sendEmailVerification(c.user); return c; }
    return auth.signIn(email, password);
  },
  async reset(email) { if (!DEMO) return sendPasswordResetEmail(fb.auth, email); },
  async signOut() {
    if (!DEMO) return fbSignOut(fb.auth);
    demoUser = null; sessionStorage.removeItem('ihb-demo-user'); listeners.forEach((l) => l(null));
  },
};
if (DEMO && demoUser) demoUser.getToken = async () => ({ claims: { griffinAdmin: demoUser.email.endsWith('@griffinconsult.solutions') } });

const stamp = () => (DEMO ? new Date().toISOString() : serverTimestamp());

export const db = {
  async get(path) {
    if (!DEMO) { const s = await getDoc(doc(fb.db, path)); return s.exists() ? { id: s.id, ...s.data() } : null; }
    const v = load()[path]; return v ? { id: path.split('/').pop(), ...v } : null;
  },
  async list(colPath) {
    if (!DEMO) { const s = await getDocs(collection(fb.db, colPath)); return s.docs.map((d) => ({ id: d.id, ...d.data() })); }
    const s = load(); const depth = colPath.split('/').length + 1;
    return Object.entries(s).filter(([k]) => k.startsWith(colPath + '/') && k.split('/').length === depth).map(([k, v]) => ({ id: k.split('/').pop(), ...v }));
  },
  async set(path, data, merge = true) {
    const d = { ...data, updatedAt: stamp() };
    if (!DEMO) return setDoc(doc(fb.db, path), d, { merge });
    const s = load(); s[path] = merge ? { ...(s[path] || {}), ...d } : d; save(s);
  },
  async add(colPath, data) {
    const d = { ...data, createdAt: stamp() };
    if (!DEMO) { const r = await addDoc(collection(fb.db, colPath), d); return r.id; }
    const id = uid(); const s = load(); s[`${colPath}/${id}`] = d; save(s); return id;
  },
  async update(path, data) {
    const d = { ...data, updatedAt: stamp() };
    if (!DEMO) return updateDoc(doc(fb.db, path), d);
    const s = load(); s[path] = { ...(s[path] || {}), ...d }; save(s);
  },
  async remove(path) {
    if (!DEMO) return deleteDoc(doc(fb.db, path));
    const s = load(); delete s[path]; save(s);
  },
};

// Append-only record of restructuring decisions (rules forbid edits and deletes).
export const audit = (orgId, user, action, detail) => db.add(`orgs/${orgId}/auditLog`, { actor: user.email, action, detail });
