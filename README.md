# CodeLens V3

[Desktop guide](DESKTOP.md) · [Classroom setup](MOBILE.md)

[Open Syntax in Action](https://noobtocoder.vercel.app/#/syntax/python) · [Learn Programming](https://noobtocoder.vercel.app/#/learn/python/0)

Follow your own program through the editor, the values it changes and the text it prints. Choose **Python → Examples → Dijkstra · heapq** and press **Visualize**. Jump to the end for the shortest distances, then use Previous iteration to inspect `dist`. Change the B → D weight from 5 to 1. The distance to D drops from 8 to 4.

## Try it

Use Node 22.12+, npm and Python 3.11+ with build-time access to GitHub. Install with `npm ci` and start `npm run dev`. Open the URL Vite prints. Build with `npm run build` and preview with `npm run preview`. Alternatively `docker compose up --build web` serves the production build on http://localhost:8000. Serving public/ directly only exposes legacy assets.

- **Syntax in Action** at `/#/syntax/python` is a free editor. Click a line number to set a breakpoint. Ctrl or Command + Enter visualizes. Outside inputs, Space plays and pauses. Left and right arrows step. The two double-chevron controls jump between recorded passes. The overflow menu includes line, iteration and function navigation.
- Click a variable for its value history. Click printed text to return to the step that emitted it. Grid marks spaces and newline operations. Try the pattern presets and reverse challenge in Examples.
- **Learn Programming** at `/#/learn/python/0` provides 26 labs per language with prediction, replay, edits, assignments and transfer. Compare languages runs the original examples in separate workers. See [coverage](COVERAGE.md) for unfinished topics.
- Mobile layouts switch between code and trace by tab or horizontal swipe. The current line appears above the trace. Settings include editor size and reduced motion. The diagonal arrows toggle focus mode.
- **My learning** provides paths, 12 practice tasks, projects, comparisons, achievements, trace guidance, optional local AI, export and cloud accounts. Guest work stays on this device. Choose Path for 49 programs per language in seven stages, including 16 specialist examples and seven editable function checkpoints with three cases each. Use + File in Syntax in Action for Python modules, Java helper classes, C headers and C++ headers. [Firebase setup](CLOUD.md) enables account sync and Classroom. Classic drafts are still available at /classic.html.

## Execution boundaries

Run and Visualize default to real runtimes. Both use the same local toolchain unless a host is configured. There is no automatic fallback to the teaching interpreter.

| Language | Static site | Configured isolated service |
| --- | --- | --- |
| Python | CPython 3.13 WASI, line and frame snapshots, loop passes, text output | CPython 3.11 with the same observer |
| Java | Browser javac and TeaVM with WebAssembly GC | OpenJDK 17, javac and JDI |
| C | Clang C11 WASI, output writes only | GCC 12 C17 and GDB |
| C++ | Clang C++17 WASI, output writes only | G++ 12 C++20 and GDB |

WASI targets a 32-bit sandbox. Standard library coverage differs from Linux, particularly OS services, threads, extensions and C++ exceptions. No live package installs. Buffered output may arrive in one write. Each first run downloads its toolchain. Tracing focuses on the entry file. Modern WebAssembly and DecompressionStream support are required.

**Teaching · limited** is optional for step-by-step expression models. Classic, practice checks, comparison and reverse-pattern targets use this subset. They cannot validate arbitrary syntax. See the [audit](RUNTIME_AUDIT.md), [deployment](NATIVE.md) and [security boundaries](SECURITY.md).

## Engineering notes

- Vite, React and strict TypeScript. Lazy CodeMirror 6, course and comparison modules. Local DM Sans and JetBrains Mono, custom CSS, SVG and Web Animations.
- [Plan](V2_PLAN.md) · [Architecture](ARCHITECTURE.md) · [API](API.md) · [Verification](TESTING.md) · [Deployment](DEPLOYMENT.md) · [Roadmap](ROADMAP.md) · [Progress](PROGRESS.md)
