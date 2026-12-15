# Verification

[GitHub Actions run 49586924479](https://github.com/7amankrishna/noobtocoder/actions/runs/49586924479) passed for the Phase 2 implementation.

- 438 interpreter assertions cover examples, outputs, traces, recursive frames, custom code, limits and errors.
- 483 learning assertions cover the 12 exercises in all four teaching modes, failures, path selection, achievements, line comparison, data validation, guest separation and simulated cloud conflicts.
- Five Playwright tests in Chrome cover the editor and student journey at 390 and 1366 pixel widths, plus an account flow with intercepted HTTP requests. They do not verify delivery of a real email or physical mobile device behavior.
- A disposable PostgreSQL instance applied the migration with test auth roles and a stand-in auth.uid function. Ownership checks included anonymous permissions, owner updates and denied cross-user reads, updates and forged inserts.

## Reproduce

Run Node 22 from the repository root.

```sh
node tests/engine.cjs
node tests/learning.cjs
npm install --no-save --ignore-scripts @playwright/test@1.56.1
npx playwright install chromium
```

Start the static server from README in a separate terminal. Run `npx playwright test tests/ --workers=1`. CI uses its installed Chrome. The permissions job is for disposable databases only. It creates database roles and an auth schema that conflict with a real service.

## Open verification

Test actual email OTP, cloud workspace sync across devices and quotas with a configured pilot. Check on-device model download and answer quality on a supported browser. Review keyboard navigation, reduced motion, touch controls and physical mobile layouts. No live deployment is confirmed.

Native verification remains pending. On a configured disposable VM run python3 tests/native.py. Inspect effective runtime, uid, mounts, resource controls, isolation between concurrent sessions and cleanup after timeouts separately.
