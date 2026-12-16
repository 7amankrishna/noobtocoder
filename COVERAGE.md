# Phase 3 roadmap

Each language has 49 programs. Programs are grouped by learning order, with 26 guided topics, 16 specialized examples and 7 function exercises. The location of a program in the path can differ from its internal ID. Completion is learner-reported or awarded after passing the checkpoint cases. Projects have expansion prompts rather than an automatic certification.

## Python

- Clean form submissions — Add a blank name and filter it out.
- Parse a log line — Return a default severity for missing separators.
- Price a shopping cart — Reject negative quantities.
- Group orders by city — Calculate the sum per city.
- Rank equal scores — Return only the best two players.
- Stream sensor windows — Support windows of any positive width.
- Build a balance ledger — Prevent negative withdrawals and write a test.
- Override a delivery fee — Add an express service with a fixed surcharge.
- Validate imported quantities — Report the row number of each rejected input.
- Read a CSV report — Calculate the largest expense and print its label.
- Track calls with a decorator — Count calls without a global variable.
- Cache a recursive search — Compare call counts with and without caching.
- Schedule urgent work — Preserve arrival order for equal priorities.
- Find reachable stations — Return the number of hops from A to each station.
- Project · expense report — Add monthly filters and test an empty month.
- Project · inventory checks — Split reserve into a module. Add cancellation and test repeated requests.
- Round up delivery vans — Make the capacity a parameter. Test zero and exactly eight.
- Count digits in a tracking ID — Count only occurrences of the digit 7 in a non-negative ID.
- Compute the checkout price — Change the deal to every fourth item free. Test 3, 4 and 5 items.
- Find the first available seat — Implement a binary search and compare the number of checks.
- Guard a motor controller — Return a separate error indicator when the input is unsafe.
- Inspect permission bits — Return the index of the lowest enabled feature instead. Handle zero explicitly.
- Project · parking meter — Design a tariff module with weekday and weekend rates. Test each minute around the fee boundaries.

## C

- Format a receipt — Display two prices aligned in columns.
- Read a status packet — Reject packets with no numeric status.
- Swap two readings — What happens if both arguments point to the same reading?
- Sum a buffer — Allow an empty buffer.
- Check feature flags — Clear READ while preserving WRITE.
- Persist a local counter — Add a separate counter for rejected requests.
- Model a tagged reading — Implement a second case for temperature.
- Allocate a scoreboard — Find the highest score before freeing memory.
- Resize a buffer — Add a third item and check its value.
- Update a caller pointer — Skip several spaces while checking the terminator.
- Dispatch a callback — Add a second transform for doubling.
- Sort a leaderboard — Sort descending without overflow.
- Walk linked records — Insert a new first node.
- Check a numeric field — Check for overflow and an empty field.
- Project · sensor alarm — Add a header, a configurable threshold and a test at equality.
- Project · ring buffer — Add read and write functions. Test wraparound and buffer overflow.
- Round up delivery vans — Make the capacity a parameter. Test zero and exactly eight.
- Count digits in a tracking ID — Count only occurrences of the digit 7 in a non-negative ID.
- Compute the checkout price — Change the deal to every fourth item free. Test 3, 4 and 5 items.
- Find the first available seat — Implement a binary search and compare the number of checks.
- Guard a motor controller — Return a separate error indicator when the input is unsafe.
- Inspect permission bits — Return the index of the lowest enabled feature instead. Handle zero explicitly.
- Project · parking meter — Design a tariff module with weekday and weekend rates. Test each minute around the fee boundaries.

## C++

- Parse a price tag — Handle a missing price.
- Split a route — Skip empty stops.
- Adjust stock by reference — Prevent a negative result.
- Collect ratings — Calculate the average without integer truncation.
- Filter a list — Keep only positive even values.
- Count repeated words — Print the most frequent word.
- Construct a ticket — Add a validation method.
- Watch scope cleanup — Nest a second guard and predict the destruction order.
- Transfer ownership — Check both pointers before dereferencing.
- Share a cache — Retain a second owner and predict expired().
- Write a generic clamp — Support a lower bound as well.
- Add money values — Add subtraction and compare two totals.
- Dispatch a virtual call — Add a discounted rate subclass.
- Search a sorted catalog — Distinguish an exact match from the next product.
- Project · dispatch queue — Make ties follow arrival order. Test a queue with no jobs.
- Project · route planner — Move the algorithm into a header and return the full path. Test unreachable stops.
- Round up delivery vans — Make the capacity a parameter. Test zero and exactly eight.
- Count digits in a tracking ID — Count only occurrences of the digit 7 in a non-negative ID.
- Compute the checkout price — Change the deal to every fourth item free. Test 3, 4 and 5 items.
- Find the first available seat — Implement a binary search and compare the number of checks.
- Guard a motor controller — Return a separate error indicator when the input is unsafe.
- Inspect permission bits — Return the index of the lowest enabled feature instead. Handle zero explicitly.
- Project · parking meter — Design a tariff module with weekday and weekend rates. Test each minute around the fee boundaries.

## Java

- Parse a ticket — Check hasNextInt before reading a price.
- Build a receipt — Remove the final separator.
- Overload a fare calculator — Add a student discount overload.
- Count attendance — Print only repeat attendees.
- Order tasks — Use a reverse comparator for highest first.
- Batch discounts — Keep amounts of 100 or more.
- Protect stock — Add a restock method that rejects zero.
- Swap payment policies — Implement a minimum fee.
- Validate a form — Reject negative ages too.
- Process lines safely — Count nonempty lines only.
- Reuse a generic helper — Return Optional for empty lists.
- Override delivery pricing — Add a premium subclass.
- Track deadlines — Calculate a return date two weeks later.
- Join background work — Partition an array between two workers and join both.
- Project · invoice ledger — Add tax and specify a rounding policy.
- Project · support desk — Add a ticket class, prevent duplicates and test an empty queue.
- Round up delivery vans — Make the capacity a parameter. Test zero and exactly eight.
- Count digits in a tracking ID — Count only occurrences of the digit 7 in a non-negative ID.
- Compute the checkout price — Change the deal to every fourth item free. Test 3, 4 and 5 items.
- Find the first available seat — Implement a binary search and compare the number of checks.
- Guard a motor controller — Return a separate error indicator when the input is unsafe.
- Inspect permission bits — Return the index of the lowest enabled feature instead. Handle zero explicitly.
- Project · parking meter — Design a tariff module with weekday and weekend rates. Test each minute around the fee boundaries.

## Remaining depth

Production networking, external databases, persistent files, packaging, concurrent debugging and deployment projects need additional supervised work. Java execution requires the optional host. Browser WASI library availability can differ from the Linux fixtures. The earlier coverage register below describes the original 26 lessons only.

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
