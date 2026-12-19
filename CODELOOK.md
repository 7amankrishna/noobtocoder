# CodeLook — Don't memorize code. Learn to think in code.

[CodeLook studio](https://noobtocoder.vercel.app/#/code) · [Placement assessment](https://noobtocoder.vercel.app/#/code/placement/python)

CodeLook is the adaptive learning experience inside CodeLens: Duolingo-style short
lessons, adaptive difficulty and rewarding progression, built around learning to
**think like a programmer** instead of memorizing syntax. The design system is
**Forest Green & Stone** (Forest `#1C3B2D` · Fern `#397653` · Stone `#F2F0E9` ·
Gold `#CDB77D` · Ink `#242824`), scoped to `src/features/learning/codelook.css`.

## Three learning modes

| Mode | Route | What it does |
| ---- | ----- | ------------ |
| **Learn** | `/#/code/learn/:lang/:topicId` | Adaptive, bite-sized lessons with the lesson player |
| **Practice** | `/#/code/practice` | Daily revision, Mistake Notebook and mastery assessments |
| **Explore** | `/#/code/explore` | Code Lab, execution visualizer, Function Explorer and the challenge library |

The classic program curriculum (`/#/learn`), the Code Lab (`/#/lab`), the challenge
library (`/#/practice`) and Classroom are unchanged and linked from Explore.

## The six learning stages

1. **Foundation** — variables, input, output and basic syntax
2. **Logical thinking** — conditions, operators and decision-making
3. **Problem solving** — loops, patterns, functions and algorithms
4. **Core programming** — data structures, memory and language features
5. **Advanced programming** — complex problems and real-world applications
6. **Independent developer** — projects, debugging and open-ended challenges

Every stage revisits concepts from earlier stages. A **placement assessment**
(`/#/code/placement/:lang`) lets students skip concepts they already master: stages
scored ≥ 70% are granted (topic mastery seeded, +200 XP for the assessment).

## Twelve interactive exercise formats

| Format | id | What it trains |
| ------ | -- | -------------- |
| Concept quiz | `quiz` | Scenario-based understanding (~10% of exercises) |
| Predict the output | `predict` | Reading code without executing it |
| Arrange the code | `arrange` | Program structure and statement order |
| Find and fix the bug | `debug` | Syntax, logic and implementation errors |
| Visual execution | `trace` | Variable changes, loop iterations, call frames |
| Write the program | `code` | Independent coding, graded on real test cases |
| Fill in missing code | `fill` | Completing partially implemented programs |
| Match concepts | `match` | Concepts ↔ real-world applications |
| Pseudocode → code | `pseudocode` | Algorithm-to-syntax translation |
| Trace the calls | `recursion` | Recursion and function-call unwinding |
| Compare solutions | `compare` | Efficiency and complexity judgement |
| Explain why | `explain` | Self-assessed reasoning (developer communication) |

`code` exercises run in the in-browser teaching engine (`public/engine.js`) and are
graded against their test cases — the same runtime learners use in Code Lab.

## Five adaptive difficulty levels

| Level | Name | Student activity |
| ----- | ---- | ---------------- |
| 1 | Discover | Understand through illustrations and examples |
| 2 | Practice | Complete guided programming exercises |
| 3 | Apply | Write code with minimal assistance |
| 4 | Challenge | Solve unfamiliar real-world problems |
| 5 | Master | Debug, optimize and solve independently |

The **MasteryEngine** (`src/features/learning/mastery.ts`) moves each topic's tier
automatically using first-attempt accuracy, incorrect attempts, hints requested and
revision performance. Three confident answers promote one tier; two wrong answers
in a row ease the difficulty down and surface worked-example hints. Taking more
time is never punished — duration is not an input.

## Gamification

XP measures activity; a separate mastery score measures understanding. There is
**no limited-hearts system** — mistakes are collected, not punished.

| Event | XP |
| ----- | -- |
| Basic exercise | 10 |
| Correct on first attempt | +5 bonus |
| Debugging challenge | 20 |
| Independent coding problem | 25 |
| Advanced challenge (level 4–5) | 50 |
| Complete a topic | 75 |
| Complete a project | 100 |
| Complete a mastery assessment | 200 |

Achievements include Hello World, First Steps, Loop Master, Logic Architect,
Bug Hunter (50 bugs), Memory Wizard, Problem Solver (100 challenges), Sharpshooter,
Consistent Coder (30 active days), Project Builder (10 projects) and Polyglot.
Anti-farm: repeats of already-mastered questions keep practising but stop paying XP.
Daily goals (20/50/100 XP) and streaks track consistency.

## CodeLook Voice Tutor

Phase 1 + Phase 2 are live (`src/features/learning/voice.ts`):

- reads lesson explanations, prompts and hints aloud via browser speech synthesis
  (zero operating cost; premium voices can layer on later)
- play / pause / resume / previous-sentence / stop, 0.75–1.5× speed
- English, Hindi and Hinglish voices, with an auto-narrate toggle
- **intelligent code narration**: curriculum `narration` fields explain what code
  *means* ("We create a variable called name and give it the text Ada") instead of
  reading symbols ("String name equals quote Ada quote")

Phase 3 (contextual assistance escalation) is partially live as the hint ladder —
conceptual hint → worked example with different values → explanation. Animated
execution, topic videos and "similar exercise" generation are roadmap items.

## Architecture

```
src/features/learning/
├── types.ts          exercise/lesson/state schema (12 formats × 5 levels)
├── grading.ts        pure deterministic grading for every format
├── mastery.ts        MasteryEngine — adaptive difficulty + anti-farm
├── rewards.ts        RewardEngine — XP, achievements, streaks, daily goals
├── review.ts         ReviewEngine — Mistake Notebook + spaced revision (1-3-7-14d)
├── voice.ts          Voice Tutor (browser speech synthesis)
├── store.ts          local-first persistence (localStorage, summarized cloud sync)
├── curriculum.ts     static content loader (fetch + cache)
├── useCodeLook.ts    actions: grade, revise, place, award — one store write each
├── CodeLookPage.tsx  hub: Learn / Practice / Explore + achievements
├── codelook.css      Forest Green & Stone design system
└── ui/               LessonPlayer, ExerciseCard, VoiceTutorBar, PlacementTest

public/curriculum/
├── <lang>/manifest.json            six stages + topic index + counts
├── <lang>/<topicId>/lesson.json    explanations, worked example, narration
├── <lang>/<topicId>/exercises.json interactive exercises
└── <lang>/placement.json           placement assessment questions
```

Static JSON is the single source of truth for content — the engine fetches only the
manifest and the topic being studied. No database reads for exercises. User state
(profile, XP, mastery, mistakes) is local-first in `localStorage` with summarized
cloud sync, matching the storage plan: questions, lessons, examples, hints and
illustrations are static; profile, XP, achievements, mastery and streaks sync to
the cloud; attempt history stays local.

Static solutions and client-side grading are appropriate for learning exercises;
competitive challenges and graded classroom assignments should keep trusted
server-side validation (existing Classroom submission flow).

## Authoring curriculum

Content is authored in `scripts/codelook-content/*.mjs` with compact helpers and
compiled to static JSON:

```sh
node scripts/build-codelook-curriculum.mjs   # → public/curriculum/
npm test                                     # includes tests/codelook.cjs
node tests/ssr-smoke.cjs                     # renders every view + exercise format
```

`tests/codelook.cjs` is the content quality gate: it schema-validates every
exercise, runs every `code` reference solution against its test cases in the real
teaching engine, cross-checks `predict`/`recursion` answers with the engine, and
unit-tests grading, mastery, rewards and review. 1,646 assertions currently pass.

Each exercise has its own URL (`/code/learn/:lang/:topicId`) and topic sets can
grow without new source files — the lesson engine scales to thousands of exercises.

## Curriculum targets

The initial validated set is **106 exercises + 40 placement questions** across four
languages, spanning all six stages and all twelve formats. Content targets (design
decisions, not scientific requirements — quality beats quantity):

| Language | Learning topics | Worked examples | Interactive exercises |
| -------- | --------------- | --------------- | --------------------- |
| C | 55 | 250 | 1,200 |
| C++ | 75 | 350 | 1,600 |
| Java | 80 | 400 | 1,800 |
| Python | 70 | 350 | 1,500 |
| **Total** | **280** | **1,350** | **6,100** |

Recommended rollout: validate the learning experience at ~150 exercises per
language (600 total) before expanding toward the full targets. Each curriculum
also integrates Git fundamentals, testing, clean code, problem decomposition and
computational complexity through practical lessons.

## Roadmap

| Phase | Status | Deliverables |
| ----- | ------ | ------------ |
| 1. Learning engine | ✅ | Lesson player, static curriculum, 12 exercise formats |
| 2. Initial curriculum | ✅ seed | 106 validated exercises → grow toward 600, then 6,100 |
| 3. Adaptive learning | ✅ | Mastery tracking, difficulty adjustment, revision, hint ladder |
| 4. Gamification | ✅ | XP, achievements, streaks, daily goals |
| 5. Voice tutor | ✅ | TTS narration + intelligent code explanations (en/hi/Hinglish) |
| 6. Content expansion | 🔜 | Worked-example library, projects, per-language topic depth |
| 7. Advanced assistance | 🔜 | Animated execution, video explanations, similar-exercise generation |
| 8. Extras | 🔜 | Weekly quests, editor themes, certificates, Interview Arena, Language Translator, Skill Map |
