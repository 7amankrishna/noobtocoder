# CodeLook Curriculum Audit — Phase 1

_Date of audit: 2026-12-20 · Scope: the CodeLook learning system (`src/features/learning/`,
`public/curriculum/`, `scripts/codelook-content/`, `tests/codelook.cjs`)._

This is the gap analysis requested before the Phase 2+ expansion. It records what the
repository contained at audit time, what was missing, and what was deliberately kept.

## 1. What existed at audit time

| Metric | Value |
| --- | --- |
| Topics per language | 6 (exactly one per learning stage) |
| Total learning topics | 24 (C 6 · C++ 6 · Java 6 · Python 6) |
| Total interactive exercises | 106 (C 25 · C++ 22 · Java 24 · Python 35) |
| Placement questions | 40 (10 per language) |
| Exercise formats | 12 |
| Hint tiers | 2 (`hint`, `hint2`) |
| Lesson metadata | `title`, `summary`, `paragraphs`, `narration`, `example`, `takeaways` — no prerequisites, objectives, concept IDs or content version |
| Session types | 1 (due-mistake revision) |
| Content validation | `tests/codelook.cjs` — schema, engine conformance for `code`/`predict`, unit tests (1,646 assertions) |

Existing strengths that were **preserved**: stable exercise IDs, local-first XP /
mastery / achievements / Mistake Notebook, Firebase sync points, the Forest Green & Stone
theme, the Voice Tutor, the placement flow, and the static-JSON content architecture
(no Firestore reads for lesson content).

## 2. Format coverage vs. the requested 30 interaction types

| # | Requested type | Audit-time status |
| --- | --- | --- |
| 1 | Multiple-choice | ✅ `quiz` |
| 2 | Multiple-correct answers | ❌ missing → **added `multiselect`** |
| 3 | True / false | ❌ missing → **added `truefalse`** |
| 4 | Fill in missing code | ✅ `fill` |
| 5 | Drag-and-drop code blocks | ✅ `arrange` (drag + accessible arrow buttons) |
| 6 | Arrange code in order | ✅ `arrange` / `pseudocode` |
| 7 | Predict program output | ✅ `predict` |
| 8 | Find the programming error | ✅ `debug` |
| 9 | Fix a broken program | ❌ missing → **added `fix`** (engine-graded on test cases) |
| 10 | Match concepts ↔ definitions | ✅ `match` |
| 11 | Match code ↔ output | covered by `match` + `predict` with choices |
| 12 | Trace variable values | ✅ `trace` with stepped memory table |
| 13 | Predict next execution step | ❌ missing → **added `step`** |
| 14 | Complete an unfinished function | ✅ `fill` / `code` |
| 15 | Interactive memory allocation | ❌ missing → **added `memlab`** (simulator + stepping UI) |
| 16 | Stack/heap visualization | ❌ missing → **added `memlab`** (stack, heap and pointer panels) |
| 17 | Array manipulation | ❌ missing → **added `arraylab`** (live workbench) |
| 18 | Pointer tracing | ❌ missing → **added `memlab`** (addresses, aliases, dangling highlight) |
| 19 | Loop iteration challenges | ✅ `trace` (per-iteration tables) + new `step` |
| 20 | Recursion call-stack challenges | ✅ `recursion` (call-stack stepper) |
| 21 | Algorithm step prediction | ✅ new `step` + `trace` (bubble-sort passes) |
| 22 | Data structure construction | covered by `arraylab` + `arrange` (structure order) |
| 23 | Compare two approaches | ✅ `compare` |
| 24 | Time/space complexity | ❌ missing → **added `complexity`** |
| 25 | Code optimization challenges | covered by `compare` + `complexity` + level-4/5 `code` |
| 26 | Test-case-based coding | ✅ `code` |
| 27 | Parsons puzzles | ✅ `arrange` / `pseudocode` (line-order puzzles) |
| 28 | Scenario-based questions | ✅ `quiz` (scenario prompts) |
| 29 | Guided mini-projects | partial — see §6 limitations (project-shaped `code` exercises tagged for the Project Workshop) |
| 30 | Independent coding challenges | ✅ `code` at levels 3–5 |

**Result: 12 → 19 implemented formats**, all with real grading, feedback and
responsive UI. No placeholder interactions.

## 3. Content gaps found

1. **One topic per stage per language.** Each stage had a single topic, so the
   "learning path" was six nodes long — no depth inside a stage, no room for the
   difficulty ramp the MasteryEngine expects (exercises clustered at levels 2–3).
2. **Missing cornerstone topics per language**: Python had no strings, files/exceptions
   or classes topics; C had no characters/strings, switch, sorting/searching or
   dynamic-memory topics; C++ had no strings/cin, boolean-expression, recursion or
   vector topics; Java had no scanner/formatting, input-validation, methods/recursion
   or inheritance/polymorphism topics.
3. **Hint depth**: only two tiers; no partial-solution rung before the explanation.
4. **No session types** beyond due-mistake revision — no daily/weak/debug/labs.
5. **No structured lesson metadata** (prerequisites, objectives, concept IDs, version),
   so adaptive selection had no concept graph to work with.
6. **Distribution**: theory-heavy formats (`quiz`, `match`) carried a lot of weight
   relative to hands-on interaction; only 106 exercises existed against the
   documented 6,100 target.

## 4. Engine constraints discovered during the audit

Validating every planned exercise against `public/engine.js` surfaced hard
constraints that shaped content authoring (documented here so future content
respects them; `tests/codelook.cjs` enforces them automatically):

- **C**: integer `scanf("%d")` only (no `%s` / float input); `switch` is not
  supported by the teaching parser — teach it via display-only formats
  (`quiz`, `fill`, `debug`, `truefalse`); string literals, `strlen`, `%c` and
  pointer arithmetic all work.
- **C++**: `cin >> int` works; string **literals** support `substr`/`+`, but
  strings created by `cin`/`getline` have no methods; `vector` fully works
  (`push_back`, `size()`, indexing, range-for); `string::size()` is unsupported;
  recursion and ternary work.
- **Java**: `Scanner` (`nextInt`, `nextLine`), `String` methods, inheritance,
  polymorphism, recursion and `printf` all work; **comma declarations**
  (`int a = 1, b = 2`) are unsupported — declare each variable separately.
- `predict` / `recursion` answers are cross-checked against the engine (warnings);
  `code` / `fix` reference solutions are executed against their test cases (failures).

## 5. What was intentionally preserved

- All existing lesson IDs, exercise IDs, XP values, achievements and mastery curves.
- The static-JSON authoring pipeline (`scripts/codelook-content/*.mjs` → build →
  `public/curriculum/`) and the local-first store.
- The 12 original formats — extended, never replaced; existing content untouched
  except for regenerated `lesson.json` metadata.
- The design system: every new component uses `var(--ck-*)` / global tokens only.

## 6. Known limitations carried forward

- Guided multi-milestone **projects** (requested type 29) are represented by
  longer `code` exercises tagged `project`, not a dedicated milestone runner.
- Automatic complexity *grading* of learner-written code is not attempted —
  `complexity` asks learners to judge authored snippets instead.
- Lesson metadata (`prereqs`, `objectives`, `concepts`, `version`) is generated
  with sensible defaults (path order, takeaways, exercise tags) where not authored.

See [EXPANSION_REPORT.md](EXPANSION_REPORT.md) for what was built against this audit.
