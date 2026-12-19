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

  return { lang: 'cpp', title: 'C++', tagline: 'Performance & software design', topics, placement }
}
