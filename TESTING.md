# Verification

The engine and sample definitions were evaluated in a V8 isolate with the exact test body shipped in tests/engine.cjs. 438 assertions passed. Coverage includes 84 default combinations, pattern bounds, stdout reconstruction, step order, source locations, recursive depth, earlier array snapshots, five independent programs, invalid indices, recursion and loop limits, and session reset. This checks the teaching VM only.

To reproduce from repository root use Node 20+ and `node tests/engine.cjs`. The Node wrapper itself has not been executed here.

Browser checks pending. Start the web server in README, install @playwright/test locally with npm install --no-save @playwright/test, run npx playwright install chromium, then npx playwright test tests/workspace.spec.js. Check keyboard focus, touch navigation, dark mode, breakpoints, assignment changes, input errors and draft restoration manually.

Native verification pending. On a configured disposable VM run python3 tests/native.py. Inspect effective runtime, uid, mounts, resource controls, isolation between concurrent sessions and cleanup after timeouts separately. Test the deployed URL before claiming release.
