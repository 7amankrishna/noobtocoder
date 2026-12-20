# CodeLook Expansion Report — Phase 2+

_Master-prompt deliverable · Branch `arena/da421650-noobtocoder` · 2026-12-20_

Companion documents: [CURRICULUM_AUDIT.md](CURRICULUM_AUDIT.md) (the pre-build gap
analysis), [CODELOOK.md](CODELOOK.md) (product/engine reference, updated).

---

## 1. Coverage report (before → after)

### Curriculum

| Language | Topics | Exercises | Placement | New topics added |
| --- | --- | --- | --- | --- |
| Python | 6 → **10** | 35 → **69** | 10 → **12** | `strings-and-text` · `functions-and-comprehensions` · `files-and-exceptions` · `classes-and-objects` |
| C | 6 → **10** | 25 → **58** | 10 → **12** | `characters-and-strings` · `logic-and-switch` · `sorting-and-searching` · `dynamic-memory` |
| C++ | 6 → **10** | 22 → **57** | 10 → **12** | `strings-and-cin` · `boolean-expressions` · `recursion-and-tracing` · `vectors-and-arrays` |
| Java | 6 → **10** | 24 → **62** | 10 → **12** | `scanner-and-formatting` · `input-validation` · `methods-and-recursion` · `inheritance-and-polymorphism` |
| **Total** | **24 → 40** | **106 → 246** | **40 → 48** | **16 new topics, 140 new exercises, 8 new placement questions** |

### Stage (topic) distribution after expansion

| Stage | C | C++ | Java | Python |
| --- | --- | --- | --- | --- |
| foundation | 2 | 2 | 2 | 2 |
| logical | 2 | 2 | 2 | 1 |
| solving | 2 | 2 | 2 | 2 |
| core | 1 | 2 | 2 | 2 |
| advanced | 2 | 1 | 1 | 2 |
| independent | 1 | 1 | 1 | 1 |

### Level distribution (246 exercises)

| Level | 1 | 2 | 3 | 4 | 5 |
| --- | --- | --- | --- | --- | --- |
| Count | 11 | 80 | 107 | 34 | 14 |

### Format distribution (all 19 formats present)

`code` 37 · `predict` 35 · `quiz` 32 · `fill` 23 · `debug` 17 · `explain` 12 ·
`step` 12 · `compare` 11 · `arrange` 11 · `truefalse` 11 · `match` 9 ·
`multiselect` 8 · `trace` 7 · `recursion` 4 · `arraylab` 4 · `fix` 4 ·
`complexity` 4 · `memlab` 4 · `pseudocode` 1

New formats carry **47 exercises across all four languages** — no new format exists
without content, grading, UI and tests in every language.

### Metadata coverage

Every lesson (old and new) now ships structured `meta` in `lesson.json`:

```json
{ "prereqs": ["previous-topic-id", …], "objectives": [2–3 learning goals],
  "concepts": ["derived from the exercise tag histogram"], "version": "2.0.0" }
```

`prereqs` = learning-path order within the language (self-dependency is guarded by
the build), `objectives` = authored objectives with path-derived fallbacks,
`concepts` = tag histogram of the topic's exercises. Exposed through
`curriculum.ts → loadTopic()` and ready for adaptive selection.

---

## 2. Newly added lessons (authoritative list)

All 16 topics live at index 6–9 of their language manifest, carry full lesson
content (summary, paragraphs, narration, executable example, takeaways), 8–11
graded exercises covering all 19 formats, and one placement question pair where noted.

**Python** (`scripts/codelook-content/python.mjs`)
1. `strings-and-text` (foundation, 14 min) — indexing, transforms, f-strings, casefold.
2. `functions-and-comprehensions` (solving, 16 min) — named functions, comprehension passes, readability.
3. `files-and-exceptions` (core, 16 min) — safe `open`, failure handling where you can respond.
4. `classes-and-objects` (advanced, 16 min) — attributes, methods, per-object state.
   Placement: `python.placement.p11`/`p12`.

**C** (`scripts/codelook-content/c.mjs`)
5. `characters-and-strings` (foundation, 14 min) — `%c`, `strlen`, pointer walk.
6. `logic-and-switch` (logical, 14 min) — `switch`, break, fall-through.
7. `sorting-and-searching` (solving, 18 min) — selection sort, linear/binary search.
8. `dynamic-memory` (core, 18 min) — `malloc`/`free`, aliasing, double free.
   Placement: `c.placement.p11`/`p12`.

**C++** (`scripts/codelook-content/cpp.mjs`)
9. `strings-and-cin` (foundation, 14 min) — literal `substr`/`+`, `cin >> int`.
10. `boolean-expressions` (logical, 12 min) — `bool`, `&&`/`||`, ternary, clamping.
11. `recursion-and-tracing` (solving, 16 min) — base/recursive cases, frame tracing.
12. `vectors-and-arrays` (core, 16 min) — `push_back`, `size`, range-for, clamping.
    Placement: `cpp.placement.p11`/`p12`.

