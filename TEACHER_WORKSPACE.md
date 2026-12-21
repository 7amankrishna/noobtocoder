# CodeLook teacher workspace

## Implemented
- Signup supports explicit Student/Teacher choice (email and Google signup); a new profile persists the selected role. Existing accounts retain the saved role. Settings role changes redirect immediately. Teacher routes are separate from student Learn/Practice/XP.
- Desktop teacher sidebar; Android-friendly five-item mobile navigation, responsive gradebook and review screens, touch-sized controls, safe-area padding, and existing theme tokens.
- Overview uses actual owned rooms, submissions, latest revision grades, overdue work, and seven-day submission activity. Topic performance is the mean score for tagged assignments, not inferred student mastery.
- Class creation, existing class board, assignments with public and private test cases, filtered review queue, code inspection, main-file line comments, teacher-authorized grade publication and revision requests; student view shows revision requests and comments.
- CSV gradebook with formula-injection protection; planner and reusable programming questions; announcements.
- Review saves atomically check the existing review and submission versions to prevent stale grading.

## Release / security
Teacher selection is a workspace preference, not a privileged global role. The classroom owner can grade only their own rooms; student membership and per-student submission/privacy rules remain authoritative. Hidden cases are separate teacher-only documents. Deploy updated `firestore.rules` via the existing Firebase project before using private cases, planner, saved question bank or owned-room discovery. Without the new rules, owned saved-room links remain usable and the UI reports unavailable data. Do not deploy to a different Firebase project.

## Limitations and next phase
Local worker checks are advisory, not a trusted grading service. Multi-file execution remains limited by the existing runtime. Bulk grading, institution-level verified teacher roles/teaching assistants, similarity checking and audit history, quiz authoring, scheduled publication and real-time cross-class analytics require additional backend work. Dashboard refreshes on demand; bounded concurrent reads are used, but large institutions should add paginated summary documents/server-side aggregates. Android UI is responsive web/TWA; no new signed APK is created here.

## Test
`npm test` includes deterministic teacher route, owner isolation, analytics, revision and CSV tests; `tests/firebase.mjs` contains emulator permission checks for owned queries, teacher tools and hidden cases. Use the existing local Firebase emulator setup and Android Chrome/desktop for end-to-end validation.
