# Phase 3 boundaries

Read [Firebase setup](CLOUD.md). The classroom is designed for small invited groups, with self-service room creation and no institution-level teacher verification. Codes are private invitations. No automatic program execution on opening a shared file. Shared code and checks are untrusted. Students cannot write reviews. Test outputs and self-marked progress are not credentials. Limit sharing to nonsensitive programs. The rules do not include automatic deletion, revocation workflows, quota protection or school identity checks.

Helpers are limited to six flat filenames with language-specific extensions. The total source budget remains 16,000 bytes and HTTP jobs also have the request envelope limit. Modules run inside the same disposable environment as the entry point. The browser exposes no host directory. Use only controlled fixtures in CI.

# Security boundaries

## Browser runtime

Only the trusted worker fetches same-origin runtime packs. WebAssembly guests receive a private WASI filesystem, standard streams and no network import or host filesystem. Guest writes to ordinary files are blocked. Compilation uses an ephemeral writable tree. Each submission gets a new worker. Limits are 16,000 source and 4,096 input UTF-16 units, 45 seconds loading, 18 seconds compiling, 5 seconds running, 128 MiB guest linear memory and 256 MiB per compiler module. Regular output and diagnostics each have a 16 KiB limit. The trace transport allows 450 KiB. Browser memory outside linear memory, including compiler files and decoding buffers, is not hard-limited. Resource-heavy submissions can still exhaust a tab. Browser timers can be throttled. Never treat browser execution as a trusted grader.

## Teaching mode

The browser interpreter treats submitted code as tokens. It has no dynamic JS evaluation, arbitrary host calls or filesystem interface. Each run starts a fresh worker. Limits include 16,000 source characters, 4,096 input characters, 5,000 tokens, 30,000 instruction checks, 2,000 snapshots, 3 million serialized trace characters, 40 frames, 512 cells per array, 8,192 output characters and a three-second watchdog. These are best-effort browser limits. Workers have no hard memory quota. Avoid sensitive code on shared devices. Browser storage is persistent.

## Native pilot only

Do not expose this prototype directly to the Internet. Use a dedicated disposable Linux VM with no secrets, no internal routes or metadata access, firewall egress filtering, patched Docker and runsc. Docker daemon control is privileged. The API must never share the frontend host or mount a Docker socket inside jobs. It requests non-root gVisor jobs with no network, read-only root, temporary storage, resource limits, dropped capabilities and no host binds. No fallback runtime. Compilers and submitted code run within the same disposable sandbox.

Origin checks are not authentication. The two-slot gate and per-peer 12/minute throttle are process-local. A reverse proxy needs its own authentication, TLS, connection, body, rate and tenant limits. Monitor latency, 429/503 rates, memory, job counts and cleanup failures. Client stop aborts the request, not necessarily the job. The API attempts cleanup on exit but host crashes or Docker failures can leave jobs behind. Require independent orphan cleanup and audit before any public access. No penetration or containment tests have been performed.

## Phase 2 trust boundaries

Use publishable browser keys only. Keep the SQL policies in force. The server restricts each row to its authenticated owner. Learners control the contents of their own progress. Never use these results for credentials or formal assessments. Restrict connect-src to the exact deployment origins before public launch. Email rate limits, provider quotas and retention policies must be configured through your Supabase project.

Account tokens live in memory and guest storage is separate. Any same-origin script could read the open session, so avoid untrusted scripts. Project copies, exported JSON and trace context can include sensitive input. The AI pathway uses the browser LanguageModel API only, displays output as text and never executes a model suggestion. Treat responses as untrusted. See CLOUD.md.

## V2 observer isolation

The extra debugger image is opt-in. See [NATIVE.md](NATIVE.md). The API sends each complete job to a new runsc container, with no host mounts. The API never imports a submitted program. Native observer code may invoke the submitted program only inside the job image. Never run its scripts directly on a development host. Do not use Docker's default runtime for untrusted submissions. The closed CI fixtures exercise tool compatibility, not the security posture of a deployed service.

V2 introduces a client-side input boundary in src/native.ts. It validates row counts, lengths, JSON types and shape, but cannot establish that user code did not interfere with its own observer. Content Security Policy on Vercel still permits HTTPS for optional user-configured services. Restrict it to configured hosts in a production deployment.
