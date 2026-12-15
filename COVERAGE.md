# V2 coverage register

Interactive means the example can be edited, predicted, checked, replayed and transferred. Each language has 26 labs. Twenty-five share a progression with language-specific syntax and guidance. The last lab has a language-specific experiment. This is not a complete advanced course. The teaching interpreter is a restricted model. See the workspace guide before editing. Completion marks are self-reported.

## Shared track

|Status|Topic|What is covered or missing|
|---|---|---|
|Interactive|Introduction, assignment and reassignment|Program structure, output, initialization, variable bindings and updates|
|Partial|Types and operations|Integers, strings, comparisons, short-circuit conjunction, integer division and remainder. Full conversions, floating-point accuracy, bitwise operations and overflow pending|
|Partial|Input and output|Output and formatting, editable input. Dedicated interactive input course and Java Scanner pending|
|Interactive|Conditions and loops|If/else, nested tests, for, while, break and continue. No switch or do-while module|
|Interactive|Patterns|Nested loop lesson plus ten editable pattern generators and reverse exercises in Syntax in Action|
|Partial|Functions and recursion|Parameters, return, frames and factorial. Backtracking and detailed scope rules pending|
|Interactive|Arrays and strings|Indexing, traversal, updates and swap. More matrix and string algorithms pending|
|Partial|Memory|Logical snapshots, variable histories, primitive aliases in selected examples, optional native debugger data. Full lifetime and heap tracing pending|
|Interactive|Structures|Indexed linked chain, stack, queue, binary tree child indices and directed edge-list graph|
|Interactive|Algorithms|Linear search, binary search, bubble sort, breadth-first traversal and dynamic programming|
|Partial|Errors|Source line, pre-error state and hints. Dedicated exception and logical debugging courses pending|
|Partial|Complexity and projects|Read counts, search interval experiments and budget planner. Formal complexity, file I/O and larger projects pending|

## Per-language checklist

### Python

- [x] Names and reassignment, range, lists, string length and indexing, mutability, shared list, append/pop and recursion.
- [ ] Tuples, dictionaries, sets, slicing, comprehensions, lambda, iterator protocol, generators and decorators.
- [ ] Imports, packages, classes, inheritance, exceptions, context managers, async and garbage collection.

### Java

- [x] JDK and JVM introduction, main, primitives, array references, static calls, String length and charAt.
- [ ] Bytecode lab, classes and constructors, access control, method overloads and overriding, inheritance, abstract types and interfaces.
- [ ] Packages, generics, collections, exceptions, streams, lambdas, garbage collection, concurrency and files.

### C

- [x] Compilation and header introduction, scanf subset, formatted output, integer arrays, character buffers, value arguments and indexing.
- [ ] Dedicated pointer and double-pointer lessons, pointer arithmetic, array decay exercises, storage classes and function pointers.
- [ ] Structures, unions, enumerations, bit manipulation, malloc/calloc/realloc/free, leaks, undefined behavior and file handling.

### C++

- [x] Streams, primitive copies, integer arrays, string indexing, functions and recursion. Notes introduce references and RAII.
- [ ] Pointer and reference exercises, constructors, destructors, encapsulation, inheritance, virtual dispatch and abstraction.
- [ ] Operator and function overloads, templates, STL containers, iterators, algorithms, smart pointers, RAII, lambdas, moves, exceptions and threads.

## Visualization limits

- Indexed node views follow lesson variable conventions. Lists use data, head and next. Trees use data, left and right. Stacks use stack and count. Queues use queue, front and rear. Graphs use fromNode, toNode and seen with at most 12 vertices. Search intervals use low, high and data. Graphs are conceptual and use a circular layout. Structural views should only be interpreted with these conventions.
- Nested passes are captured by the teaching worker. Native observers sample code locations. They do not infer loop counts, evaluation order inside a line, object lifetimes, skipped paths, object graphs or individual allocations.
- Output clicks return to the recorded write in teaching mode or the next observation that saw the bytes in native mode. Multi-character writes are one event. Grid reveals are presentation effects.
- Course solution grading is limited to Practice. A first-line prediction is feedback, not proof that a program is correct.