**Java** (`scripts/codelook-content/java.mjs`)
13. `scanner-and-formatting` (foundation, 14 min) — `nextInt`/`nextLine`, `printf`.
14. `input-validation` (logical, 14 min) — parse guards, `NumberFormatException`, bounds.
15. `methods-and-recursion` (solving, 16 min) — signatures, parameters, `sum` recursion.
16. `inheritance-and-polymorphism` (core, 16 min) — `extends`, `super`, dynamic dispatch.
    Placement: `java.placement.p11`/`p12`.

Rebuild: `node scripts/build-codelook-curriculum.mjs` → regenerated
`public/curriculum/{c,cpp,java,python}` (all 40 `manifest.json`, 40 `exercises.json`,
40 `lesson.json`, 4 `placement.json`). All lesson IDs and exercise IDs of pre-existing
content are unchanged.

---

## 3. Exercise registry

### Implemented formats (19) — engine: `types.ts` → `grading.ts` → `ExerciseCard.tsx`

| Format | Kind | Input model | Grading | UI |
| --- | --- | --- | --- | --- |
| `quiz` | `choice` | single choice | index compare | options list |
| `step` ★ | `choice` | scenario + state, single choice | index compare | scenario + line trace |
| `complexity` ★ | `choice` | code snippet + complexity options | index compare | code + Big-O options |
| `fill` | `fill` | N blanks with choice sets | all blanks correct | inline selects |
| `arrange` | `arrange` | shuffled lines | full sequence | drag-and-drop **+** arrow-button reorder |
| `pseudocode` | `arrange` | pseudocode lines | full sequence | same |
| `predict` | `text` | text answer | exact / normalised | input |
| `debug` | `choice`+`text` | buggy snippet + line choices + reasons | line **and** reason | two-question body |
| `trace` | `trace` | stepped table + open questions | exact answers | memory table |
| `code` | `code` | editor + test cases (stdin optional) | all cases green | editor + case list |
| `fix` ★ | `code` | broken program + cases | editor + all cases green | same, seeded with broken code |
| `match` | `match` | left↔right pairs | all pairs | pairing controls |
| `explain` | `text` | rubric checklist + model answer | all items required | checklist |
| `recursion` | `choice` | call-stack trace + choices | index compare | call-stack stepper |
| `compare` | `choice` | A/B solutions + question | index compare | side-by-side panels |
| `truefalse` ★ | `tf` | statement (+ code) | boolean compare | two-button body |
| `multiselect` ★ | `multi` | 2–N options | exact set match | checkbox body |
| `arraylab` ★ | `array` | start array + update/remove/insert ops | simulator vs golden | live workbench |
| `memlab` ★ | `memlab` | alloc/store/copy/free ops + questions | questions exact | stack/heap/pointer panels |

