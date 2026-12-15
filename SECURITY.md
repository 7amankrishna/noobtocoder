# Security boundaries

The browser interpreter treats submitted code as tokens. It has no dynamic JS evaluation, arbitrary host calls or filesystem interface. Each run starts a fresh worker. Limits include 16,000 source characters, 4,096 input characters, 5,000 tokens, 30,000 instruction checks, 2,000 snapshots, 3 million serialized trace characters, 40 frames, 512 cells per array, 8,192 output characters and a three-second watchdog. These are best-effort browser limits. Workers have no hard memory quota. Avoid sensitive code on shared devices. Browser storage is persistent.

## Native pilot only

Do not expose this prototype directly to the Internet. Use a dedicated disposable Linux VM with no secrets, no internal routes or metadata access, firewall egress filtering, patched Docker and runsc. Docker daemon control is privileged. The API must never share the frontend host or mount a Docker socket inside jobs. It requests non-root gVisor jobs with no network, read-only root, temporary storage, resource limits, dropped capabilities and no host binds. No fallback runtime. Compilers and submitted code run within the same disposable sandbox.

Origin checks are not authentication. The two-slot gate and per-peer 12/minute throttle are process-local. A reverse proxy needs its own authentication, TLS, connection, body, rate and tenant limits. Monitor latency, 429/503 rates, memory, job counts and cleanup failures. Client stop aborts the request, not necessarily the job. The API attempts cleanup on exit but host crashes or Docker failures can leave jobs behind. Require independent orphan cleanup and audit before any public access. No penetration or containment tests have been performed.
