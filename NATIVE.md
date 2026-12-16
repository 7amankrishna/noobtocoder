# Optional native observers

This experimental service is for controlled private evaluation. The static site needs it for Java and detailed C/C++ debugging. Start with SECURITY.md and DEPLOYMENT.md. Do not expose a Docker daemon or the pilot API to the internet.

## Deployment topology

1. On a dedicated disposable Linux VM, install a patched Docker engine and register the gVisor runtime as runsc. Require appropriate isolation, rate limits, authentication, resource monitoring and cleanup outside the API. Keep other credentials and tenant services off this host.
2. Create the output-only image with `docker compose --profile build-only build worker`. Build the separate debugger image with `docker build -f server/Dockerfile.trace -t codelens-debug:local server`.
3. The host command `WEB_ORIGIN=http://localhost:8000 ENABLE_NATIVE_TRACE=1 python3 server/api.py` binds 127.0.0.1:8080. The origin must match the frontend exactly. Without the flag /trace is disabled. A health response alone does not establish debugger support.
4. Check each compiler and debugger on the actual sandbox runtime with closed fixtures and review limits, network isolation, CPU and memory enforcement and stuck-job cleanup. Never switch production to plain Docker, add host ptrace privileges or disable seccomp to make debugging work. Disable the native path if the runtime cannot support it.
5. After verification set VITE_EXECUTION_ORIGIN to the protected service base URL without a trailing slash and rebuild. For local testing use http://localhost:8080. An alternative is to set both window.RUN_API and window.TRACE_API in public/config.js to the same origin. With RUN_API alone and no Vite variable, Visualize shows output only. Each submission to the service requires confirmation. Keep the browser-only setup if you lack a secure host.

## What is observed

- CPython uses sys.settrace inside the job. Line events are before statements. Return, call and exception callbacks give additional observations. Small lists and tuples are expanded. Large values, containers and objects are summarized. Replacing stdout or disabling tracing can invalidate the recording. This is a teaching aid and cannot enforce integrity against the debuggee.
- C and C++ use GCC -O0 -g, then GDB with auto-loading disabled. Stops are debug-table locations in the main translation unit. Raw local storage can be uninitialized, optimized out or unavailable. Ampersand labels represent actual sampled addresses within this job only. Repeated locations are possible. A signal or unsupported debugger is surfaced as an error.
- Java uses javac -proc:none -g and a JDI observer with breakpoints on source locations in the submitted program. It captures visible locals and short arrays. Object IDs are JVM debugger references. The compiler discovers a public static void main(String[] args) entry point in a single source unit. JVM startup needs a functioning private loopback connection inside the network-disabled sandbox. Multi-threaded behavior is outside the supported model.
- Output is sampled at stops, including completion, so writes may appear at a later source location. Frames for GDB and JDI are matched by adjacent name and depth, which can merge consecutive same-name calls. End records preserve the last observed frame for inspection. No native expression animation is invented.

## Isolation and limits

Compiler and debugger both run in the disposable environment. The target and observer share one sandbox and filesystem, so target code can affect observer output. The frontend treats the stream as untrusted. The API caps bytes and the client bounds and validates rows before use. Diagnostic messages can include user-controlled text. Never use native observations for grading, access control or security decisions.

The Docker CI fixtures verify the adapters with repository examples only. They run with non-root users, no network, no capabilities, read-only root, temporary workspace and limits. A separate sandbox workflow tests runsc on a disposable CI VM. Neither test proves public multi-tenant isolation or verifies a production worker.

## Dependency policy

Only maintainers change image dependencies. For native pure Python modules or header-only C/C++ libraries, place reviewed files in server/vendor/python/ or server/vendor/headers/ with their licenses. Add each relative filename and its SHA-256 hex digest to server/vendor/lock.json and rebuild both images. The offline installer rejects unsupported names and mismatches. Add a fixture for each import. The initial lock is empty. Java uses only the JDK and browser builds use the pinned sysroots. JARs, wheels, native plugins and package installation requests are unsupported.