★ = new in this expansion. All 19 map onto the 30 requested interaction types per
[CURRICULUM_AUDIT.md §2](CURRICULUM_AUDIT.md#2-format-coverage-vs-the-requested-30-interaction-types).

### Genuinely new formats beyond the requested list

None of the 19 are cosmetic variants: the seven new ones each add a distinct input
model and grader (`multi`, `tf`, two `choice` bodies, case-graded `code`, `array`,
`memlab`).

### Adaptive difficulty (5 levels) & progressive hints

- `LEVEL_DEFAULTS` extended so all 19 formats carry a baseline level;
  `adaptiveLevel()` (MasteryEngine) keeps its 1–5 banding.
- Hint ladder upgraded to **three rungs**: conceptual (`hint`) → syntax/example
  (`hint2`) → partial fix (`hint3`, auto-included where authored). Labels:
  Hint → Example → Partial fix. Voice Tutor ladder follows the same order.
- Hint depth exists on every one of the 246 exercises (≥2 rungs; new topics add `hint3`).

---

## 4. Training sessions (12 session types)

New engine module `src/features/learning/sessions.ts` + fullscreen player mode in
`LessonPlayer` + picker cards on the Practice hub (`CodeLookPage`):

| Session | Pool | Items | Use case |
| --- | --- | --- | --- |
| Daily Review | level ≤ 3, due/spaced first | 8 | spaced-repetition maintenance |
| Weak Spot | mastery < 50 per concept | 6 | weakest-topic drilling |
| Debug Lab | `debug` + `fix` formats | 6 | bug hunting |
| Output Lab | `predict` + `trace` + `step` + `recursion` | 6 | prediction skill |
| Algorithm Lab | `compare`/`complexity`/`pseudocode` + algo tags | 6 | complexity & algorithm sense |
| Memory Lab | `memlab`/`arraylab` + memory tags | 6 | pointers, heap, arrays |
| Syntax Lab | `fill`/`arrange`/`truefalse`/`multiselect`, level ≤ 2 | 6 | accuracy drills |
| Interview Prep | level ≥ 4 in `code`/`fix`/`compare`/`explain`/`debug` | 6 | stretch set |
| Mixed Practice | due-first pool | 8 | balanced review |
| Exam Sprint | level ≥ 4 | 10 | high-stakes conditioning |
| Concept Review | tag-adjacent to the weak spot | 6 | one-concept focus |
| Project Workshop | `project`-tagged + level ≥ 3 `code`/`fix` | 3 | project milestones |

- Cards show real item counts and difficulty (`Beginner`/`Challenging`/`Stretch`);
  unavailable kinds (empty pool, due to mastery thresholds) are hidden.
- `buildSession` is **seed-stable**: same seed ⇒ same set (resume-safe), via the
  existing `shuffleWithSeed(seedFromId(...))`.
- Selecting a card opens the fullscreen session player: progress bar, XP, hints,
  mistake notes, achievements — identical to lesson sessions. Ending a session
  returns to the Practice hub.
- Availability + rendering are covered by `tests/ssr-smoke.cjs`
  (`ok session engine (12 kinds, bank 69)` for Python).

Spaced repetition (`review.ts` 1→3→7→14→30), mastery scoring, XP/achievements and
the Mistake Notebook all apply unchanged — session items funnel through the same
`submitAnswer` pipeline.

---

## 5. Execution/visualization engine integration

- **Visualisation**: `arraylab` and `memlab` are stepping simulators inside the
  lesson flow (live table/stack panels, step buttons, final state graded
  automatically). `trace` continues to render stepped memory tables.
- **Execution**: `code`/`fix` solutions run through the existing `engine.js`
  runner against real test cases; `predict`/`recursion` answers are verified
  against actual engine output in CI (`tests/codelook.cjs`).
- Every new code-format exercise was authored against the live engine and its
  per-language quirks recorded in the audit (§4) — the suite currently reports
  **0 engine warnings**.

---

## 6. Design system, accessibility, voice

- **No hardcoded colours**: all new CSS uses `var(--ck-*)` (Forest Green & Stone
  theme tokens); the only literals are transparent/`currentColor`/`inherit`.
- **Accessibility**: `arrange` keeps its arrow-button reorder alternative; `memlab`
  and `arraylab` actions are real buttons with labels; option sets use native
  radios/checkboxes; every interactive control is a `<button>`/`<input>` with
  keyboard access. New components avoid pointer-only interactions.
- **Voice**: TTS preferences untouched; Hint → Example → Partial fix ladder wired
  into `VoiceTutorBar`; all new lessons carry authored narration and example
  narration.

---

## 7. Validation & test results

```
node scripts/build-codelook-curriculum.mjs
  python 10 topics · 69 exercises · 12 placement
  c      10 topics · 58 exercises · 12 placement
  cpp    10 topics · 57 exercises · 12 placement
  java   10 topics · 62 exercises · 12 placement

node tests/codelook.cjs
  codelook: 3486 assertions passed, 0 failed, 0 engine warnings

npm test
  engine 43 · learning 483 · trace · curriculum 43/43 · codelook 3486
  ssr-smoke: all views rendered
    (exercise formats (20 rendered) · session engine (12 kinds, bank 69) ·
     training session picker with 12 cards · 7 new-format samples · fix→ck-editor marker)
  home-agenda · auth-session · devices · drafts — all green

npm run build  →  tsc --noEmit clean, vite build ✓
```

Validation layers: schema → duplicate IDs (content + placement) → `meta` validity →
new-format invariants (≥3 options, answer in range, blanks with choices) → `fix`
conformance (broken fails, solution passes all cases) → lab final-state correctness
→ engine cross-check for `predict`/`recursion` → per-language compile check for
`code`/`fix` solutions.

### Performance / loading

Content architecture unchanged: topic lessons load one lazy JSON per navigation
(exercises + lesson together), placement loads separately, session banks are built
from already-loaded topics — no new network surface, no bundle bloat from content.
Vite code-splits `CodeLookPage` (74 kB) as before; type-check and production build
pass.

---

## 8. Docs updated

- `CURRICULUM_AUDIT.md` — new: Phase 1 gap analysis (this expansion's baseline).
- `EXPANSION_REPORT.md` — new: this deliverable.
- `CODELOOK.md` — formats 12 → 19 with grader table, training-sessions section,
  metadata schema, updated counts and roadmap statuses.
- `README.md` — CodeLook feature blurb refreshed (19 formats, training sessions).

## 9. Honest limitations

1. **Scale**: 40 topics / 246 exercises is a solid Phase-2 increment (≈2.3×), not
   the 150–250 topics/language long-horizon target — reaching it needs the same
   audited, engine-verified pipeline repeated across the remaining stages
   (foundations are now in place for it).
2. **Guided projects**: the Project Workshop session and `project`-tagged
   `code` exercises cover milestone-style practice; a dedicated multi-milestone
   project runner UI is not in this phase.
3. **Complexity grading**: `complexity` quizzes authored snippets; it does not
   measure the asymptotic behaviour of learner-written code.
4. **`prebuild` runtime assets**: `npm run build` fetches pinned WASM runtimes from
   `raw.githubusercontent.com`; in this sandbox that host is unreachable, so the
   build was verified as `npx tsc --noEmit && npx vite build` (compile + bundle —
   both pass). CI/production builds with GitHub access run the full chain.
