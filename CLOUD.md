# Firebase setup for CodeLens

My learning uses Firebase Authentication and Cloud Firestore. Guest accounts need neither. The OpenJDK host is a separate service. Never put an admin key or a service account JSON file in this repository or the Vite environment.

## Production configuration

1. In [Firebase Console](https://console.firebase.google.com/) create or select a dedicated project. Register a Web app in Project settings. Keep the public apiKey, appId and projectId together.
2. In Authentication enable Email/Password. Add the exact web domain to Authorized domains for password reset links. Choose a region for the default Firestore database and start with production rules.
3. Deploy [firestore.rules](firestore.rules) to that database before enabling the frontend. In the console use Firestore Database → Rules → paste the file → Publish. Alternatively run `npx firebase-tools login` followed by `npx firebase-tools deploy --only firestore:rules --project YOUR_PROJECT_ID`. This replaces the rules for the selected database. Merge rules first if the database is shared.
4. In Vercel project settings add VITE_FIREBASE_API_KEY, VITE_FIREBASE_APP_ID and VITE_FIREBASE_PROJECT_ID from that web app. Leave VITE_FIREBASE_EMULATOR unset. Rebuild the site. Firebase Hosting is unnecessary.
5. Create two test accounts in separate browser profiles. In My learning → Account save a project and progress, reload the page, sign in again and verify both. Have the second account join the first account's test classroom. Test an assignment, submission, score, class board and password reset. Delete test data through the Firebase console when done.
6. Monitor database operations, quotas and signups. Before opening enrollment to a real school, implement institution-specific access, deletion, abuse controls and consent. Use aliases and synthetic examples during evaluation.

## Local development without a Firebase project

Install Node 22, Java 21 for the Firestore emulator, and the regular build dependencies. In one terminal run
```sh
npx firebase-tools@14.22.0 emulators:start --project demo-codelens --only auth,firestore
```
In another terminal run
```sh
VITE_FIREBASE_EMULATOR=1 npm run dev -- --port 8000
```
Visit http://localhost:8000. Test mode requires a development build on localhost. It uses the demo project and loopback endpoints only. See the [Firebase CI job](.github/workflows/firebase.yml) for automated verification.

## Saving and privacy

The main app uses Firebase-managed persistent browser authentication by default. A reload, closing and reopening the same browser or installed web app, and opening another tab on the same origin normally restore the same sign-in. A temporary cloud sync error does not sign out your account; retry your workspace when connectivity returns. Sign out from Account when using a shared device. Browser storage restrictions, clearing site data, account revocation or password changes may require a fresh sign-in. Use Account → Save to cloud for progress, saved project copies, room links and practice history. Code Lab drafts now sync automatically on the existing private profile, including main source, helper files, standard input, and the selected file for each language. Checkpoint edits remain excluded. Use Save to request immediate sync, and wait for Synced before closing or opening the draft elsewhere. Drafts support 16,000 characters per source/helper file, up to six helpers, 4,096 input characters, and the existing total profile size limit. Conflicting concurrent profile updates are rejected rather than silently overwriting another device’s work. Reload cloud copy discards session changes. A transaction rejects stale saves. Save a local export before replacing work. To transfer guest or legacy progress, export first, sign in, restore the file and save. Existing Supabase accounts do not migrate automatically. The Classic interface is retired. Shared legacy storage and validation code is retained where V2 still depends on it.

Assignments, submissions, reviews and shared revisions save directly to Firestore. Each class owner is the teacher for that class. A random 32-character room code acts as a bearer invitation. Anyone with the code and an account can join. Keep it private. Classroom progress is separate from self-reported personal completion. The board is a live view of the latest explicitly published revision, without keystroke merging. It includes source, helpers, input and a step number. Visual review reruns code on explicit request. With nondeterministic programs a step can differ between runs.

## First assignment

In Python write `print(int(input()) * 2)`. In Classroom create a class, name the assignment and explain the task. Replace the sample cases with

```json
[{"input":"0\n","output":"0\n"},{"input":"-3\n","output":"-6\n"},{"input":"7\n","output":"14\n"}]
```

Students open the starter, edit it and return to Classroom → Recent rooms to test and submit. Teachers refresh the class and select the assignment to retest submissions, inspect each program and record scores. Cases are visible. The score is teacher-entered, and a new submission invalidates the previous revision for aggregate scoring.


## Signed-in device activity

Settings → Session shows the current browser profile and up to 50 recently recorded devices on the signed-in account. Device identifiers are randomly generated per account/browser profile, not hardware fingerprints. The app reports browser/OS and any browser-exposed device model; users can rename their current device. No raw user agent, passwords, IP addresses or location are stored in these records.

Visible, recently used tabs report activity at most about every five minutes (also on opening/reconnecting). Firestore server timestamps drive the list. “Active recently” means a report during the last 15 minutes, not a verified live connection. Explicit sign-out makes a best-effort signed-out report without blocking logout when offline. A closed or offline device simply ages out of recent activity. Device records are private under `profiles/{uid}/devices/{deviceId}`; publish the updated `firestore.rules` for the list to work in production. It is not Firebase token revocation or remote sign-out; older clients only appear after opening the updated app.
