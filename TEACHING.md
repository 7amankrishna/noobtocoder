# Teaching compatibility matrix

Audit before changes, base 1769ce1. Historically public/app.js and the legacy studio used worker.js → engine.js; that Classic interface has now been removed. Comparisons and practice retain the shared worker and engine. config.js only selects optional services. The Vite workspace dispatches through runtime.ts, native.ts and useTrace.ts into Stage and Playback. The original worker implements its own lexer, precedence parser, expression interpreter and flat function frames with JS values. It has no lexical block scope, overload resolution, general member dispatch, custom object layout, exception handling, library loader or accurate native numeric model. Its 5,000 token, 512 cell, 40 frame, 2,000 event and 8 KiB stdout limits make it suitable for guided basics only. It remains available as Step model.

|Language|Previous failures|Teaching target|Known gaps|
|---|---|---|---|
|Python|Indent check per physical line, integer conversion, no imports, tuples or comprehensions|CPython WASI, real import resolver and sys.settrace|Extensions, threads, native OS access and third-party wheels are outside this build|
|Java|Only simple Main bodies, string methods and arrays, no Scanner or collections|Browser javac and TeaVM with preloaded standard input|Wasm GC browser required, partial class library and limited threading|
|C|Includes, scanf and printf treated as teaching shortcuts, no pointers or malloc|Clang WASI C11 with libc and math|32-bit ABI, no general debugger or guarantee for undefined behavior|
|C++|No generic types, STL, references or constructors|Clang WASI C++17 with libc++|No full desktop SDK or general exception unwinding|

Run and Visualize must not automatically send Teaching programs to a native endpoint. Only real runtime observations or explicitly labeled models belong on the timeline. Retain separate checks for the old sample suite, hosted runtime, and browser teaching paths.
