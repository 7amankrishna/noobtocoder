# Phase 3 additions

The program payload accepts an optional files map, for example `{"language":"python","source":"from calc import answer\\nprint(answer())","input":"","files":{"calc.py":"def answer(): return 42"}}`. Up to six helper files, with ASCII names beginning with a letter, a stem of 39 characters or fewer, no directories and no main.*. Use .py, .java, .h or .hpp for Python, Java, C or C++ respectively. C and C++ support header inclusion, not separate translation units. Only the entry file offers reliable line navigation. Use Runtime mode. A previously deployed worker must be upgraded before sending multi-file requests.

Profiles now include room IDs and saved projects can carry the same files map. See ARCHITECTURE.md for Firestore paths. Assignment cases consist of one to six objects with input and output strings. They compare stdout exactly including final newlines.

# V3 execution contract

src/runtime.ts accepts a Program {language,source,input}, an operation (run or trace), an engine, a cancellation signal and a progress callback. Browser jobs return {output,stderr,error,exitCode,writes?} after optional phase messages. Workers are terminated after each result or abort. src/native.ts normalizes observations to Recording {events,output,error,diagnostics?,notice?}. A step with sourceLine 0 is an unattributed write. Never highlight a line for it.

GET /health returns alive, trace_enabled and adapters keyed by language. Each adapter describes the image runtime, file, observer, dependency policy, examples and possible capabilities. Health is configuration information only.

POST /run or /trace requires the configured Origin, application/json and {language,source,input?}. Maximum request 32768 bytes, source 16000 UTF-8 bytes and input 4096 bytes. HTTP 200 includes {runtime,output,error,stderr,exitCode}. Check error even on 200. Invalid requests use 400, blocked origins or routes 403, throttling 429 and unavailable infrastructure may return 503.

For /trace, output transports JSON rows as described below. An optional sixth element carries loops, previousLine and from. A frame may append reference IDs and type names after its invocation ID. Python also emits iteration and output events. Metadata and stdout are untrusted. Historical contracts below apply to their respective adapters.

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
