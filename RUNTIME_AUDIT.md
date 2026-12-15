# Runtime audit and V3 implementation order

Baseline 00a064b. Main routes, lesson prediction, comparison, practice checks, legacy workspace and patterns previously shared the subset engine. The V2 native buttons were hidden behind blank window.RUN_API and TRACE_API values. Docker observer fixtures already existed. They are not proof of an available execution service.

## Why a valid file fails

- public/worker.js imports public/engine.js. Its line tokenizer assumes increased indentation requires a colon and adds statement terminators on physical newlines. Multiline delimiters, richer comments, escaping and continuations break this premise. The parser handles a small expression grammar, simple declarations, selected calls and fixed control-flow forms. It neither imports modules nor consults a compiler.
- Python literals beyond scalar/list forms, comprehensions, tuple unpacking, dicts, decorators, arbitrary method dispatch, generators, modules, exceptions and classes are outside the grammar. Python semantics for negative division, comparisons, truth, strings, aliases and list methods are incomplete.
- The Java wrapper looks for a class and selected initialized types. Imports, packages, general object construction, generics, most methods, Scanner, library classes and exception handling require a JVM. Java arrays, strings and static calls are special cases.
- C/C++ support is restricted to recognized includes, declarations, arithmetic, integer input, limited printf/streams and braced statements. There is no preprocessing, linking, pointer model, native layout, structs, templates, STL or real lifetime management.
- All four share JavaScript numbers, simplified division, equality, type filtering, array storage, default function scope and budget checks. This both rejects valid programs and accepts invalid ones. Ratings or passing examples cannot establish syntax correctness.
- public/app.js is now classic only. src/useTrace.ts and src/main.tsx choose the V2 primary path. The API uses isolated runsc jobs. The old C compile omitted libm, Java assumed Main, output and diagnostics were merged, and trace failures could discard usable output.

## Order

1. Make explicit adapters own runtime selection, build flags, dependencies, capability metadata and diagnostic contracts. Use identical compile settings for Run and Visualize.
2. Keep execution in network-disabled disposable sandboxes. Evaluate browser WASI runtimes for a usable deployment without server credentials. No arbitrary code in Vercel handlers. Do not replace a missing service with the teaching interpreter.
3. Preserve original output, source context, observed state changes and partial traces. Keep educational expression playback explicit.
4. Exercise libraries and algorithms in real runtimes, compare reference output, verify production controls, and document any unprovisioned services.
