// Grants or removes the griffinAdmin custom claim. Run by the "Set Griffin admin" GitHub workflow.
// Needs GOOGLE_APPLICATION_CREDENTIALS pointing at a Firebase service-account key.
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
const [email, action = 'grant'] = process.argv.slice(2);
if (!email) { console.error('Usage: node scripts/set-admin.mjs <email> [grant|revoke]'); process.exit(1); }
initializeApp({ credential: applicationDefault() });
const user = await getAuth().getUserByEmail(email);
await getAuth().setCustomUserClaims(user.uid, { ...(user.customClaims || {}), griffinAdmin: action === 'grant' });
console.log(`${action === 'grant' ? 'Granted' : 'Removed'} Griffin admin for ${email}. They must sign out and back in.`);
