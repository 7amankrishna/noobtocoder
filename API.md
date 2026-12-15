# Protocol v1
Send {language,source,input,mode} to worker.js. language is python, java, cpp or c. mode is trace or run. Response {events,output,error,capabilities}. Each event contains step (1-based), language, sourceLine (1-based), eventType, explanation, stackFrames (oldest first, each with name and vars), stdoutDelta and optional variable or access metadata. Frames are independent snapshots. Compare adjacent values for changes. Concatenate deltas through the cursor to recover output. Step zero is empty. Abort by terminating the worker. Errors preserve earlier events. Run skips recording.

The optional native endpoint accepts POST /run with the same language, source and input fields, returning JSON {output,error}. GET /health reports liveness. Native output is never mixed with teaching snapshots.

## Phase 2

The account adapter talks directly to a configured Supabase project. POST /auth/v1/otp requests a sign-in email. POST /auth/v1/verify exchanges the code for an in-memory session. POST /auth/v1/logout?scope=local ends the current session. REST requests carry a publishable key and a user bearer token. GET /rest/v1/learning_spaces loads the user's row. POST creates revision 1. PATCH filters by owner and expected revision. A zero-row result means the version was stale or access changed.

The workspace payload contains goal, completed lesson indices, solved task indices, attempts keyed by task index, and projects with name, language, source, input and time. IDs are positional. Preserve order or migrate saved data when changing the catalog. Export and restore use the same payload.

Practice sends generated solve(n) harnesses to fresh workers in Run mode, one per input. Normalized trimmed text is compared with expected output. No learner code is sent to the authentication provider during grading.

## V2 events and native transport

The teaching worker extends the existing contract with loops (outermost to innermost), frame IDs, operation operands/results, optional from and outcome, and skipped top-level statement lines. Each loop activation has an id, frame, header line, an optional counter and a one-based iteration inside the body. loopStart, iteration, iterationEnd and loopEnd delineate normal passes. Early exit and return may truncate these boundaries. A direct print can have a from name. Arbitrary expressions do not imply an origin variable.

POST /trace uses the same origin, size and request shape as /run. It is disabled unless ENABLE_NATIVE_TRACE=1. The response is JSON with output and error strings. For successful observer invocation, output contains newline-delimited JSON arrays of [line, frames, stdoutDelta, eventType, explanation]. Each frame is [functionName, locals, optionalInvocationId]. Native observer events are line, call, return, exception, error and end. The TypeScript adapter validates and normalizes this stream to Step[]. An observer error may end a partial recording. A compilation or host failure can instead produce plain diagnostics. Never execute response contents.

Workspace payloads now also carry an optional mastery array with language-specific lesson keys. The first eleven tasks feed the existing concept-level progress route. The remaining labs have separate completion marks.
