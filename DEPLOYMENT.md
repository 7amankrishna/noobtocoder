# Deployment runbook

## Frontend

Import 7amankrishna/noobtocoder into Vercel with framework Vite, repository root, Node 22.12 or newer and Python 3.11+, npm run build and dist as output directory. vercel.json sets static output and response headers. The prebuild script fetches pinned CPython and LLVM artifacts and checks SHA-256 before generating public/runtimes. A failed checksum blocks the build. Leave public/config.js empty of credentials. Run the Public runtime verification workflow after Vercel promotes a static build. It expects the unconfigured Java state. For a hosted deployment use the sandbox workflow and verify the protected endpoint separately.

## Optional native pilot

Read SECURITY.md first. On a dedicated test host with Python 3.11+, Docker Compose and gVisor registered as runsc:

1. Build with `docker compose --profile build-only build worker`. The Compose service is for image building. The host API starts disposable jobs individually.
2. Set WEB_ORIGIN to the exact frontend origin without a trailing slash, default http://localhost:8000, or http://localhost:5173 when running Vite on localhost. Start `python3 server/api.py` on the host. It binds loopback port 8080. There is no need to give a web container access to the Docker socket.
3. Check `curl http://127.0.0.1:8080/health`. This checks API liveness only. Run tests/native.py on the same machine against a disposable pilot.
4. For private local testing set window.RUN_API in public/config.js to http://localhost:8080 and reload. For a remote pilot use a protected HTTPS endpoint behind a gateway after the security review. Never put credentials in the JS file. Native C/C++ need a main function. Java needs a public static main entry point. Reject deployment if any required limit is missing.

For full tracing build the debugger image, enable ENABLE_NATIVE_TRACE=1 and set VITE_EXECUTION_ORIGIN as described in NATIVE.md. The optional native service has not been deployed or verified on a production host. See [native observer setup](NATIVE.md).

## Firebase

The guest studio is part of the static output. Optional cloud features require [CLOUD.md](CLOUD.md). Deploying the website does not provision Firebase or publish its Firestore rules. Serve over HTTPS for supported browser AI features.
