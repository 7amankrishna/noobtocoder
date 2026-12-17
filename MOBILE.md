# Mobile CodeLens

On phones up to 800 CSS pixels wide, open /#/welcome to set up a workspace, /#/home for today's plan, /#/profile for language progress, or /#/syntax/python for the editor. The bare URL opens onboarding on a new phone. Existing users with an execution mode selected can use Home from the lab. Desktop starts in the lab.

Student and teacher preferences change navigation only. Class owners manage assignments. Students need an invitation code and a display name. In the lab, prepare a starter program before assigning it. Use visible checks with exact outputs, including newline characters. Deadlines use device local time and allow late work. Submission times use the submitting device clock. Scores apply to the selected revision. Browser checks are practice feedback.

## Firebase with Vercel

1. Register a Firebase web app, enable Email/Password and create a Firestore database. Deploy the repository's firestore.rules to the intended project using the Firebase console or the Firebase CLI. Review any existing shared-project rules before replacing them.
2. In the Vercel Vite project, set VITE_FIREBASE_API_KEY, VITE_FIREBASE_APP_ID and VITE_FIREBASE_PROJECT_ID from the web app config. Use only public web configuration. Keep admin credentials out of the browser and repo.
3. Add the actual deployment hostname under Firebase Authentication authorized domains. To enable Google sign-in, enable that provider and set VITE_FIREBASE_GOOGLE=1. The app uses the project's default firebaseapp.com auth domain.
4. Redeploy after changing build variables. The Vite build runs npm run build and serves dist. It needs Python 3 and access to pinned runtime downloads. Keep the separate sandbox headers in vercel.json.
5. Check sign-in, cloud save, refresh and sign-in again on the deployed domain. Logins last until reload. In Account choose Save to cloud to retain progress, project copies and class links. Guest work stays separate. Save a project copy before switching sessions. Class writes are immediate. Opening the agenda reads assignments and submission status from Firestore, so Firestore usage grows with class size.

## Checks

Run npm ci, npm test and npm run build. Serve dist on localhost port 8000 for Playwright. For tests/mobile-firebase.spec.js start Auth and Firestore emulators for demo-codelens with firebase.json, start Vite with VITE_FIREBASE_EMULATOR=1 at localhost port 5173, then run LENS_EMULATOR=1 npx playwright test tests/mobile-firebase.spec.js. This test restricts page requests to the local app and two emulator ports.
