# CodeLens on desktop

The main URL opens the coding lab. Use the CodeLens logo or Home for the daily plan. Open [Welcome](https://noobtocoder.vercel.app/#/welcome) for the interactive introduction and workspace preferences.

## Study and experiment

1. Open Home and choose Continue lesson, or select a topic in Learn Programming. The active topic is kept in view.
2. Predict a result, check it and watch the trace. Use Try in Syntax in Action to take the example into the lab.
3. Drag the divider between code and execution. With the divider focused, use the arrow keys to adjust it. Double-click to reset the width. The width is stored alongside local workspace preferences.
4. Use Ctrl/Command + Enter to visualize. Outside the editor, Space pauses or resumes playback and the left and right arrows move through history. Escape leaves focus mode.
5. My learning opens the roadmap, practice, projects, comparisons, tutor and account tools. Use Profile for language progress and the student or teacher workspace.

## Classroom

Use Log in or Sign up in the header. Select the sync indicator to manage your account. See [Firebase setup](MOBILE.md) for operator requirements.
Teachers start with code in the lab, then create or open a class, post a resource and assign the code with its checks. Students join with a class code and open the starter. Expand Problem above the editor for instructions, hints and expected output. Return to assignment reopens the class to test and submit the current editor. Teachers can open submitted programs for visual review, return to the class and publish scores and feedback. The editor link to the assignment lasts for the current session.

## Browser checks

Serve the production build at localhost port 8000. Run `npx playwright test tests/desktop.spec.js` to check 820, 1024, 1440 and 1920 pixel widths. The separate Firebase test in [MOBILE.md](MOBILE.md) exercises both phone and desktop sizes. Emulator-only tests require the local development server.

## Desktop controls

Click the logo inside the navigation rail to expand or collapse it. Ctrl or Command + K searches commands and lessons. Ctrl or Command + S saves the active draft. The Projects tool saves named copies. Use Function Explorer to change integer arguments or text, run locally and open generated source in the lab.

Data structures starts empty. Insert distinct integers to build a linked list, stack, queue, binary search tree, hash table or undirected graph. In Graph, enter two existing keys to toggle their edge. BFS traverses the selected component. Previous and Next replay operation history. A new operation after rewinding replaces later history. Switching structures resets this exercise.

The packaged build contains the Java and WASI assets in dist. Source builds recreate them in public. The included classroom tests use Firebase emulators. Production browser checks in tests/atelier.spec.js, tests/functions.spec.js, tests/structures.spec.js and tests/desktop.spec.js expect the app on localhost port 8000 and a Playwright Chromium installation.
