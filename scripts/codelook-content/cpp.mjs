/**
 * CodeLook curriculum — C++ track.
 * Code exercises stay inside the teaching-engine subset (validated by tests).
 * Note: predict answers follow real C++ semantics (the engine is the runner
 * for `code` exercises only).
 */
import { topic, placementOf } from '../build-codelook-curriculum.mjs'

export function cpp() {
  const topics = [
    topic('cpp', 'foundation', 'io-and-types', 'Input, output and types', 12, {
      title: 'Streams, values and names',
      summary: 'cin reads, cout writes, and every name has a type the compiler checks.',
      paragraphs: [
        'C++ programs start at main. cout << value sends a value to the output; cin >> name reads one in. The iostream library provides both.',
        'Declarations give each variable a type: int for whole numbers, double for decimals, char for letters, bool for true/false, string for text.',
        'C++ checks types at compile time. A type mismatch is caught before the program runs — one of the language’s quiet gifts.'
      ],
      narration:
        'C++ streams make input and output read like sentences. Cout writes, cin reads. Here we store a width and a height, multiply them into an area, and print the result. The type of each name is declared up front, so the compiler checks the arithmetic before the program ever runs.',
      example: {
        code: '#include <iostream>\nusing namespace std;\nint main() {\n    int width = 6;\n    int height = 7;\n    cout << width * height << endl;\n    return 0;\n}',
        output: '42',
        narration:
          'Width is six and height is seven. The expression width times height is calculated to forty two, and cout prints it.'
      },
      takeaways: [
        'cout writes; cin reads.',
        'Every variable has a declared type the compiler checks.',
        'endl finishes the output line.'
      ]
    }),

    topic('cpp', 'logical', 'control-flow', 'Control flow and problem solving', 14, {
      title: 'Branches and decisions',
      summary: 'if, else if, else and the logical operators express rules; switch handles many fixed cases.',
      paragraphs: [
        'Comparisons in C++ produce bool values. Combine them with &&, || and ! to express rules precisely: (age >= 18 && age <= 65).',
        'When a value has many fixed outcomes, switch compares it against case labels. break stops each case from falling through into the next.',
        'Good problem solvers write the rule in words first. "If the year is divisible by 400, or divisible by 4 and not by 100, it is a leap year" — then code each clause.'
      ],
      narration:
        'C++ decisions use the same shape as C: a condition in parentheses and a body in braces. This example classifies a temperature. Below zero prints cold, at most twenty prints mild, above that prints hot. Writing the rule in words first keeps the branches honest.',
      example: {
        code: '#include <iostream>\nusing namespace std;\nint main() {\n    int t = 25;\n    if (t < 0)\n        cout << "cold" << endl;\n    else if (t <= 20)\n        cout << "mild" << endl;\n    else\n        cout << "hot" << endl;\n    return 0;\n}',
        output: 'hot',
        narration:
          'T is twenty five. It is not below zero, and it is above twenty, so the final else runs and the program prints hot.'
      },
      takeaways: [
        '&& needs both; || needs one; ! flips.',
        'switch fits many fixed cases on one value.',
        'State the rule in words, then translate each clause.'
      ]
    }),

    topic('cpp', 'solving', 'loops-functions-refs', 'Loops, functions and references', 16, {
      title: 'Reusable, precise repetition',
      summary: 'for/while repeat; functions package; references let a function update the caller’s variable.',
      paragraphs: [
        'Loops in C++ mirror C: for (init; condition; update) and while (condition). range-style thinking — "this loop visits 1 through n" — keeps bounds right.',
        'Pass by value copies the argument; the function cannot change the caller’s variable. Pass by reference (int &x) aliases the original, and updates stick.',
        'Choose deliberately: read-only inputs pass by const reference, outputs pass by reference, small values pass by value.'
      ],
      narration:
        'This function fills a variable through a reference. Because the parameter is a reference, the function reaches back and updates the caller’s own variable. That is the difference between a copy and an alias, and it is the key to writing functions that report results back.',
      example: {
        code: '#include <iostream>\nusing namespace std;\nvoid accumulate(int n, int &total) {\n    for (int i = 1; i <= n; i++)\n        total += i;\n}\nint main() {\n    int sum = 0;\n    accumulate(5, sum);\n    cout << sum << endl;\n    return 0;\n}',
        output: '15',
        narration:
          'Sum starts at zero. The function receives it by reference, so the loop’s additions reach the caller’s own variable. After the call, sum is fifteen.'
      },
      takeaways: [
        'Pass by value copies; pass by reference aliases.',
        'const reference passes large inputs cheaply and safely.',
        'Bounds first: think 1 … n inclusive before writing the loop.'
      ]
    }),

    topic('cpp', 'core', 'classes-and-stl', 'Classes and the STL', 16, {
      title: 'Objects and ready-made structures',
      summary: 'Classes bundle data and behaviour; the STL hands you vectors, maps and algorithms that fit together.',
      paragraphs: [
        'A class is a blueprint: data members hold state, member functions define behaviour, and access control says what the outside may touch. An object is one instance of that blueprint.',
        'The Standard Library ships production-grade containers: vector for dynamic arrays, map for key → value, set for uniqueness. Each comes with iterators and algorithms.',
        'Before writing a loop, browse the STL: find, sort, count_if and friends express intent in one line and fewer bugs.'
      ],
      narration:
        'A class bundles data and the functions that work on it. This Counter class owns one number and offers an increment method. Creating an object calls the constructor; calling increment updates that object’s own state. Objects keep related data and behaviour together.',
      example: {
        code: '#include <iostream>\nusing namespace std;\nclass Counter {\n    int value;\npublic:\n    Counter() { value = 0; }\n    void increment() { value++; }\n    int get() { return value; }\n};\nint main() {\n    Counter c;\n    c.increment();\n    c.increment();\n    cout << c.get() << endl;\n    return 0;\n}',
        output: '2',
        narration:
          'The Counter class stores one number privately and exposes two operations. After two increments, the getter reports two.'
      },
      takeaways: [
        'Classes bundle state and behaviour.',
        'vector, map and set cover most storage needs.',
        'STL algorithms express intent in one line.'
      ]
    }),

    topic('cpp', 'advanced', 'modern-cpp', 'Templates, RAII and modern C++', 15, {
      title: 'Safety by construction',
      summary: 'RAII ties resources to object lifetimes, smart pointers own heap memory, and templates write code once for many types.',
      paragraphs: [
        'RAII — Resource Acquisition Is Initialization — means a constructor acquires and a destructor releases. When the object goes out of scope, cleanup happens automatically, even during exceptions.',
        'std::unique_ptr and std::shared_ptr own heap memory with clear rules: unique_ptr has one owner; shared_ptr counts owners. Dangling manual delete calls disappear.',
        'Templates write one algorithm for many types. The compiler instantiates the version you need and checks it like hand-written code.'
      ],
      narration:
        'Modern C++ makes the safe path the easy path. A smart pointer owns heap memory and frees it when it goes out of scope, so there is nothing to forget. Templates let one function work on many types. Together they remove whole classes of bugs without costing performance.',
      example: {
        code: '#include <iostream>\n#include <memory>\nusing namespace std;\nint main() {\n    auto p = make_unique<int>(42);\n    cout << *p << endl;\n    return 0;\n}',
        output: '42',
        narration:
          'Make unique allocates one integer and hands ownership to the pointer. Reading through it shows forty two. At the end of main the memory is freed automatically.'
      },
      takeaways: [
        'RAII releases resources automatically at scope exit.',
        'smart pointers make ownership explicit.',
        'templates write the logic once for every type.'
      ]
    }),

    topic('cpp', 'independent', 'design-and-projects', 'Design, debug and deliver', 18, {
      title: 'Engineering in the large',
      summary: 'Split interfaces from implementations, test edge cases, and debug with a plan rather than hope.',
      paragraphs: [
        'A maintainable C++ project separates .h interface files from .cpp implementations, keeps modules small, and lets each be tested alone.',
        'Edge cases deserve early tests: empty containers, one element, maximum sizes. Invariants — statements that must always be true — are worth asserting.',
        'When a bug appears, reproduce it small, inspect the first wrong assumption with a debugger, and fix the cause. Compiler warnings and sanitizers are your allies.'
      ],
      narration:
        'Real projects grow, and structure keeps them manageable. Header files describe what a module does; implementation files say how. Tests pin down behaviour at the edges. When something breaks, shrink it to the smallest failing case and watch the assumptions that fail.',
      example: {
        code: '#include <iostream>\n#include <vector>\nusing namespace std;\nint total(const vector<int> &v) {\n    int s = 0;\n    for (int x : v)\n        s += x;\n    return s;\n}\nint main() {\n    cout << total({2, 3, 5}) << " " << total({}) << endl;\n    return 0;\n}',
        output: '10 0',
        narration:
          'The function takes a vector by const reference and sums it. Passing two, three and five gives ten. An empty vector sums to zero — the edge case behaves naturally.'
      },
      takeaways: [
        'Separate interface from implementation.',
        'Test edges and state invariants early.',
        'Reproduce bugs small; fix the first wrong assumption.'
      ]
    })
  ]

  topics[0].ex.quiz({
    level: 1,
    prompt: 'Which statement sends a value to standard output in C++?',
    options: ['cout << value;', 'print(value)', 'System.out.println(value)', 'printf(value)'],
    answer: 0,
    hint: 'The iostream library provides the output stream named cout.',
    explanation: 'cout is the standard output stream; << writes a value into it.'
  })
  topics[0].ex.predict({
    level: 2,
    prompt: 'What does this program print?',
    answer: '7',
    code: '#include <iostream>\nusing namespace std;\nint main() {\n    int a = 3;\n    int b = a * 2 + 1;\n    cout << b << endl;\n    return 0;\n}',
    hint: 'Evaluate the expression step by step.',
    explanation: 'a is 3, so b = 3 × 2 + 1 = 7.'
  })
  topics[0].ex.fill({
    level: 2,
    prompt: 'Complete the program so it reads a whole number into n.',
    code: 'int n;\ncin {{0}} n;',
    blanks: [{ choices: ['>>', '<<', '='], answer: '>>' }],
    hint: 'The stream operators point in the direction the data flows.',
    explanation: '>> extracts values from cin into a variable; << inserts into cout.'
  })
  topics[0].ex.code({
    level: 2,
    prompt: 'Read a number and print its square.',
    starter: '#include <iostream>\nusing namespace std;\nint main() {\n    int n;\n    cin >> n;\n    // your code\n    return 0;\n}',
    cases: [
      { input: '5', output: '25' },
      { input: '12', output: '144' }
    ],
    stdin: true,
    solution: '#include <iostream>\nusing namespace std;\nint main() {\n    int n;\n    cin >> n;\n    cout << n * n << endl;\n    return 0;\n}',
    hint: 'Multiply the number by itself and write it to cout.',
    hint2: 'Worked example with different values: input 10 prints 100.',
    explanation: 'n * n is the square; cout prints it followed by a new line.'
  })

  topics[1].ex.predict({
    level: 2,
    prompt: 'What does this program print?',
    answer: 'yes',
    code: '#include <iostream>\nusing namespace std;\nint main() {\n    int x = 7;\n    if (x > 5 && x < 10)\n        cout << "yes" << endl;\n    else\n        cout << "no" << endl;\n    return 0;\n}',
    hint: 'Check each comparison, then combine with &&.',
    explanation: '7 lies strictly between 5 and 10, so both comparisons hold and yes is printed.'
  })
  topics[1].ex.quiz({
    level: 2,
    prompt: 'What does the expression !(x == 3) mean?',
    options: ['x is not equal to 3', 'x equals 3', 'x is assigned 3', 'x greater than 3'],
    answer: 0,
    hint: '! flips the answer of the condition inside.',
    explanation: 'x == 3 asks "is x three?"; ! reverses the answer, giving "x is not three".'
  })
  topics[1].ex.compare({
    level: 3,
    prompt: 'Two ways to count digits of a positive number n. Which is better and why?',
    a: {
      label: 'Solution A',
      code: 'int count = 0;\nwhile (n > 0) {\n    n /= 10;\n    count++;\n}'
    },
    b: {
      label: 'Solution B',
      code: 'int count = 0;\nfor (int i = 1; i <= n; i *= 10)\n    count++;'
    },
    options: [
      'Both work in about log₁₀(n) steps — they shrink or grow by 10× each pass; pick whichever reads clearer',
      'A is always much faster',
      'B is always much faster',
      'Neither works for numbers like 100'
    ],
    answer: 0,
    hint: 'Count the passes of each as n grows from 9 to 99 to 999.',
    explanation: 'Both loop about once per digit — logarithmic work. Correctness and readability decide between them.'
  })
  topics[1].ex.code({
    level: 3,
    prompt: 'Read a number and print POSITIVE, NEGATIVE or ZERO.',
    cases: [
      { input: '5', output: 'POSITIVE' },
      { input: '-3', output: 'NEGATIVE' },
      { input: '0', output: 'ZERO' }
    ],
    stdin: true,
    solution: '#include <iostream>\nusing namespace std;\nint main() {\n    int n;\n    cin >> n;\n    if (n > 0)\n        cout << "POSITIVE" << endl;\n    else if (n < 0)\n        cout << "NEGATIVE" << endl;\n    else\n        cout << "ZERO" << endl;\n    return 0;\n}',
    hint: 'Three outcomes need two conditions and a final else.',
    hint2: 'Worked example with different values: input -8 prints NEGATIVE.',
    explanation: 'The branch order handles positives, negatives, then exactly zero.'
  })

  topics[2].ex.predict({
    level: 2,
    prompt: 'What does this program print?',
    code: '#include <iostream>\nusing namespace std;\nint main() {\n    int total = 0;\n    for (int i = 1; i <= 5; i++)\n        total += i;\n    cout << total << endl;\n    return 0;\n}',
    answer: '15',
    choices: ['10', '15', '20', '5'],
    hint: 'The loop runs for i = 1 up to and including 5.',
    explanation: '1 + 2 + 3 + 4 + 5 = 15.'
  })
  topics[2].ex.arrange({
    level: 2,
    prompt: 'Arrange these lines into a function that doubles its argument, plus two calls.',
    lines: ['int double_it(int n) {', '    return n * 2;', '}', 'cout << double_it(4) << endl;', 'cout << double_it(10) << endl;'],
    hint: 'Define the function before calling it.',
    explanation: 'The function must exist before use; the calls print 8 and 20.'
  })
  topics[2].ex.trace({
    level: 3,
    prompt: 'Watch the reference update the caller’s variable.',
    code: 'int main() {\n    int sum = 0;\n    accumulate(3, sum);\n    cout << sum << endl;\n    return 0;\n}',
    table: [
      { line: 2, vars: { sum: '0' }, note: 'before the call' },
      { line: 3, vars: { sum: '6' }, note: 'inside accumulate: 1 + 2 + 3 added through the reference' },
      { line: 4, vars: { sum: '6' }, note: 'back in main — the change stuck' }
    ],
    asks: [
      { question: 'What value does sum hold right after the call returns?', answer: '6' },
      { question: 'Because sum is passed by …, the function updates the caller’s own variable.', answer: 'reference' }
    ],
    hint: 'accumulate adds 1 + 2 + 3 into its total parameter.',
    explanation: 'A reference parameter aliases the caller’s variable, so the function’s additions are visible after the call.'
  })
  topics[2].ex.code({
    level: 3,
    prompt: 'Read N and print the sum 1 + 2 + … + N.',
    cases: [
      { input: '5', output: '15' },
      { input: '10', output: '55' }
    ],
    stdin: true,
    solution: '#include <iostream>\nusing namespace std;\nint main() {\n    int n;\n    cin >> n;\n    int total = 0;\n    for (int i = 1; i <= n; i++)\n        total += i;\n    cout << total << endl;\n    return 0;\n}',
    hint: 'Accumulate with a running total from 1 to n.',
    hint2: 'Worked example with different values: N = 4 gives 10.',
    explanation: 'The loop adds each value from 1 through N into total.'
  })

  topics[3].ex.quiz({
    level: 2,
    prompt: 'What does a class combine?',
    options: [
      'Data members and the functions that operate on them',
      'Only global variables',
      'Loops and conditions',
      'Two programs into one'
    ],
    answer: 0,
    hint: 'A class models one kind of thing in the problem.',
    explanation: 'A class bundles the state (data) and behaviour (member functions) of one kind of object.'
  })
  topics[3].ex.predict({
    level: 3,
    prompt: 'What does this program print?',
    answer: '2',
    code: '#include <iostream>\nusing namespace std;\nclass Counter {\n    int value;\npublic:\n    Counter() { value = 0; }\n    void increment() { value++; }\n    int get() { return value; }\n};\nint main() {\n    Counter c;\n    c.increment();\n    c.increment();\n    cout << c.get() << endl;\n    return 0;\n}',
    hint: 'Each call to increment adds one to the object’s own state.',
    explanation: 'The constructor zeroes value; two increments make it 2; get reports 2.'
  })
  topics[3].ex.match({
    level: 3,
    prompt: 'Match each STL container to the job it does best.',
    pairs: [
      { left: 'vector', right: 'A growable array of values in order' },
      { left: 'map', right: 'Key → value lookups' },
      { left: 'set', right: 'Uniqueness with fast membership tests' }
    ],
    hint: 'Ask what question the container answers fastest.',
    explanation: 'vector answers "what is at this position?", map answers "what is behind this key?", set answers "have we seen this?".'
  })
  topics[3].ex.code({
    level: 3,
    prompt: 'Read n, then n numbers, and print the largest.',
    cases: [
      { input: '4\n3 9 2 7', output: '9' },
      { input: '1\n-5', output: '-5' }
    ],
    stdin: true,
    solution: '#include <iostream>\nusing namespace std;\nint main() {\n    int n;\n    cin >> n;\n    int best = 0;\n    for (int i = 0; i < n; i++) {\n        int v;\n        cin >> v;\n        if (i == 0 || v > best)\n            best = v;\n    }\n    cout << best << endl;\n    return 0;\n}',
    hint: 'Seed the running best from the first value read.',
    hint2: 'Worked example with different values: 8 2 leaves best at 8.',
    explanation: 'The first value seeds best; later values replace it only when larger — so negatives work too.'
  })

  topics[4].ex.quiz({
    level: 3,
    prompt: 'What is the main promise of RAII?',
    options: [
      'Resources acquired in a constructor are released in the destructor, automatically at scope exit',
      'Programs run without a heap',
      'All classes become templates',
      'Compilers optimize loops'
    ],
    answer: 0,
    hint: 'Think about object lifetime and cleanup.',
    explanation: 'RAII ties resource lifetime to object lifetime: cleanup happens when the object goes out of scope — even during exceptions.'
  })
  topics[4].ex.compare({
    level: 4,
    prompt: 'Two ways to hold one heap-allocated int. Which is safer and why?',
    a: {
      label: 'Solution A',
      code: 'auto p = make_unique<int>(42);\nuse(*p);\n// no delete needed'
    },
    b: {
      label: 'Solution B',
      code: 'int *p = new int(42);\nuse(*p);\n// … many branches later …\ndelete p;'
    },
    options: [
      'A — the smart pointer frees the memory at scope exit on every path, including early returns and exceptions',
      'B — manual delete is faster',
      'Both are equally safe',
      'A — because new is forbidden in modern C++'
    ],
    answer: 0,
    hint: 'Count the paths through B that forget the delete.',
    explanation: 'Manual delete must run on every exit path; unique_ptr runs it exactly once at scope exit, whatever happens.'
  })
  topics[4].ex.explain({
    level: 4,
    prompt: 'Explain why passing a large std::vector by value can hurt, and what to do instead.',
    modelAnswer:
      'Passing by value copies every element, costing time and memory each call. Pass by const reference (const vector<int> &v) to let the function read the original with no copy; use a plain reference only when the function must modify the caller’s vector.',
    hint: 'What does the copy constructor do to a vector argument?',
    explanation: 'const reference gives read-only access with zero copying — the standard choice for large read-only inputs.'
  })

  topics[5].ex.debug({
    level: 5,
    prompt: 'This function should return the largest value but has an ownership bug. Find it.',
    code: 'int *biggest(vector<int> &v) {\n    int *best = &v[0];\n    for (int &x : v)\n        if (x > *best)\n            best = &x;\n    return best;\n}\nint main() {\n    vector<int> data = {3, 9, 2};\n    int *p = biggest(data);\n    data.clear();\n    cout << *p << endl;\n}',
    bugLine: 12,
    lineChoices: [2, 4, 11, 12],
    reasons: [
      'Line 12 reads through p after data.clear() released the storage the pointer refers to',
      'Line 2 must use new',
      'Line 4 should compare with >=',
      'Line 11 should copy the vector'
    ],
    reasonAnswer: 0,
    fix: 'Use the value before clearing data, or copy it: int result = *p;',
    hint: 'What does clear() do to the memory that best points into?',
    hint2: 'Worked example with different values: printing before clear() would show 9 correctly.',
    explanation: 'The pointer references storage inside the vector; clearing frees that storage, so the later read is a dangling reference.'
  })
  topics[5].ex.code({
    level: 5,
    prompt: 'Read n and n scores (space-separated on one line), then print the total and the best on one line.',
    cases: [
      { input: '3\n7 9 8', output: '24 9' },
      { input: '1\n5', output: '5 5' }
    ],
    stdin: true,
    solution: '#include <iostream>\nusing namespace std;\nint main() {\n    int n;\n    cin >> n;\n    int total = 0, best = 0;\n    for (int i = 0; i < n; i++) {\n        int v;\n        cin >> v;\n        total += v;\n        if (i == 0 || v > best)\n            best = v;\n    }\n    cout << total << " " << best << endl;\n    return 0;\n}',
    hint: 'Track two accumulators in one pass.',
    hint2: 'Worked example with different values: 4 and 6 print "10 6".',
    explanation: 'One loop accumulates the total and keeps the running best.'
  })
  topics[5].ex.explain({
    level: 5,
    prompt: 'A teammate asks you to review a class that manages a raw FILE* handle. What ownership rules do you insist on?',
    modelAnswer:
      'The class should follow the Rule of Three/Five: if it owns the handle, define destructor, copy constructor, copy assignment (and move versions) or delete copying outright. The destructor calls fclose exactly once; moves transfer the handle and null the source; no two objects ever own the same handle. Better still, wrap it in a unique_ptr with a custom deleter.',
    hint: 'One owner, one release — and define what copying means.',
    explanation: 'Owning a raw resource means every special member function must be written or deleted; RAII wrappers make this automatic.'
  })

  /* ================================================================ */
  /* Phase 2 expansion — four new topics across the learning path     */
  /* ================================================================ */

  topics.push(
    topic('cpp', 'foundation', 'strings-and-cin', 'Strings and cin', 14, {
      title: 'Reading text the right way',
      summary: 'std::string is a first-class type — but cin >> and getline answer different questions about input.',
      paragraphs: [
        'cin >> name reads one whitespace-separated token: it stops at the first space, so "Ada Lovelace" becomes just "Ada". getline(cin, name) reads the whole line, spaces included, up to the newline. Choosing wrong is the classic source of mysteriously empty reads.',
        'A std::string knows its own contents: + concatenates, substr takes a slice, == compares whole texts. Unlike C arrays, strings grow and shrink as you assign them — you never manage their bytes.',
        'Read the input requirements first: a word? cin >>. A sentence or a line? getline. Then the rest of the program can treat text as a value instead of a buffer.'
      ],
      narration:
        'The extraction operator reads one word and stops at the space, so only Ada makes it into the name. getline reads everything up to the end of the line, including spaces. Strings themselves are values: concatenation with plus joins them, and substr extracts a piece without touching the original.',
      example: {
        code: '#include <iostream>\n#include <string>\nusing namespace std;\nint main() {\n    string first, last;\n    cin >> first >> last;\n    cout << first << " + " << last << endl;\n    return 0;\n}',
        output: 'Grace + Hopper',
        narration:
          'Two extractions read two whitespace-separated words from the same line. The plus sign builds a new string that joins them with a plus in between, which is what gets printed.'
      },
      takeaways: [
        'cin >> stops at whitespace; getline reads the whole line.',
        'std::string supports +, substr and == directly.',
        'Pick the reader based on the input shape, not habit.'
      ]
    }),

    topic('cpp', 'logical', 'boolean-expressions', 'Boolean expressions', 14, {
      title: 'Conditions are values too',
      summary: 'Short-circuit operators, the ternary operator and honest precedence make conditions compact and safe.',
      paragraphs: [
        '&& and || evaluate left to right and stop once the answer is decided: with a == 0, the right side of a && (5 / a > 0) never runs. Use that guard instead of wrapping every risky expression in an extra if.',
        'The ternary cond ? x : y is an expression that yields one of two values — perfect inside an assignment or a stream, awkward when both branches do real work. Precedence matters: && binds tighter than ||, so a || b && c means a || (b && c).',
        'Assignment inside a condition (if (x = 5)) compiles with a warning and always runs — the classic bug. Compare with ==, and let the compiler warnings be part of your reading routine.'
      ],
      narration:
        'The condition uses short-circuit evaluation: when the left side is false, the right side never executes, so there is no division by zero. The ternary operator picks one of two values based on a condition, and can be used anywhere a value is expected.',
      example: {
        code: '#include <iostream>\nusing namespace std;\nint main() {\n    int n = -3;\n    cout << (n >= 0 ? "nonneg" : "neg") << endl;\n    return 0;\n}',
        output: 'neg',
        narration:
          'The condition asks whether n is non-negative. It is not, so the ternary yields the second text, neg, which is printed. The whole question and answer live in one expression.'
      },
      takeaways: [
        '&& and || stop early — the right side may never run.',
        '?: yields a value; keep it short.',
        '= inside if is assignment, not comparison.'
      ]
    }),

    topic('cpp', 'solving', 'recursion-and-tracing', 'Recursion and call tracing', 16, {
      title: 'Solving smaller copies of the problem',
      summary: 'A recursive function calls itself on a smaller input until a base case answers directly — then the stack unwinds.',
      paragraphs: [
        'Every recursive function needs two parts: a base case that stops the descent (n == 0 returns 1) and a recursive step that moves toward it (n * f(n - 1)). Without the base case the calls never end and the stack overflows.',
        'Each call gets its own frame with its own copy of the parameters. Tracing means drawing these frames: f(4) waits for f(3), which waits for f(2) — and only when the base case answers do the multiplications actually happen, on the way back up.',
        'Recursion mirrors how you would explain the problem out loud ("the sum of 1..n is n plus the sum of 1..n-1"), which is why it maps so cleanly onto tree and graph problems. The cost is the stack: depth equals the number of pending calls.'
      ],
      narration:
        'The function asks the same question about a smaller number each time, until it reaches zero and answers one. Then each waiting frame multiplies its own value with the answer coming back: one, two, six, twenty four. The frames exist on the call stack and disappear as the answers return.',
      example: {
        code: '#include <iostream>\nusing namespace std;\nint sum(int n) {\n    if (n <= 0) return 0;\n    return n + sum(n - 1);\n}\nint main() {\n    cout << sum(4) << endl;\n    return 0;\n}',
        output: '10',
        narration:
          'sum of four calls sum of three, which calls sum of two, then sum of one, then sum of zero. Zero answers zero, and each frame adds its own n on the way back: ten in total.'
      },
      takeaways: [
        'Base case first — it is what stops the descent.',
        'Each call has its own frame and its own parameters.',
        'The real work often happens while unwinding.'
      ]
    }),

    topic('cpp', 'core', 'vectors-and-arrays', 'Vectors and arrays', 15, {
      title: 'Containers that grow with the data',
      summary: 'Arrays have fixed size; vectors manage their own memory and still give O(1) indexing.',
      paragraphs: [
        'A built-in array has a size baked in at compile time: int a[3] will never hold four values. std::vector<int> starts empty, grows with push_back, and keeps elements in order with v[i] indexing that costs about the same as a raw array access.',
        'v.size() tells you how many elements are inside — use it as the loop bound, not a guessed constant. The classic bug is i <= v.size(), which reads one past the end; loops should run while i < v.size().',
        'Range-for (for (int x : v)) is the clean way to visit every element when you do not need the index. Choose arrays when the size is a compile-time constant; choose vectors when the data decides the size at runtime.'
      ],
      narration:
        'The vector starts empty, grows as we push values, and answers v of zero and v of one with the stored numbers. Size reports how many are inside. The loop bound uses less than size, never less than or equal — one past the end is out of bounds.',
      example: {
        code: '#include <iostream>\n#include <vector>\nusing namespace std;\nint main() {\n    vector<int> v;\n    v.push_back(3);\n    v.push_back(9);\n    cout << v[0] + v[1] << " " << v.size() << endl;\n    return 0;\n}',
        output: '12 2',
        narration:
          'Two push_back calls grow the vector to two elements. Indexing reads them for the sum, and size reports two — both printed on one line.'
      },
      takeaways: [
        'Vectors grow; raw arrays do not.',
        'Loop while i < v.size() — never <=.',
        'Range-for visits elements when the index is not needed.'
      ]
    })
  )

  /* ---------- strings and cin ---------- */
  topics[6].ex.quiz({
    level: 1,
    prompt: 'What does cin >> s read when the line is "Ada Lovelace"?',
    options: ['"Ada"', '"Ada Lovelace"', '" — nothing, because of the space', '"Lovelace"'],
    answer: 0,
    hint: 'The extraction operator stops at whitespace.',
    explanation: 'cin >> reads one token and leaves the rest of the line for the next read — only "Ada" is stored.'
  })
  topics[6].ex.truefalse({
    level: 2,
    prompt: 'Judge the claim: with input "Ada Lovelace", cin >> first stops after "Ada" and leaves " Lovelace" in the buffer for the next read.',
    code: 'string first, last;\ncin >> first;\ncin >> last;',
    answer: true,
    hint: 'Extraction continues from where the previous one stopped.',
    explanation: 'The first extraction consumes "Ada" and the space stays put; the second reads "Lovelace" — the claim is correct.'
  })
  topics[6].ex.predict({
    level: 2,
    prompt: 'What does this program print?',
    answer: 'Code',
    code: '#include <iostream>\n#include <string>\nusing namespace std;\nint main() {\n    string s = "CodeLook";\n    cout << s.substr(0, 4) << endl;\n    return 0;\n}',
    hint: 'substr takes characters from position 0 up to (but not including) 4.',
    hint2: 'Worked example with different values: s.substr(1, 3) of "abcdef" is "bcd".',
    explanation: 'Positions 0 through 3 are C, o, d, e — four characters starting at zero.'
  })
  topics[6].ex.predict({
    level: 2,
    prompt: 'What does this program print?',
    answer: 'fortest',
    code: '#include <iostream>\n#include <string>\nusing namespace std;\nint main() {\n    string a = "for";\n    string b = a + "test";\n    cout << b << endl;\n    return 0;\n}',
    hint: '+ builds a new string from the pieces.',
    explanation: 'Concatenation joins "for" and "test" into one new string, printed as fortest.'
  })
  topics[6].ex.fill({
    level: 2,
    prompt: 'Complete the read so the whole line (spaces included) lands in s.',
    code: 'string s;\n{{0}}(cin, s);',
    blanks: [{ choices: ['getline', 'cin', 'read'], answer: 'getline' }],
    hint: 'cin >> would stop at the first space.',
    explanation: 'getline(cin, s) reads until the newline; cin >> s would only read one word.'
  })
  topics[6].ex.step({
    level: 3,
    prompt: 'The input line is "5 9". The first read just finished. What happens next?',
    code: 'int n, m;\ncin >> n;\ncin >> m;\ncout << n + m;',
    state: 'cin >> n has read 5; the cursor sits after the space',
    options: [
      'cin >> m reads 9 and the program prints 14',
      'cin >> m reads "5 9" again',
      'An error: the line is already consumed',
      'cout runs before m is read'
    ],
    answer: 0,
    hint: 'Extraction continues from where the previous read stopped.',
    explanation: 'Each >> resumes from the current buffer position: m gets 9, and 5 + 9 prints 14.'
  })
  topics[6].ex.match({
    level: 2,
    prompt: 'Match each reader to its behaviour.',
    pairs: [
      { left: 'cin >> s', right: 'Stops at the first whitespace' },
      { left: 'getline(cin, s)', right: 'Reads the whole line including spaces' },
      { left: 's.substr(0, 2)', right: 'Takes the first two characters as a new string' }
    ],
    hint: 'One is a word reader, one is a line reader, one slices.',
    explanation: '>> reads a token, getline reads a line, substr copies a piece of an existing string.'
  })
  topics[6].ex.code({
    level: 3,
    prompt: 'Read a number n and print a line of exactly n stars.',
    cases: [
      { input: '3', output: '***' },
      { input: '0', output: '' }
    ],
    stdin: true,
    solution: '#include <iostream>\nusing namespace std;\nint main() {\n    int n;\n    cin >> n;\n    for (int i = 0; i < n; i++)\n        cout << "*";\n    cout << endl;\n    return 0;\n}',
    starter: '#include <iostream>\nusing namespace std;\nint main() {\n    int n;\n    cin >> n;\n    // print exactly n stars on one line\n    return 0;\n}',
    hint: 'A loop from 0 to n - 1 prints one star per pass.',
    hint2: 'Worked example with different values: n = 0 prints an empty line.',
    explanation: 'The loop body runs n times, each time writing one star, and endl finishes the line.'
  })
  topics[6].ex.multiselect({
    level: 2,
    prompt: 'Which statements about reading text are true?',
    options: [
      'cin >> s stops at the first space',
      'getline(cin, s) reads up to the newline',
      'cin >> s leaves the newline in the buffer',
      'cin >> s reads an entire line of words'
    ],
    answers: [0, 1, 2],
    hint: 'One of the four describes getline\'s job, not cin >>\'s.',
    hint3: 'Think about where each read stops, and what it leaves behind.',
    explanation: '>> reads one token and leaves the newline; getline consumes through the newline. Reading a whole line is getline\'s job.'
  })

  /* ---------- boolean expressions ---------- */
  topics[7].ex.quiz({
    level: 2,
    prompt: 'In `a || b && c`, which part is evaluated first?',
    options: ['b && c, because && binds tighter than ||', 'a || b, because || reads first', 'Both run in parallel', 'It is undefined'],
    answer: 0,
    hint: 'Precedence decides grouping, just like arithmetic.',
    explanation: '&& has higher precedence, so the expression means a || (b && c).'
  })
  topics[7].ex.predict({
    level: 2,
    prompt: 'What does this program print?',
    answer: 'neg',
    code: '#include <iostream>\nusing namespace std;\nint main() {\n    int n = -3;\n    cout << (n >= 0 ? "nonneg" : "neg") << endl;\n    return 0;\n}',
    hint: 'The ternary picks the first value when the condition is true.',
    explanation: '-3 is not >= 0, so the condition is false and the second value, neg, is printed.'
  })
  topics[7].ex.truefalse({
    level: 2,
    prompt: 'Judge the claim: this expression yields 0 and never divides by zero.',
    code: 'int a = 0;\nint r = a && (5 / a > 0);',
    answer: true,
    hint: 'What does && do once the left side is false?',
    explanation: 'a is false, && short-circuits, the division never executes, and r is 0 — the claim is correct.'
  })
  topics[7].ex.step({
    level: 3,
    prompt: 'The condition below is about to run with x = 0. What happens next?',
    code: 'int x = 0;\nint y = 4;\nif (x > 0 && y / x > 0) {\n    cout << "safe";\n}',
    state: 'x > 0 has just evaluated to false',
    options: [
      'y / x is skipped entirely — no division happens',
      'y / x runs and the program crashes',
      'Both sides always run in C++',
      'The body runs because y is positive'
    ],
    answer: 0,
    hint: 'This is exactly what short-circuiting protects you from.',
    explanation: 'Once the left side is false, && stops: the right side, including the division, is never evaluated.'
  })
  topics[7].ex.debug({
    level: 3,
    prompt: 'This always prints "big" no matter what the user types. Find the bug.',
    code: '#include <iostream>\nusing namespace std;\nint main() {\n    int n;\n    cin >> n;\n    if (n = 5) {\n        cout << "big" << endl;\n    } else {\n        cout << "small" << endl;\n    }\n    return 0;\n}',
    bugLine: 6,
    lineChoices: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    reasons: [
      'Line 6 assigns 5 to n instead of comparing — assignment yields 5, which is always true',
      'Line 4 should use cin.get instead of cin',
      'Line 7 is unreachable and should be removed',
      'Line 9 returns before printing'
    ],
    reasonAnswer: 0,
    fix: 'if (n == 5)',
    hint: 'Look closely at the operator inside the if.',
    hint2: 'Worked example with different values: with input 9 the condition still "passes" — because it is not a condition at all.',
    explanation: '= assigns and the value 5 converts to true; == compares. One character changes a question into an action.'
  })
  topics[7].ex.fill({
    level: 2,
    prompt: 'Complete the ternary so negative numbers print "neg".',
    code: 'int n;\ncin >> n;\ncout << (n > 0 ? "pos" : {{0}}) << endl;',
    blanks: [{ choices: ['"neg"', 'neg', '0'], answer: '"neg"' }],
    hint: 'Both branches of ?: must be values of the same kind.',
    explanation: 'The false branch must be a string literal — quotes included — so both sides are text.'
  })
  topics[7].ex.code({
    level: 3,
    prompt: 'Read a number and clamp it into the range 0..100: print 0 if it is below, 100 if it is above, otherwise the number itself.',
    cases: [
      { input: '150', output: '100' },
      { input: '-5', output: '0' },
      { input: '50', output: '50' }
    ],
    stdin: true,
    solution: '#include <iostream>\nusing namespace std;\nint main() {\n    int n;\n    cin >> n;\n    if (n < 0)\n        cout << 0 << endl;\n    else if (n > 100)\n        cout << 100 << endl;\n    else\n        cout << n << endl;\n    return 0;\n}',
    starter: '#include <iostream>\nusing namespace std;\nint main() {\n    int n;\n    cin >> n;\n    // clamp n into 0..100 and print the result\n    return 0;\n}',
    hint: 'Three outcomes need two conditions plus a final else.',
    hint2: 'Worked example with different values: input 101 prints 100.',
    explanation: 'The branch order handles below range, above range, then the values already inside.'
  })
  topics[7].ex.multiselect({
    level: 2,
    prompt: 'Which of these are comparison (relational) operators?',
    options: ['==', '<=', '!=', '='],
    answers: [0, 1, 2],
    hint: 'One of the four performs an action rather than asking a question.',
    hint3: 'Comparison operators yield true or false; one of these yields the assigned value.',
    explanation: '==, <= and != compare. = assigns — inside an if it is a famous bug.'
  })

  /* ---------- recursion and call tracing ---------- */
  topics[8].ex.recursion({
    level: 3,
    prompt: 'Follow the calls and predict what this program prints.',
    code: 'int f(int n) {\n    if (n == 0) return 1;\n    return n * f(n - 1);\n}\nint main() {\n    cout << f(4) << endl;\n    return 0;\n}',
    answer: '24',
    choices: ['4', '12', '24', '120'],
    hint: 'Draw the call tree from f(4) down to f(0), then unwind.',
    hint2: 'Worked example with different values: f(3) = 3 × 2 × 1 × 1 = 6.',
    explanation: 'f(4) = 4 × f(3) = 4 × 3 × f(2) = … = 4 × 3 × 2 × 1 × 1 = 24, with f(0) returning 1.'
  })
  topics[8].ex.predict({
    level: 3,
    prompt: 'What does this program print?',
    answer: '10',
    code: '#include <iostream>\nusing namespace std;\nint sum(int n) {\n    if (n <= 0) return 0;\n    return n + sum(n - 1);\n}\nint main() {\n    cout << sum(4) << endl;\n    return 0;\n}',
    hint: 'sum(4) = 4 + sum(3), and so on down to sum(0).',
    hint2: 'Worked example with different values: sum(1) = 1.',
    explanation: '4 + 3 + 2 + 1 + 0 = 10.'
  })
  topics[8].ex.trace({
    level: 3,
    prompt: 'Trace the frames of f(3) for the factorial below.',
    code: 'int f(int n) {\n    if (n == 0) return 1;\n    return n * f(n - 1);\n}\n// f(3) is called',
    table: [
      { line: 3, vars: { frame: 'f(3)', waiting: 'n = 3' }, note: 'f(3) calls f(2)' },
      { line: 3, vars: { frame: 'f(2)', waiting: 'n = 2' }, note: 'f(2) calls f(1)' },
      { line: 3, vars: { frame: 'f(0)', waiting: 'n = 0' }, note: 'base case returns 1' },
      { line: 3, vars: { frame: 'unwind', result: '6' }, note: '1 × 1 × 2 × 3' }
    ],
    asks: [
      { question: 'Which call hits the base case first?', answer: 'f(0)' },
      { question: 'What does f(3) finally return?', answer: '6' }
    ],
    hint: 'The deepest frame answers first, then each waiting frame multiplies.',
    explanation: 'f(0) returns 1 immediately; f(1) returns 1 × 1, f(2) returns 2 × 1, f(3) returns 3 × 2 = 6.'
  })
  topics[8].ex.step({
    level: 3,
    prompt: 'f(5) has just been called and n is not yet 0. What happens next?',
    code: 'int f(int n) {\n    if (n == 0) return 1;\n    return n * f(n - 1);\n}',
    state: 'a new frame for f(5) exists with n = 5',
    options: [
      'A new frame for f(4) is created on top of f(5)',
      'f(5) returns 5 immediately',
      'The base case runs and returns 1',
      'The program ends — recursion has no frames'
    ],
    answer: 0,
    hint: 'Each call must wait for the answer of the next one.',
    explanation: 'The recursive line calls f(n - 1), pushing another frame until n reaches 0.'
  })
  topics[8].ex.arrange({
    level: 3,
    prompt: 'Arrange the recursive factorial into working order.',
    lines: [
      'int f(int n) {',
      '    if (n == 0) return 1;',
      '    return n * f(n - 1);',
      '}'
    ],
    hint: 'The guard must be checked before the recursive call.',
    explanation: 'Opening line, base case, recursive step, closing brace — check before you recurse.'
  })
  topics[8].ex.code({
    level: 3,
    prompt: 'Read n and print 1 + 2 + … + n using a recursive function.',
    cases: [
      { input: '4', output: '10' },
      { input: '1', output: '1' }
    ],
    stdin: true,
    solution: '#include <iostream>\nusing namespace std;\nint sum(int n) {\n    if (n <= 0) return 0;\n    return n + sum(n - 1);\n}\nint main() {\n    int n;\n    cin >> n;\n    cout << sum(n) << endl;\n    return 0;\n}',
    starter: '#include <iostream>\nusing namespace std;\nint sum(int n) {\n    // base case and recursive step\n}\nint main() {\n    int n;\n    cin >> n;\n    cout << sum(n) << endl;\n    return 0;\n}',
    hint: 'sum(n) = n + sum(n - 1), with sum(0) = 0.',
    hint2: 'Worked example with different values: sum(3) prints 6.',
    explanation: 'The base case stops the descent at 0; each frame adds its own n on the way back.'
  })
  topics[8].ex.fill({
    level: 3,
    prompt: 'Complete the base case so the recursion stops at zero.',
    code: 'int f(int n) {\n    if (n == {{0}}) return 1;\n    return n * f(n - 1);\n}',
    blanks: [{ choices: ['0', '1', 'n'], answer: '0' }],
    hint: 'The recursive call subtracts 1 each time — where does it land?',
    explanation: 'n reaches 0, so the guard n == 0 answers directly and the calls start unwinding.'
  })
  topics[8].ex.compare({
    level: 4,
    prompt: 'Compare the iterative and recursive factorial.',
    a: { label: 'Solution A', code: 'int r = 1;\nfor (int i = 2; i <= n; i++)\n    r *= i;\nreturn r;' },
    b: { label: 'Solution B', code: 'if (n == 0) return 1;\nreturn n * f(n - 1);' },
    options: [
      'Both do about n multiplications; B additionally keeps n stack frames alive',
      'A is O(n) and B is O(n²)',
      'B is faster because it returns earlier',
      'They use exactly the same memory'
    ],
    answer: 0,
    hint: 'Count the multiplications, then count what each version keeps in memory.',
    explanation: 'Work is the same order; the price of recursion is the pending frames on the stack.'
  })

  /* ---------- vectors and arrays ---------- */
  topics[9].ex.arraylab({
    level: 2,
    prompt: 'Work the vector like an array: set index 1 to 7, insert 2 at index 0, then remove index 2.',
    start: ['4', '1', '9'],
    ops: [
      { op: 'update', index: 1, value: '7' },
      { op: 'insert', index: 0, value: '2' },
      { op: 'remove', index: 2 }
    ],
    hint: 'After the insert, every index shifts right by one.',
    hint2: 'Worked example with different values: after the update the vector is 4, 7, 9.',
    explanation: 'Update gives 4,7,9; inserting 2 at the front gives 2,4,7,9; removing index 2 drops the 7 — leaving 2,4,9.'
  })
  topics[9].ex.predict({
    level: 2,
    prompt: 'What does this program print?',
    answer: '12 2',
    code: '#include <iostream>\n#include <vector>\nusing namespace std;\nint main() {\n    vector<int> v;\n    v.push_back(3);\n    v.push_back(9);\n    cout << v[0] + v[1] << " " << v.size() << endl;\n    return 0;\n}',
    hint: 'Two push_backs mean two elements.',
    explanation: '3 + 9 = 12 and the size is 2 — both printed on one line.'
  })
  topics[9].ex.quiz({
    level: 2,
    prompt: 'What makes std::vector different from a built-in array?',
    options: [
      'It grows and shrinks at runtime while keeping indexed access',
      'It stores only characters',
      'It cannot be looped over',
      'It requires a fixed size chosen at compile time'
    ],
    answer: 0,
    hint: 'push_back is the clue.',
    explanation: 'Vectors manage their own memory and resize on demand — the fixed size belongs to raw arrays.'
  })
  topics[9].ex.fill({
    level: 2,
    prompt: 'Complete the statement so x joins the end of the vector.',
    code: 'vector<int> v;\nint x = 5;\nv.{{0}}(x);',
    blanks: [{ choices: ['push_back', 'pop', 'insert'], answer: 'push_back' }],
    hint: 'The name says where the value goes.',
    explanation: 'push_back appends one element, growing the vector by one.'
  })
  topics[9].ex.code({
    level: 3,
    prompt: 'Read n, then n numbers, and print the largest using a vector.',
    cases: [
      { input: '4\n3 9 2 7', output: '9' },
      { input: '1\n-5', output: '-5' }
    ],
    stdin: true,
    solution: '#include <iostream>\n#include <vector>\nusing namespace std;\nint main() {\n    int n;\n    cin >> n;\n    vector<int> v;\n    for (int i = 0; i < n; i++) {\n        int x;\n        cin >> x;\n        v.push_back(x);\n    }\n    int best = v[0];\n    for (int i = 1; i < (int)v.size(); i++)\n        if (v[i] > best) best = v[i];\n    cout << best << endl;\n    return 0;\n}',
    starter: '#include <iostream>\n#include <vector>\nusing namespace std;\nint main() {\n    int n;\n    cin >> n;\n    vector<int> v;\n    // read n values into v, then print the largest\n    return 0;\n}',
    hint: 'Fill the vector first, then scan it with a running best.',
    hint2: 'Worked example with different values: "2 8" leaves best at 8.',
    explanation: 'push_back collects the values; the second loop keeps the largest seen so far.'
  })
  topics[9].ex.debug({
    level: 3,
    prompt: 'This program crashes when the vector has any elements. Find the bug.',
    code: '#include <iostream>\n#include <vector>\nusing namespace std;\nint main() {\n    vector<int> v;\n    v.push_back(4);\n    v.push_back(1);\n    for (int i = 0; i <= v.size(); i++)\n        cout << v[i] << endl;\n    return 0;\n}',
    bugLine: 8,
    lineChoices: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    reasons: [
      'Line 8 uses <= with size(), so the last iteration reads one past the end',
      'Line 6 should use pop_back instead of push_back',
      'Line 7 must start at 1',
      'Line 9 returns before the loop finishes'
    ],
    reasonAnswer: 0,
    fix: 'i < v.size()',
    hint: 'Valid indices run from 0 to size() - 1.',
    hint2: 'Worked example with different values: with size 2, i takes 0, 1, 2 — and index 2 does not exist.',
    explanation: 'size() is the count, not the last index: the loop must stop before it, with <.'
  })
  topics[9].ex.step({
    level: 3,
    prompt: 'A range-for is visiting {2, 5}. It has just printed 2. What happens next?',
    code: 'vector<int> v;\nv.push_back(2);\nv.push_back(5);\nfor (int x : v)\n    cout << x << " ";',
    state: 'x is 2 and has been printed',
    options: [
      'x becomes 5, prints 5, then the loop ends',
      'x becomes 2 again — range-for repeats',
      'The loop restarts from the beginning forever',
      'An error: range-for cannot print'
    ],
    answer: 0,
    hint: 'Range-for visits each element exactly once, in order.',
    explanation: 'After the first element the iterator advances to 5; once it passes the end, the loop finishes.'
  })
  topics[9].ex.complexity({
    level: 3,
    prompt: 'What is the time cost of reading v[i] on a vector of n elements?',
    code: 'vector<int> v;\n// … n push_backs …\nint x = v[i];',
    options: ['O(1)', 'O(n)', 'O(log n)', 'O(n²)'],
    answer: 0,
    hint: 'The elements live in one contiguous block — indexing is direct.',
    explanation: 'Vector indexing is constant time: one address calculation, regardless of n.'
  })

  const placement = [
    placementOf({ format: 'quiz', level: 2, prompt: 'Which library provides cout and cin?', options: ['iostream', 'stdio', 'vector', 'string'], answer: 0, hint: 'The name says input/output streams.', explanation: 'iostream declares the standard streams.' }, 'foundation', 'cpp.placement.p1'),
    placementOf({ format: 'predict', answer: '10', level: 2, prompt: 'What does this program print?', code: '#include <iostream>\nusing namespace std;\nint main() {\n    int x = 5;\n    cout << x + x << endl;\n    return 0;\n}', hint: 'x + x adds the value to itself.', explanation: '5 + 5 = 10.' }, 'foundation', 'cpp.placement.p2'),
    placementOf({ format: 'quiz', level: 2, prompt: 'Which operator means "both conditions must hold"?', options: ['&&', '||', '!', '=='], answer: 0, hint: 'One for and, one for or.', explanation: '&& is logical and; || is logical or.' }, 'logical', 'cpp.placement.p3'),
    placementOf({ format: 'predict', answer: 'even', level: 2, prompt: 'What does this program print?', code: '#include <iostream>\nusing namespace std;\nint main() {\n    int x = 8;\n    if (x % 2 == 0)\n        cout << "even" << endl;\n    else\n        cout << "odd" << endl;\n    return 0;\n}', hint: '8 divides evenly by 2.', explanation: '8 % 2 is 0, so even is printed.' }, 'logical', 'cpp.placement.p4'),
    placementOf({ format: 'predict', answer: '10', level: 3, prompt: 'What does this program print?', code: '#include <iostream>\nusing namespace std;\nint main() {\n    int s = 0;\n    for (int i = 1; i <= 4; i++)\n        s += i;\n    cout << s << endl;\n    return 0;\n}', hint: 'The loop includes 4.', explanation: '1 + 2 + 3 + 4 = 10.' }, 'solving', 'cpp.placement.p5'),
    placementOf({ format: 'quiz', level: 2, prompt: 'Passing by int &x lets a function…', options: ["update the caller's variable", 'only read the value', 'slow the program', 'create a copy'], answer: 0, hint: 'A reference is another name for the same variable.', explanation: 'A reference aliases the original, so writes stick.' }, 'solving', 'cpp.placement.p6'),
    placementOf({ format: 'quiz', level: 2, prompt: 'Which container grows dynamically like an array?', options: ['vector', 'enum', 'struct', 'union'], answer: 0, hint: 'The STL dynamic array.', explanation: 'std::vector manages a growable array.' }, 'core', 'cpp.placement.p7'),
    placementOf({ format: 'predict', answer: '6', level: 3, prompt: 'What does this program print?', code: '#include <iostream>\nusing namespace std;\nint main() {\n    int a[3] = {2, 4, 6};\n    cout << a[2] << endl;\n    return 0;\n}', hint: 'Indexing counts from zero.', explanation: 'a[2] is the third value: 6.' }, 'core', 'cpp.placement.p8'),
    placementOf({ format: 'quiz', level: 3, prompt: 'Which smart pointer has exactly one owner?', options: ['unique_ptr', 'shared_ptr', 'raw pointer', 'weak reference'], answer: 0, hint: 'The name describes its ownership.', explanation: 'unique_ptr owns exclusively; shared_ptr shares ownership with a count.' }, 'advanced', 'cpp.placement.p9'),
    placementOf({ format: 'predict', answer: '10', level: 3, prompt: 'What does this program print?', code: '#include <iostream>\nusing namespace std;\nint main() {\n    int n = 3;\n    cout << (n > 2 ? 10 : 20) << endl;\n    return 0;\n}', hint: 'The ternary takes the first value when the condition is true.', explanation: '3 > 2 is true, so the result is 10.' }, 'advanced', 'cpp.placement.p10')
  ]


  topics[7].ex.fix({
    level: 4,
    prompt: 'This clamp prints 150 for input 150 instead of capping at 100. Repair it.',
    cases: [
      { input: '150', output: '100' },
      { input: '-5', output: '0' },
      { input: '50', output: '50' }
    ],
    stdin: true,
    solution: '#include <iostream>\nusing namespace std;\nint main() {\n    int n;\n    cin >> n;\n    if (n < 0)\n        cout << 0 << endl;\n    else if (n > 100)\n        cout << 100 << endl;\n    else\n        cout << n << endl;\n    return 0;\n}',
    broken: '#include <iostream>\nusing namespace std;\nint main() {\n    int n;\n    cin >> n;\n    if (n < 0)\n        cout << 0 << endl;\n    else\n        cout << n << endl;\n    return 0;\n}',
    hint: 'There are three outcomes — the broken version only has two branches.',
    hint2: 'Worked example with different values: input 101 must print 100, not 101.',
    explanation: 'Without the middle branch, values above 100 fall through and print unchanged — the missing else if is the repair.'
  })
  topics[9].ex.memlab({
    level: 3,
    prompt: 'Step through the new, the alias and the delete — then answer.',
    ops: [
      { op: 'alloc', ptr: 'p', bytes: 4 },
      { op: 'store', ptr: 'p', value: '7' },
      { op: 'copy', from: 'p', to: 'q' },
      { op: 'free', ptr: 'q' }
    ],
    asks: [
      {
        question: 'Which pointer is dangling after delete q?',
        answer: 'p',
        choices: ['p', 'q', 'both', 'neither']
      },
      {
        question: 'What address does the first block live at?',
        answer: '0x1000',
        choices: ['0x1000', '0x1010', 'NULL']
      }
    ],
    hint: 'free through one name does not rewrite the copies.',
    hint2: 'Worked example: both names held the same address before the delete.',
    explanation: 'q and p aliased one block; freeing through q leaves p holding the old, now dangling, address 0x1000.'
  })

  placement.push(
    placementOf({
      format: 'truefalse',
      level: 2,
      prompt: 'Judge the claim: "In C++, a && b skips evaluating b when a is false."',
      answer: true,
      hint: 'This is what short-circuit evaluation means.',
      explanation: '&& stops as soon as the result is decided — b never runs when a is false.'
    }, 'logical', 'cpp.placement.p11'),
    placementOf({
      format: 'multiselect',
      level: 2,
      prompt: 'Which statements about std::vector are true?',
      options: [
        'push_back adds an element to the end',
        'v.size() reports how many elements it holds',
        'Its capacity can never change',
        'v[i] accesses the element at position i'
      ],
      answers: [0, 1, 3],
      hint: 'One of the four contradicts what a vector is for.',
      hint3: 'Vectors are exactly the container that manages its own growth.',
      explanation: 'push_back, size and indexing are core vector operations; capacity absolutely can change as the vector grows.'
    }, 'core', 'cpp.placement.p12')
  )


  return { lang: 'cpp', title: 'C++', tagline: 'Performance & software design', topics, placement }
}
