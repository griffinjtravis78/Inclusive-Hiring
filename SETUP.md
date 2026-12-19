# Setting up Firebase for the Inclusive Hiring Platform

One-time setup, about 20 minutes. After this, every push to `main` tests the code and deploys it.
Everything here fits Firebase's free Spark plan (Hosting, Authentication, Firestore). No Cloud Functions are used.

## 1. Create the Firebase project
1. Go to console.firebase.google.com and choose **Add project**. Suggested name: `sgv-inclusive-hiring`. Create it under the Simmons & Griffin Ventures Google account.
   Use a **new** project, not the OCM Workflow project: deploying this platform replaces the project's Firestore security rules, which would break OCM Workflow.
2. **Build → Authentication → Get started → Email/Password → Enable.**
   Under **Settings → Authorized domains**, add any custom domain you use later.
3. **Build → Firestore Database → Create database.** Production mode, location `nam5 (United States)` or `us-central1`.
4. **Project settings → General → Your apps → Web (</>)**. Register an app named `Inclusive Hiring Platform`. Keep the config it shows.

## 2. Connect GitHub
In this repository: **Settings → Secrets and variables → Actions.**

Variables tab (these values are public by design, Firestore rules protect the data):

| Variable | Value from the web app config |
|---|---|
| `VITE_FIREBASE_API_KEY` | apiKey |
| `VITE_FIREBASE_AUTH_DOMAIN` | authDomain |
| `VITE_FIREBASE_PROJECT_ID` | projectId |
| `VITE_FIREBASE_APP_ID` | appId |

Secrets tab:
1. In Firebase: **Project settings → Service accounts → Generate new private key.** A JSON file downloads.
2. Create a secret named `FIREBASE_SERVICE_ACCOUNT` and paste the whole file contents. Then delete the downloaded file.
3. If the first deploy fails with a permission error, open console.cloud.google.com → IAM, find the `firebase-adminsdk` service account and add the roles **Firebase Hosting Admin**, **Firebase Rules Admin** and **Service Usage Consumer**.

## 3. First deploy
**Actions → Test and deploy → Run workflow.** When it finishes, the site is at `https://<projectId>.web.app`.

## 4. Make yourself the platform admin
1. Open the site, choose **Create an account** with your email, and click the verification link.
2. **Actions → Set platform admin → Run workflow**, enter that email, choose `grant`.
3. Sign out and back in. A **Platform admin** tab appears.
4. In Platform admin: **Load the starting rule tables**, then add pilot emails. Only verified emails on the pilot list can use the platform.

## Running it on your computer
`npm install`, then `npm run dev`. Without a `.env.local` file holding the four `VITE_FIREBASE_*` values, it runs in demo mode with data kept in the browser only.
