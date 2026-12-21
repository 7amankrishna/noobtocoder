# CodeLens V3

[Desktop guide](DESKTOP.md) · [Classroom setup](MOBILE.md) · [CodeLook learning studio](CODELOOK.md)

[Open Syntax in Action](https://noobtocoder.vercel.app/#/syntax/python) · [Learn Programming](https://noobtocoder.vercel.app/#/code)

Meet **CodeLook** at `/#/code` — the adaptive learning studio: bite-sized lessons across C, C++, Java and Python with 19 interactive exercise formats (predict the output, find the bug, repair the program, array workbench, memory lab, write the program…), five adaptive difficulty levels, twelve seeded training sessions, XP, achievements, a Mistake Notebook with spaced revision, a placement assessment and the Voice Tutor. Don't memorize code — learn to think in code. The classic program curriculum remains at `/#/learn`.

Follow your own program through the editor, the values it changes and the text it prints. Choose **Python → Examples → Dijkstra · heapq** and press **Visualize**. Jump to the end for the shortest distances, then use Previous iteration to inspect `dist`. Change the B → D weight from 5 to 1. The distance to D drops from 8 to 4.

## Try it

Use Node 22.12+, npm and Python 3.11+ with build-time access to GitHub. Install with `npm ci` and start `npm run dev`. Open the URL Vite prints. Build with `npm run build` and preview with `npm run preview`. Alternatively `docker compose up --build web` serves the production build on http://localhost:8000. Serving public/ directly only exposes legacy assets.

- **Home** at `/#/` surfaces your current lesson, language progress across Python, Java, C and C++, recent saved programs and upcoming classroom assignments.
- **CodeLook** at `/#/code` (plus `/#/code/learn/:lang/:topicId`, `/#/code/practice`, `/#/code/explore` and `/#/code/placement/:lang`) is the adaptive learning studio: static JSON curriculum, 12 exercise formats, adaptive difficulty (Discover → Master), XP/achievements/streaks, Mistake Notebook with spaced revision and the Voice Tutor — see [CODELOOK.md](CODELOOK.md).
- **Learn** at `/#/learn` and `/#/learn/python/0` provides a structured 7-stage curriculum (49 programs per language, including 26 guided lessons and 23 specialist examples/checkpoints) with prediction, replay, notes and an optional collapsible Contextual Tutor.
- **Code Lab** at `/#/lab` (plus `/#/lab/syntax`, `/#/lab/loops`, `/#/lab/functions`, `/#/lab/data-structures`, `/#/lab/algorithms`, `/#/lab/compare` and `/#/syntax/python`) is a resizable IDE with breakpoints, execution playback, variable/memory inspection, pattern grids, helper files (`+ File`) and a collapsible Contextual Tutor.
- **Practice** at `/#/practice` combines 12 core coding challenges and 7 editable function checkpoints with difficulty, topic, language and completion filters.
- **My Work** at `/#/work` manages saved programs, helper files, JSON export/restore backups and cloud sync.
- **Classroom** at `/#/classroom` provides dedicated URL-addressable class, assignment, live board, submission and grading workflows backed by [Firebase](CLOUD.md).
- **Settings** at `/#/settings` groups Appearance, Editor, Session and Account preferences. Choose Warm Ivory, Evergreen or Graphite; configure editor font, indentation, word wrap and suggestions, default playback speed, auto-play, explanation detail and reduced motion. Device preferences persist locally; account and learning data keep their existing storage. The obsolete Classic interface is retired; old `/classic.html` bookmarks redirect to V2.

## Customizing the UI & Design System

The interface is organized around centralized configuration files so visual and navigation updates stay localized:

- **Design tokens & themes:** `src/design/tokens.css` defines all Emerald & Champagne light/dark palette tokens, typography (`Fraunces`, `Inter`, `JetBrains Mono`), spacing, corner radii and shell dimensions; `src/design/theme.ts` exposes JS/SVG/CodeMirror colors.
- **Navigation & tools:** `src/config/navigation.ts` defines the 6 desktop sidebar items, 5 mobile bottom navigation items, Code Lab sub-tools and mobile More links.
- **Routes:** `src/router.ts` parses and updates URL-addressable routes (`/` through `/settings`).
- **Curriculum stages:** `src/config/curriculum.ts` organizes the 7 stages and language tracks.

## Firebase configuration

Firebase enables cloud accounts, saved learning progress, projects and Classroom. The site still works in guest mode without Firebase. Do not put Firebase Admin credentials or service-account JSON files in this frontend repository.

### 1. Create the Firebase project

1. In the [Firebase console](https://console.firebase.google.com/), create or select the project for this site.
2. Open **Project settings → General → Your apps**, register a **Web app**, and note its **Web API key**, **App ID** and **Project ID**. These are public browser configuration values; never use a service-account key here.
3. In **Authentication → Sign-in method**, enable **Email/Password**. Enable **Google** as well if you want Google signup and login, and select the project support email if prompted.
4. In **Authentication → Settings → Authorized domains**, add each hostname where the site will run, including the Vercel preview or production hostname and any custom domain. Firebase's default `<project-id>.firebaseapp.com` auth domain is used by this app.
5. Create a **Cloud Firestore** database in the same project. Choose the database region carefully because it cannot be changed later.

Google signup is handled by Firebase Auth: the first successful Google popup creates the Firebase account, and later clicks sign in to that account. The Google button appears when the app has Firebase configuration and is hidden when using the Auth Emulator.

### 2. Configure local development

Copy `.env.example` to `.env.local` and fill in the web-app values:

```dotenv
VITE_FIREBASE_API_KEY=your-web-api-key
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_APP_ID=your-web-app-id
```

Keep `VITE_FIREBASE_EMULATOR` unset or set it to `0` for a real Firebase project. Vite embeds these values in the browser build, so they are not server secrets. Do not add `.env.local` to Git. With all three Firebase values absent, the app uses guest mode.

### 3. Publish Firestore security rules

The app needs Firestore for profile sync and Classroom. Before using real accounts, publish the repository's [firestore.rules](firestore.rules) to the same Firebase project:

```sh
npx firebase-tools@14.22.0 deploy --only firestore:rules --project YOUR_PROJECT_ID
```

Alternatively, open **Firestore Database → Rules**, paste the contents of `firestore.rules`, and publish them. Review the rules before deploying to a database shared with another app: this deploy replaces that database's rules. The rules scope profile reads and writes to the signed-in user's own UID and limit classroom writes to members and class owners.

### 4. Configure Vercel

In **Vercel → Project → Settings → Environment Variables**, add these three variables for the environments you deploy:

| Variable | Firebase value |
| --- | --- |
| `VITE_FIREBASE_API_KEY` | Web app API key |
| `VITE_FIREBASE_PROJECT_ID` | Firebase project ID |
| `VITE_FIREBASE_APP_ID` | Web app App ID |

Do not set `VITE_FIREBASE_EMULATOR=1` on Vercel. Redeploy after adding or changing variables. Also add the deployed hostname to Firebase Authentication's Authorized domains. Firebase Hosting is not required.

### 5. Run the Auth and Firestore emulators

For isolated local development, install Java 21 and run the emulators in one terminal:

```sh
npx firebase-tools@14.22.0 emulators:start --project demo-codelens --only auth,firestore
```

In a second terminal, start Vite with the emulator flag:

```sh
VITE_FIREBASE_EMULATOR=1 npm run dev -- --port 8000
```

Open the localhost URL Vite prints. The app connects to Auth at port 9099 and Firestore at port 8085. Emulator accounts and data are disposable; do not use this mode for production.

### 6. Verify the deployment

On the deployed hostname, check that:

- Email/password signup, login and password reset work.
- The **Continue with Google** button opens Google's account chooser and returns to the site.
- A newly signed-in account can save progress, reload, close and reopen the app on the same browser, and see it again. A profile-sync failure should offer a retry without signing out. Explicit sign-out must remove the saved session.
- Classroom creation, joining, assignment submission and review work between two test accounts.
- No browser console errors report an unauthorized domain, disabled provider, missing Firebase config or denied Firestore rule.

Common fixes: add the exact current hostname under **Authorized domains** for `auth/unauthorized-domain`; enable the provider for `auth/operation-not-allowed`; confirm the API key, App ID and Project ID all come from the same Firebase web app; and deploy `firestore.rules` if account sign-in succeeds but cloud reads or writes fail.

See [CLOUD.md](CLOUD.md) for privacy notes, classroom setup, example assignments and additional account behavior.

## Execution boundaries

Run and Visualize default to real runtimes. Both use the same local toolchain unless a host is configured. There is no automatic fallback to the teaching interpreter.

| Language | Static site | Configured isolated service |
| --- | --- | --- |
| Python | CPython 3.13 WASI, line and frame snapshots, loop passes, text output | CPython 3.11 with the same observer |
| Java | Browser javac and TeaVM with WebAssembly GC | OpenJDK 17, javac and JDI |
| C | Clang C11 WASI, output writes only | GCC 12 C17 and GDB |
| C++ | Clang C++17 WASI, output writes only | G++ 12 C++20 and GDB |

WASI targets a 32-bit sandbox. Standard library coverage differs from Linux, particularly OS services, threads, extensions and C++ exceptions. No live package installs. Buffered output may arrive in one write. Each first run downloads its toolchain. Tracing focuses on the entry file. Modern WebAssembly and DecompressionStream support are required.

**Teaching · limited** is optional for step-by-step expression models. Practice checks, comparison and reverse-pattern targets use this subset. They cannot validate arbitrary syntax. See the [audit](RUNTIME_AUDIT.md), [deployment](NATIVE.md) and [security boundaries](SECURITY.md).

## Engineering notes

- Vite, React and strict TypeScript. Lazy CodeMirror 6, course, curriculum and lab modules. Local Fraunces, Inter and JetBrains Mono, centralized CSS tokens (`src/design/tokens.css`), SVG and Web Animations.
- [Plan](V2_PLAN.md) · [Architecture](ARCHITECTURE.md) · [API](API.md) · [Verification](TESTING.md) · [Deployment](DEPLOYMENT.md) · [Roadmap](ROADMAP.md) · [Progress](PROGRESS.md)

## Teacher workspace

See [TEACHER_WORKSPACE.md](TEACHER_WORKSPACE.md) for the separate teacher dashboard, Firebase rules deployment, assessment workflow and test plan.
