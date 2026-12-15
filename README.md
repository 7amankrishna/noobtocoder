# CodeLens • noobtocoder

An experimental visual programming lab. Open Syntax in Action, choose Variables & arithmetic, and click Next. Follow the reads, calculation and assignment. Change a value, then Visualize again.

## Start locally

From the repository root run `python3 -m http.server 8000 --directory public --bind 127.0.0.1` or `docker compose up --build web`. Open http://localhost:8000. The worker needs HTTP or HTTPS. No account, API key or build step required. Run `node tests/engine.cjs` with Node 20+.

## Phase 2 · My learning

Open **My learning** in the header.

- Path uses your chosen goal and previous attempts to suggest a lesson, related exercise or retry. Complete lessons using the button in Learn. Seven badges track milestones.
- Practice includes 12 tasks in Python, Java, C++ and C teaching modes. Write the function body, check several cases and visualize the first one. Switch languages in the main editor.
- Projects saves up to 20 named copies of code and input. Open a copy, edit it and save a new copy to keep both versions. Compare highlights inserted and removed lines against a saved copy, the original example or pasted text.
- Tutor explains the selected trace event and offers rule-based suggestions. Compatible browsers can answer questions using an on-device model after you choose Ask tutor. Model availability varies by device and may require a download. Review AI answers before following them.
- Account exports or restores a workspace. Optional Supabase sign-in and cloud saving require [cloud setup](CLOUD.md). Guests keep progress on the current device. Signed-in changes need an explicit Save to cloud before closing the tab.

## What runs

Run and Visualize use a bounded educational interpreter in a browser worker. Python, Java, C++ and C selectors choose syntax adapters. This is a subset with shared semantics. Native compilers are available only via an optional experimental service described in DEPLOYMENT.md. Native runs provide output only.

- Use initialized integers, simple strings, comparisons, conditions, loops, named functions, recursion and arrays. Use braces for non-Python control flow. Use separate declarations and explicit array sizes in C and C++. Python blocks require indentation and new lines.
- Python supports input, int, range, len, chr, str, append, pop and print including end. C accepts a single integer scanf into an existing variable. C++ accepts cin into one existing integer. Java Scanner requires native Run.
- The interpreter uses JS numbers and function scopes. It lacks native overflow, type checking, block lifetime, complete operator semantics and precise diagnostics. Avoid floats, mixed types, chained comparisons, alias comparisons, overloading, imports, arbitrary library calls, classes beyond the Java wrapper, pointers, and other syntax outside the examples. Invalid native code may be accepted. Unsupported programs may diverge from the real language.
- Memory displays logical frame values. The indexed list uses data, next, head and -1 for null. Tree links use data, left and right. These are teaching conventions. No physical addresses or inferred heap objects.
- Local drafts are per example and language. Use a private device for personal work. Breakpoints pause recorded playback. Next steps into calls. Each print contributes its actual output delta. Multi-character output appears together.

See [architecture](ARCHITECTURE.md), [protocol](API.md), [security](SECURITY.md), [testing](TESTING.md), [deployment](DEPLOYMENT.md), [progress](PROGRESS.md) and [roadmap](ROADMAP.md).
