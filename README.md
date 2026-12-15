# CodeLens V2

[Open Syntax in Action](https://noobtocoder.vercel.app/#/syntax/python) · [Learn Programming](https://noobtocoder.vercel.app/#/learn/python/0)

Follow your own program through the editor, the values it changes and the text it prints. The opening example is a **paused recording** produced by the local interpreter. Change the code, then choose Visualize to record again or Run for output only.

## Try it

Use Node 22.12+ and npm. Install with `npm ci` and start `npm run dev`. Open the URL Vite prints. Build with `npm run build` and preview with `npm run preview`. Alternatively `docker compose up --build web` serves the production build on http://localhost:8000. Serving public/ directly only exposes legacy assets.

- **Syntax in Action** at `/#/syntax/python` is a free editor. Click a line number to set a breakpoint. Ctrl or Command + Enter visualizes. Outside inputs, Space plays and pauses. Left and right arrows step. The two double-chevron controls jump between recorded passes. The overflow menu includes line, iteration and function navigation.
- Click a variable for its value history. Click printed text to return to the step that emitted it. Grid marks spaces and newline operations. Try the pattern presets and reverse challenge in Examples.
- **Learn Programming** at `/#/learn/python/0` provides 26 labs per language with prediction, replay, edits, assignments and transfer. Compare languages runs the original examples in separate workers. See [coverage](COVERAGE.md) for unfinished topics.
- Mobile layouts switch between code and trace by tab or horizontal swipe. The current line appears above the trace. Settings include editor size and reduced motion. The diagonal arrows toggle focus mode.
- **My learning** provides paths, 12 practice tasks, projects, comparisons, achievements, trace guidance, optional local AI, export and cloud accounts. Guest work stays on this device. Explicit cloud sync requires [Supabase configuration](CLOUD.md). Classic drafts are still available at /classic.html.

## Execution boundaries

Run and Visualize use a bounded educational interpreter for selected Python, Java, C++ and C syntax. This is not arbitrary native execution. Full language syntax, typing, object models and actual memory lifetimes are outside its scope. Out-of-subset programs can return diagnostics or differ from native behavior. See Settings for limits.

Optional Native run and Native trace require a separate, secured host. The latter uses CPython tracing, JDI or GDB in an isolated container. It samples source locations, with different semantics from the teaching engine. Native controls stay hidden without configuration. Review [native deployment](NATIVE.md) and [security](SECURITY.md) first.

## Engineering notes

- Vite, React and strict TypeScript. Lazy CodeMirror 6, course and comparison modules. Local DM Sans and JetBrains Mono, custom CSS, SVG and Web Animations.
- [Plan](V2_PLAN.md) · [Architecture](ARCHITECTURE.md) · [API](API.md) · [Verification](TESTING.md) · [Deployment](DEPLOYMENT.md) · [Roadmap](ROADMAP.md) · [Progress](PROGRESS.md)
