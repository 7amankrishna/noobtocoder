# Phase 3 verification

- [Curriculum output](https://github.com/7amankrishna/noobtocoder/actions/runs/49706873913) validates the 64 specialist examples and 84 input cases for 28 function exercises in Linux containers. No claims of full library parity across WASI and Linux.
- [Multi-file examples](https://github.com/7amankrishna/noobtocoder/actions/runs/49705393688) verify execution and tracing with a helper file in each language.
- [Classroom integration](https://github.com/7amankrishna/noobtocoder/actions/runs/49706474639) uses the Auth and Firestore emulators. It checks ownership and cross-student access, teacher review, board updates, revision conflicts and cloud save/reload using isolated browser sessions.
- Run tests/roadmap.spec.js in Playwright for 390px and 1366px layouts, progress restoration, checkpoint mismatches and browser helper imports. See .github/workflows/public-runtime.yml for the production smoke command.

# V3 verification

- [Production browser tests](https://github.com/7amankrishna/noobtocoder/actions/runs/49701110002) exercise the deployed Vercel origin. The Python Dijkstra test changes a weight and verifies the new distance and the dictionary during a previous iteration. Browser C/C++ traces assert output-only capability.
- [End-to-end hosted mode](https://github.com/7amankrishna/noobtocoder/actions/runs/49701110081) connects Chromium to Vite and the loopback gVisor API, with Run and Visualize verified for Python, Java, C and C++. [Native comparison](https://github.com/7amankrishna/noobtocoder/actions/runs/49701110037) verifies 144 stdout cases.
- [Container observers](https://github.com/7amankrishna/noobtocoder/actions/runs/49701109981) compare eight checked-in examples between ordinary and traced execution, including diagnostic fixtures for all four languages.
- [gVisor HTTP verification](https://github.com/7amankrishna/noobtocoder/actions/runs/49700858402) exercises five fixture pairs. Use tests/sandbox_api.py against a fresh loopback service with both images installed and ENABLE_NATIVE_TRACE=1. Restart the test service between suites to reset the small local rate bucket.
- [Build, regression and database checks](https://github.com/7amankrishna/noobtocoder/actions/runs/49701110127) include the legacy interpreter suites. Test the browser locally using npm ci, npm run build, python3 -m http.server 8000 --directory dist --bind 127.0.0.1 and npx playwright test tests/runtime.spec.js. Install Playwright Chromium first. Public site checks use LENS_TEST_URL=https://noobtocoder.vercel.app/ with the same spec.

Do not submit user code to CI. Fixtures check representative functionality and do not establish security certification, universal syntax coverage or production server availability.

# Verification

## V2 evidence

- [Build, learning, editor and database jobs](https://github.com/7amankrishna/noobtocoder/actions/runs/49593667472). TypeScript and Vite build, 438 existing engine checks, 483 learning checks, additional loop metadata tests and 14 Playwright tests. The PostgreSQL job checks ownership with disposable roles and a stand-in auth.uid.
- [Native comparison](https://github.com/7amankrishna/noobtocoder/actions/runs/49593308311). Stdout matched for 144 fixtures, comprising 26 lesson examples and ten pattern presets in each of Python, Java, C and C++. Only these cases establish parity.
- [Isolated debugger fixtures](https://github.com/7amankrishna/noobtocoder/actions/runs/49592854685). A separate function-and-print program in each language produced frame data, argument n=7, answer=14 and matching output through CPython, OpenJDK JDI, GDB C and GDB C++. The observer image ran in locked-down Docker with repository fixtures, outside the unverified gVisor deployment path.
- [Live verification](https://github.com/7amankrishna/noobtocoder/actions/runs/49594078501). Chrome opened https://noobtocoder.vercel.app, ran the initial program and checked its output, then opened Learn.
- Desktop 1366 × 850 and mobile 390 × 844 screenshots were visually inspected. A misaligned line-number gutter was corrected and an automated position assertion added. Mobile trace view displays the active source instruction. Only desktop Chrome with resized viewports was used.
- A 1,203-event trace was scrubbed to 30 positions. In the above browser run the median wait across two animation frames per jump was 33.3 ms and the second-slowest sample was 33.6 ms. This is an end-to-end CI measurement with frame scheduling overhead, not an FPS guarantee. Large-device and low-memory profiling remain open.

## Run locally

Use Node 22.12 or newer. Run `npm ci`, `npm test`, `npm run build`, then `npx playwright install chromium`. Serve `dist` with `python3 -m http.server 8000 --directory dist --bind 127.0.0.1`. In another terminal run `npx playwright test tests/ --workers=1`. CI uses its installed Chrome.

For native output comparison use `docker build -t lens-fixtures server` and `node tests/runtime.cjs`. For the debugger fixture image see the command in NATIVE.md, then run `python3 tests/debuggers.py`. These tests take closed examples from the repository. Never repurpose the test harnesses for public submissions. The database test creates disposable roles and must never be applied to a live project.

## Outstanding validation

Email and cloud endpoints are mocked in browser tests. Live Supabase delivery, browser AI quality, gVisor compatibility, service hardening, real phones, screen readers and public multi-user load remain unverified. See COVERAGE.md.
