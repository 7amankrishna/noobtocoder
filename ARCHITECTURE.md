# Phase 3 application

The Vite app mounts the roadmap and classroom in a separate React root inside My learning. Both are lazy chunks. The roadmap combines course.ts with labs.json and stores stable IDs independent of visual ordering. The editor and grading flows call the same runtime selector. A room owner authors visible tests. Student-side results are advisory. A teacher can rerun the submitted source before scoring. The board subscribes to the latest published revision while open. Switches between rooms or tabs release the listener.

Firebase Auth uses an in-memory session. Firestore stores profiles/{uid}, rooms/{id}, rooms/{id}/members/{uid}, rooms/{id}/tasks/{task}, its answers/{uid} and reviews/{uid}, and rooms/{id}/board/shared. Versioned documents use JSON body strings with integer revisions. Transactions check the expected version. Queries are scoped to a known room and the teacher alone can enumerate answers or the roster. Read [CLOUD.md](CLOUD.md) before use.

# Runtime architecture

The editor calls useTrace → submit → either a single-use WASI worker, the configured HTTP host or the explicitly selected teaching worker. Native compilation happens only inside a disposable job. server/adapters.py supplies the toolchain manifest. Python shares server/tracing/pytrace.py between both targets. JDI and GDB are server-only. Browser Clang links against a WASI sysroot with compiler builtins and libc++.

Recordings are immutable during playback. The adapter validates rows and computes changes across adjacent snapshots. An index of output offsets and loop passes supports backward navigation without running code again. Python infers passes from observed header-to-body transitions using AST locations. Single-line loops, generators, concurrent execution, multi-statement lines and direct descriptor writes can lose detail. Complex expressions are not re-evaluated. After 480 observations or a 320,000-character soft budget, Python stops collecting snapshots and attempts to retain final output. References identify objects during one execution only. A summarized value is not a full heap dump.

Build provenance is in scripts/runtime_assets.py. Browser artifacts derive from [CPython WASI](https://github.com/brettcannon/cpython-wasi-build/releases/tag/v3.13.17) and [Runno toolchains](https://github.com/taybenlor/runno/tree/af05728f02d907210d28587b4c32a306e79e312e/langs) with LLVM, libc++ and WASI libraries. The browser uses @bjorn3/browser_wasi_shim. The Python license is emitted alongside the packs.

## Earlier design notes

# CodeLens V2 architecture

The [initial plan](V2_PLAN.md) records the audit. V2 uses hash-based routes inside a static Vite build, with no source code in the URL. The app keeps the Python, C, C++ and Java source and course drafts in separate keys. Profile data is local for guests and kept in memory in authenticated sessions. The V1 learning studio uses a compatibility bridge with explicit editor and navigation callbacks.

|Layer|Responsibility|
|---|---|
|src/main.tsx and Editor.tsx|Routes, draft selection, keyboard and touch controls, CodeMirror language support, viewport and decorations|
|src/course.ts, Learn.tsx, Compare.tsx|Generated examples, language-specific notes, prediction check, lab tasks and four independent runs|
|public/engine.js and worker.js|Parser, evaluator, bounded trace collection and immutable frame snapshots|
|src/native.ts|Untrusted observation validation and translation from separate optional services|
|src/useTrace.ts and model.ts|Worker lifecycle, cancellation, playback, index of pass boundaries, print offsets and frame navigation|
|src/Stage.tsx and Playback.tsx|Keyed variables, expression and grid views, SVG graph, origin links, value history and timeline|
|public/study.js, learning.js and cloud.js|Shared learning path, local and cloud data, projects, grading and compatibility helpers|
|server|Loopback pilot API and isolated jobs, with separate Run and observer images|

The trace cursor denotes the number of consumed events. Zero is empty. The editor follows the selected event. Output offsets and print counts are computed once per recording. Backward navigation only changes the cursor. A single range input replaces per-step DOM markers. Frame copies remain bounded full snapshots. Large traces are not streamed or virtualized end to end. The main thread receives a complete recording. React owns timeouts and cancels workers and animation overlays when inputs change.

## Historical decisions

# CodeLens • Phase 1 design

## Decision and sequence
1. Lock the trace protocol and supported syntax. Validate independently with arithmetic, branches, recursive frames, mutable arrays, input and failure fixtures.
2. Build a static workspace and a disposable Web Worker. Parse text into bounded instructions and expressions. Interpret these directly, with a fresh scope per invocation. Never evaluate source as JavaScript. Share the evaluator between Python indentation and three brace-based front ends.
3. Render snapshots, output deltas, active source and explanations from the same cursor. Use CSS motion and indexed DOM cells, plus conceptual node views. Breakpoints pause playback. Keep drafts and lesson progress on device.
4. Add pattern generators and graded experiments. Test mobile and desktop playback, limits and isolation.
5. Separate opt-in native Run service on a dedicated Linux worker host. Bound requests, concurrency, output and time. Require gVisor on every job. Validate against real toolchains before public rollout.

## Feasibility and tradeoffs
The browser interpreter gives exact operations within its own teaching semantics. It cannot attest to CPython, JVM or machine state. Native Run is output only. CPython sys.settrace reports lines before execution so an adapter must capture subsequent changes and returns. JDI needs debug local tables and suspended frames. GDB stepping with -O0 -g can still combine operations per source line. All three require isolated toolchain tests and explicit availability flags before exposing native traces. Avoid guessing missing state.

A static site on Vercel keeps student code local by default. Next.js, Monaco, React Flow and a server state store add build and mobile costs for a single client-only view. Start with native modules or scripts, a textarea overlay, CSS and worker messages. Reconsider Monaco for desktop language services. No database or third-party analytics. Later move jobs behind a bounded queue with per-tenant quotas, stream chunks for long sessions and add PostgreSQL only for account-owned projects.

## Trust boundaries
Browser drafts stay on device unless the learner explicitly requests native execution. Worker messages are data. Render source and output as text. Native host must be disposable, isolated from secrets and internal services. Never mount host directories in jobs. See SECURITY.md before enabling.

## Phase 2

study.js holds the challenge definitions, test harness generators, recommendation rules, badge predicates, line diff and source checks. learning.js keeps guest storage separate from signed-in memory. The current React workspace binds learning state to the editor and trace; the old studio dialog was retired. cloud.js communicates with optional Supabase Auth and PostgREST. Save operations use revision checks to prevent silent replacement of stale copies.

The line comparison computes a longest common subsequence with a 500,000 line-pair cap. Challenges execute in isolated browser workers with per-case timeouts. On-device tutoring is an optional browser capability with a bounded prompt. Deterministic suggestions and the rest of the guest studio work without the model.
