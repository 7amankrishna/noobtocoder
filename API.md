# Protocol v1
Send {language,source,input,mode} to worker.js. language is python, java, cpp or c. mode is trace or run. Response {events,output,error,capabilities}. Each event contains step (1-based), language, sourceLine (1-based), eventType, explanation, stackFrames (oldest first, each with name and vars), stdoutDelta and optional variable or access metadata. Frames are independent snapshots. Compare adjacent values for changes. Concatenate deltas through the cursor to recover output. Step zero is empty. Abort by terminating the worker. Errors preserve earlier events. Run skips recording.

The optional native endpoint accepts POST /run with the same language, source and input fields, returning JSON {output,error}. GET /health reports liveness. Native output is never mixed with teaching snapshots.

## Phase 2

The account adapter talks directly to a configured Supabase project. POST /auth/v1/otp requests a sign-in email. POST /auth/v1/verify exchanges the code for an in-memory session. POST /auth/v1/logout?scope=local ends the current session. REST requests carry a publishable key and a user bearer token. GET /rest/v1/learning_spaces loads the user's row. POST creates revision 1. PATCH filters by owner and expected revision. A zero-row result means the version was stale or access changed.

The workspace payload contains goal, completed lesson indices, solved task indices, attempts keyed by task index, and projects with name, language, source, input and time. IDs are positional. Preserve order or migrate saved data when changing the catalog. Export and restore use the same payload.

Practice sends generated solve(n) harnesses to fresh workers in Run mode, one per input. Normalized trimmed text is compared with expected output. No learner code is sent to the authentication provider during grading.
