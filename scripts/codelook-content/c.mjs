/**
 * CodeLook curriculum — C track.
 * Code exercises stay inside the teaching-engine subset (validated by tests).
 */
import { topic, placementOf } from '../build-codelook-curriculum.mjs'

export function c() {
  const topics = [
    topic('c', 'foundation', 'variables-and-io', 'First C programs', 12, {
      title: 'C starts from the metal',
      summary: 'printf shows values, scanf reads them, and every value has a declared type and a size.',
      paragraphs: [
        'A C program begins at main. Statements run in order, and printf sends formatted text to the output. The %d placeholder holds a number, %c a character, %f a decimal.',
        'scanf reads typed values into variables. The & in scanf("%d", &n) means "the address of n" — scanf needs to know where to store what it reads.',
        'C makes you declare the type of every variable up front: int for whole numbers, float and double for decimals, char for single characters. The declaration tells the compiler how much memory to reserve.'
      ],
      narration:
        'C declares what a variable holds before using it. Here we create an integer variable named side and store five in it. The printf statement shows the result of multiplying side by itself, so the output is twenty five. The percent d placeholder is where the number goes.',
      example: {
        code: '#include <stdio.h>\nint main(void) {\n    int side = 5;\n    printf("%d\\n", side * side);\n    return 0;\n}',
        output: '25',
        narration:
          'We include the standard input output library so printf is available. Main creates an integer named side holding five, then prints side times side, which is twenty five.'
      },
      takeaways: [
        'Every C variable has a declared type.',
        'printf formats output; scanf reads input into an address.',
        '%d prints whole numbers, %f prints decimals.'
      ]
    }),

    topic('c', 'logical', 'operators-and-decisions', 'Operators and decisions', 14, {
      title: 'Decisions in C',
      summary: 'if, else and the comparison operators turn straight-line code into branching logic.',
      paragraphs: [
        'C conditions use comparisons: >, <, >=, <=, == for equality and != for inequality. The combined operators && (and), || (or) and ! (not) build compound decisions.',
        'A classic C trap: = assigns, == compares. Writing if (x = 5) assigns 5 and treats it as true — almost always a bug.',
        'The ternary operator cond ? a : b is a compact one-line if/else that returns a value.'
      ],
      narration:
        'A condition in C is a question answered true or false. This example checks whether score is at least fifty. It is, so the program prints pass. Remember: one equals sign assigns a value, while two equals signs compare.',
      example: {
        code: '#include <stdio.h>\nint main(void) {\n    int score = 70;\n    if (score >= 50)\n        printf("pass\\n");\n    else\n        printf("fail\\n");\n    return 0;\n}',
        output: 'pass',
        narration:
          'Score is seventy. The condition asks whether score is at least fifty. It is, so the program prints pass and skips the else branch.'
      },
      takeaways: [
        '== compares; = assigns.',
        '&& needs both sides true; || needs one.',
        'Say the rule in English before writing the condition.'
      ]
    }),

    topic('c', 'solving', 'loops-and-functions', 'Loops and functions', 16, {
      title: 'Repeat and reuse',
      summary: 'for and while repeat work; functions name it and let you pass values in and get a result back.',
      paragraphs: [
        'The C for loop carries its plan in one line: for (int i = 1; i <= 5; i++) runs the body once per value of i from 1 to 5. The while loop checks its condition before every pass.',
        'Functions split a program into named pieces. Arguments are passed by value — the function receives a copy — so changing a parameter inside never changes the caller’s variable.',
        'A function that calls itself is recursion. Every recursive function needs a base case: the smallest input it answers directly.'
      ],
      narration:
        'This loop adds the numbers from one to five. Total starts at zero. The loop variable i walks from one to five, and each value is added to total. After the last pass, total holds fifteen. That is accumulation: a running value that grows with each pass.',
      example: {
        code: '#include <stdio.h>\nint main(void) {\n    int total = 0;\n    for (int i = 1; i <= 5; i++)\n        total += i;\n    printf("%d\\n", total);\n    return 0;\n}',
        output: '15',
        narration:
          'Total begins at zero. The loop runs five times, adding one, then two, then three, four and five. When the loop finishes, total holds fifteen, and the program prints it.'
      },
      takeaways: [
        'for (init; condition; update) holds the whole loop plan.',
        'Arguments are copied — pass a pointer to share and change.',
        'Recursion needs a base case.'
      ]
    }),

    topic('c', 'core', 'arrays-and-pointers', 'Arrays and pointers', 16, {
      title: 'Memory you can point at',
      summary: 'Arrays hold many values in a row; pointers hold addresses — the two ideas meet in almost every C program.',
      paragraphs: [
        'An array stores values in consecutive memory cells, addressed from 0: a[0], a[1], … a[n-1]. The last valid index is one less than the size — an easy place for off-by-one bugs.',
        'A pointer holds an address. &x reads the address of x; *p reads the value at the address p holds. Array names act like pointers to their first cell.',
        'C lets arithmetic on pointers: p + 1 moves to the next cell. This power is why C is fast — and why reading one cell too far is undefined behaviour, not a friendly error.'
      ],
      narration:
        'This array holds three numbers in a row. Indexing counts from zero, so a sub one is the middle value, seven. A pointer can hold the address of a variable; the star operator reads the value living at that address.',
      example: {
        code: '#include <stdio.h>\nint main(void) {\n    int a[3] = {2, 7, 4};\n    int *p = &a[1];\n    printf("%d %d\\n", a[1], *p);\n    return 0;\n}',
        output: '7 7',
        narration:
          'The array holds two, seven and four. We point p at the middle cell. Reading a sub one and reading through p give the same value: seven.'
      },
      takeaways: [
        'Array indices run 0 … size-1.',
        '&x is an address; *p is the value at that address.',
        'One cell past the end is undefined behaviour, not an error message.'
      ]
    }),

    topic('c', 'advanced', 'memory-and-structs', 'Memory and structs', 15, {
      title: 'Owning your memory',
      summary: 'malloc reserves heap memory, free returns it, and structs group values into records.',
      paragraphs: [
        'Stack memory disappears when a function returns. Heap memory reserved with malloc lives until free releases it — or until the program ends, if you forget.',
        'Forgetting free causes leaks; freeing twice corrupts the heap; keeping a pointer to freed memory creates a dangling pointer. Ownership discipline — exactly one owner responsible for freeing — prevents all three.',
        'A struct groups related values under one name, like a record: struct Point { int x; int y; }. Structs are passed by value; pass a pointer when the record is large or must be modified.'
      ],
      narration:
        'Malloc reserves a block of memory on the heap and returns a pointer to it. The program is responsible for giving that memory back with free. If you forget, the memory stays reserved — a leak. If you free twice, the allocator can corrupt. A clear owner for every block keeps the program safe.',
      example: {
        code: '#include <stdio.h>\n#include <stdlib.h>\nint main(void) {\n    int *p = malloc(sizeof(int));\n    *p = 42;\n    printf("%d\\n", *p);\n    free(p);\n    return 0;\n}',
        output: '42',
        narration:
          'We reserve space for one integer on the heap and store forty two in it. Printing through the pointer shows forty two. Then free returns the memory to the system.'
      },
      takeaways: [
        'malloc reserves; free returns; exactly one owner frees each block.',
        'Never use memory after freeing it.',
        'Structs group related values into one record.'
      ]
    }),

    topic('c', 'independent', 'build-a-c-project', 'Build and debug a C project', 18, {
      title: 'Ship it carefully',
      summary: 'Real C work is planning inputs and outputs, testing edge cases, and reading warnings like clues.',
      paragraphs: [
        'Start a project by writing down the inputs, the outputs and the data that connects them. Give every variable a name that says what it means.',
        'Edge cases matter more in C than anywhere: empty input, size zero, the maximum buffer size, negative values. Test them before the happy path feels "done".',
        'Compiler warnings are free debugging. -Wall surfaces suspicious code before it becomes a crash. When a crash happens anyway, trace values with printf or a debugger and find the first wrong assumption.'
      ],
      narration:
        'Real projects combine reading input, transforming it and printing results. A clean plan names each step. Warnings from the compiler are hints, not noise. And every program deserves tests at the edges: empty input, one element, the largest allowed values.',
      example: {
        code: '#include <stdio.h>\nint main(void) {\n    int n;\n    scanf("%d", &n);\n    int count = 0;\n    for (int i = 0; i < n; i++) {\n        int v;\n        scanf("%d", &v);\n        if (v % 2 == 0)\n            count++;\n    }\n    printf("%d\\n", count);\n    return 0;\n}',
        output: '2',
        narration:
          'The program reads how many numbers follow, then reads each number and counts the even ones. The count is printed at the end. One pass, clear steps.'
      },
      takeaways: [
        'Plan input, output and data before coding.',
        'Test edges first: empty, one, zero, negative, huge.',
        'Read every compiler warning as a clue.'
      ]
    })
  ]

  topics[0].ex.quiz({
    level: 1,
    prompt: 'What does #include <stdio.h> do?',
    options: [
      'It brings in declarations for functions like printf and scanf',
      'It starts the program',
      'It creates a variable',
      'It repeats a block of code'
    ],
    answer: 0,
    hint: 'printf is defined somewhere — the include file says where.',
    explanation: 'The preprocessor copies in the standard I/O declarations so printf and scanf are known to the compiler.'
  })
  topics[0].ex.predict({
    level: 2,
    prompt: 'What does this program print?',
    answer: '12',
    code: '#include <stdio.h>\nint main(void) {\n    int a = 3;\n    printf("%d\\n", a * 4);\n    return 0;\n}',
    hint: 'Evaluate the expression before printing.',
    explanation: 'a is 3, and 3 × 4 = 12.'
  })
  topics[0].ex.fill({
    level: 2,
    prompt: 'Complete the scanf call so it reads a whole number into n.',
    code: 'int n;\nscanf("%d", {{0}}n);',
    blanks: [{ choices: ['&', '*', 'no operator', '%'], answer: '&' }],
    hint: 'scanf stores what it reads — it needs the address of n.',
    explanation: '&n is the address of n, which is what scanf needs to store the value.'
  })
  topics[0].ex.code({
    level: 2,
    prompt: 'Read a number and print its square.',
    starter: '#include <stdio.h>\nint main(void) {\n    int n;\n    scanf("%d", &n);\n    /* your code */\n    return 0;\n}',
    cases: [
      { input: '5', output: '25' },
      { input: '12', output: '144' }
    ],
    stdin: true,
    solution: '#include <stdio.h>\nint main(void) {\n    int n;\n    scanf("%d", &n);\n    printf("%d\\n", n * n);\n    return 0;\n}',
    hint: 'Multiply the number by itself and print with %d.',
    hint2: 'Worked example with different values: input 10 should print 100.',
    explanation: 'n * n is the square; printf("%d\\n", …) shows it on its own line.'
  })

  topics[1].ex.quiz({
    level: 2,
    prompt: 'What is the difference between = and == in C?',
    options: ['= assigns a value; == compares two values', '= compares; == assigns', 'They are the same', '= works only with ints'],
    answer: 0,
    hint: 'One is an action, the other is a question.',
    explanation: '= stores a value in a variable. == asks whether two values are equal. Using = inside if assigns — a classic bug.'
  })
  topics[1].ex.predict({
    level: 2,
    prompt: 'What does this program print?',
    answer: 'yes',
    code: '#include <stdio.h>\nint main(void) {\n    int x = 7;\n    if (x > 5 && x < 10)\n        printf("yes\\n");\n    else\n        printf("no\\n");\n    return 0;\n}',
    hint: 'Check each comparison, then combine with &&.',
    explanation: '7 is greater than 5 and less than 10 — both sides of && are true, so yes is printed.'
  })
  topics[1].ex.fill({
    level: 3,
    prompt: 'Complete the condition so the program reports adults aged 18 or more.',
    code: 'if (age {{0}} 18)\n    printf("adult\\n");',
    blanks: [{ choices: ['>=', '>', '==', '<'], answer: '>=' }],
    hint: 'The rule includes people who are exactly 18.',
    explanation: '>= includes equality, matching "18 or more".'
  })
  topics[1].ex.compare({
    level: 3,
    prompt: 'Which test is correct for even numbers — and what is wrong with the other?',
    a: { label: 'Solution A', code: 'if (n % 2 == 0)\n    printf("even\\n");' },
    b: { label: 'Solution B', code: 'if (n % 2 = 0)\n    printf("even\\n");' },
    options: [
      'A — B uses = (assignment) where it means to compare with ==',
      'B — assignment is clearer than comparison',
      'Both work identically in C',
      'A — B fails because % cannot be used with 0'
    ],
    answer: 0,
    hint: 'Look character by character at the condition in B.',
    explanation: 'B assigns 0 to n % 2 — which is not even valid as an lvalue and is a logic disaster. Comparing needs ==.'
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
    solution: '#include <stdio.h>\nint main(void) {\n    int n;\n    scanf("%d", &n);\n    if (n > 0)\n        printf("POSITIVE\\n");\n    else if (n < 0)\n        printf("NEGATIVE\\n");\n    else\n        printf("ZERO\\n");\n    return 0;\n}',
    hint: 'Three outcomes: two conditions and a final else.',
    hint2: 'Worked example with different values: input -8 should print NEGATIVE.',
    explanation: 'The if handles positives, else if handles negatives, and the final else catches exactly zero.'
  })

  topics[2].ex.predict({
    level: 2,
    prompt: 'What does this program print?',
    code: '#include <stdio.h>\nint main(void) {\n    int total = 0;\n    for (int i = 1; i <= 5; i++)\n        total += i;\n    printf("%d\\n", total);\n    return 0;\n}',
    answer: '15',
    choices: ['10', '15', '20', '5'],
    hint: 'The loop runs for i = 1 up to and including 5.',
    explanation: '1 + 2 + 3 + 4 + 5 = 15.'
  })
  topics[2].ex.recursion({
    level: 3,
    prompt: 'Follow the calls and predict the output.',
    code: '#include <stdio.h>\nint f(int n) {\n    if (n == 0)\n        return 1;\n    return n * f(n - 1);\n}\nint main(void) {\n    printf("%d\\n", f(4));\n    return 0;\n}',
    answer: '24',
    choices: ['4', '12', '24', '120'],
    hint: 'Unwind from f(0) back up to f(4).',
    explanation: 'f(4) = 4 × 3 × 2 × 1 × f(0) = 24 × 1 = 24.'
  })
  topics[2].ex.arrange({
    level: 2,
    prompt: 'Arrange these lines into a countdown loop that prints 3 2 1.',
    lines: ['int i = 3;', 'while (i > 0) {', '    printf("%d ", i);', '    i--;', '}'],
    hint: 'The loop must approach its stopping condition on every pass.',
    explanation: 'i starts at 3 and decrements each pass; when i hits 0 the condition fails and the loop ends.'
  })
  topics[2].ex.code({
    level: 3,
    prompt: 'Read N and print the sum 1 + 2 + … + N.',
    cases: [
      { input: '5', output: '15' },
      { input: '10', output: '55' }
    ],
    stdin: true,
    solution: '#include <stdio.h>\nint main(void) {\n    int n;\n    scanf("%d", &n);\n    int total = 0;\n    for (int i = 1; i <= n; i++)\n        total += i;\n    printf("%d\\n", total);\n    return 0;\n}',
    hint: 'Accumulate with a running total from 1 to n.',
    hint2: 'Worked example with different values: N = 4 gives 10.',
    explanation: 'The loop adds each value from 1 to N into total, which is printed once at the end.'
  })

  topics[3].ex.quiz({
    level: 2,
    prompt: 'For int a[5], which is the last valid index?',
    options: ['4', '5', '0', '6'],
    answer: 0,
    hint: 'Indices start at 0.',
    explanation: 'Five cells are addressed 0 through 4. a[5] is one past the end — undefined behaviour.'
  })
  topics[3].ex.predict({
    level: 2,
    prompt: 'What does this program print?',
    answer: '7',
    code: '#include <stdio.h>\nint main(void) {\n    int a[3] = {2, 7, 4};\n    printf("%d\\n", a[1]);\n    return 0;\n}',
    hint: 'Indexing counts from zero.',
    explanation: 'a[1] is the middle cell: 7.'
  })
  topics[3].ex.debug({
    level: 3,
    prompt: 'This program copies values into b but crashes sometimes. Find the bug.',
    code: 'int a[3] = {1, 2, 3};\nint b[3];\nfor (int i = 0; i <= 3; i++)\n    b[i] = a[i];',
    bugLine: 3,
    lineChoices: [1, 2, 3, 4],
    reasons: [
      'Line 3 uses <= so it runs for i = 3, one cell past the end of both arrays',
      'Line 1 declares the wrong type',
      'Line 2 must be initialized with zeros',
      'Line 4 copies in the wrong direction'
    ],
    reasonAnswer: 0,
    fix: 'for (int i = 0; i < 3; i++)',
    hint: 'Count the passes: when does i stop?',
    hint2: 'Worked example with different values: with arrays of size 1 the loop would touch index 1.',
    explanation: 'A size-3 array has indices 0, 1, 2. The condition i <= 3 also visits 3 — reading and writing past the end.'
  })
  topics[3].ex.match({
    level: 3,
    prompt: 'Match each notation to what it means.',
    pairs: [
      { left: '&x', right: 'The address of x' },
      { left: '*p', right: 'The value stored at the address p holds' },
      { left: 'a[i]', right: 'The cell i positions after the start of a' }
    ],
    hint: 'One takes an address, one follows it, one indexes from a base.',
    explanation: '& takes an address, * follows one, and indexing offsets from the array base — the same memory, three views.'
  })
  topics[3].ex.code({
    level: 3,
    prompt: 'Read n, then n numbers, and print the largest. (Input: n on the first line, then the numbers.)',
    cases: [
      { input: '4\n3 9 2 7', output: '9' },
      { input: '1\n-5', output: '-5' }
    ],
    stdin: true,
    solution: '#include <stdio.h>\nint main(void) {\n    int n;\n    scanf("%d", &n);\n    int best = 0;\n    for (int i = 0; i < n; i++) {\n        int v;\n        scanf("%d", &v);\n        if (i == 0 || v > best)\n            best = v;\n    }\n    printf("%d\\n", best);\n    return 0;\n}',
    hint: 'Start the running best from the first value read — not from 0.',
    hint2: 'Worked example with different values: values 8 2 leave best at 8.',
    explanation: 'The first value seeds best; every later value replaces it only when larger.'
  })

  topics[4].ex.quiz({
    level: 3,
    prompt: 'What is the proper pair for heap memory obtained with malloc?',
    options: ['free', 'delete', 'return', 'fclose'],
    answer: 0,
    hint: 'malloc and its partner always come in pairs.',
    explanation: 'Every malloc must be released exactly once with free — by a clear owner.'
  })
  topics[4].ex.debug({
    level: 4,
    prompt: 'This function leaks memory. Find the bug.',
    code: 'int *first_even(int *a, int n) {\n    int *p = malloc(sizeof(int));\n    for (int i = 0; i < n; i++)\n        if (a[i] % 2 == 0) {\n            *p = a[i];\n            return p;\n        }\n    return p;\n}',
    bugLine: 7,
    lineChoices: [2, 3, 5, 7],
    reasons: [
      'Line 7 returns p when no even value exists, so the caller must free a value it cannot use — the allocation should be freed and NULL returned instead',
      'Line 2 allocates the wrong type',
      'Line 3 should scan backwards',
      'Line 5 should copy the address, not the value'
    ],
    reasonAnswer: 0,
    fix: 'free(p);\nreturn NULL;',
    hint: 'Who owns the allocation when nothing is found?',
    hint2: 'Worked example with different values: with only odd inputs, the caller receives a pointer to garbage.',
    explanation: 'When no even value exists there is nothing to hand back: release the block and return NULL so the contract is honest.'
  })
  topics[4].ex.compare({
    level: 4,
    prompt: 'Two ways to return 1,000 values from a function. Which design is better and why?',
    a: {
      label: 'Solution A',
      code: 'int *build(void) {\n    int *p = malloc(1000 * sizeof(int));\n    /* fill p */\n    return p;   // caller frees\n}'
    },
    b: {
      label: 'Solution B',
      code: 'int *build(void) {\n    int local[1000];\n    /* fill local */\n    return local; // address of a local array\n}'
    },
    options: [
      'A — heap memory outlives the function; B returns an address whose stack memory is gone the moment the function returns',
      'B — stack allocation is always safer',
      'Both are equally safe',
      'B — the compiler copies the array for the caller'
    ],
    answer: 0,
    hint: 'What happens to a local variable when the function returns?',
    explanation: 'Locals die at return, so B hands back a dangling address. A allocates on the heap and documents that the caller must free.'
  })
  topics[4].ex.explain({
    level: 4,
    prompt: 'Explain why "dangling pointer" bugs are dangerous and how to avoid them.',
    modelAnswer:
      'A dangling pointer still holds an address whose memory has been freed or has gone out of scope. Reading through it may appear to work, then corrupt unrelated data later — undefined behaviour that is hard to reproduce. Avoid them by freeing memory only at its single owner, setting pointers to NULL after free, never returning addresses of locals, and not using a block after ownership has been passed on.',
    hint: 'Think about lifetime: who owns the memory and when does it end?',
    explanation: 'Undefined behaviour from stale addresses is dangerous precisely because it is silent and delayed.'
  })

  topics[5].ex.debug({
    level: 5,
    prompt: 'This word counter reads one word too many when input is short. Find the bug.',
    code: 'char buf[16];\nint count = 0;\nwhile (scanf("%15s", buf) == 1) {\n    count++;\n}\ncount++;',
    bugLine: 6,
    lineChoices: [1, 3, 4, 6],
    reasons: [
      'Line 6 increments count again after the loop, adding one for every run regardless of input',
      'Line 1 buffer is too small',
      'Line 3 should compare with 0',
      'Line 4 belongs outside the loop'
    ],
    reasonAnswer: 0,
    fix: 'Delete line 6.',
    hint: 'The loop already counts every successful read.',
    explanation: 'The loop increments count exactly once per word read; the extra increment after the loop is unconditional and wrong.'
  })
  topics[5].ex.code({
    level: 5,
    prompt: 'Read n and n scores (space-separated on one line), then print the total and the best on one line.',
    cases: [
      { input: '3\n7 9 8', output: '24 9' },
      { input: '1\n5', output: '5 5' }
    ],
    stdin: true,
    solution: '#include <stdio.h>\nint main(void) {\n    int n;\n    scanf("%d", &n);\n    int total = 0, best = 0;\n    for (int i = 0; i < n; i++) {\n        int v;\n        scanf("%d", &v);\n        total += v;\n        if (i == 0 || v > best)\n            best = v;\n    }\n    printf("%d %d\\n", total, best);\n    return 0;\n}',
    hint: 'Track two accumulators in the same pass.',
    hint2: 'Worked example with different values: 4 and 6 print "10 6".',
    explanation: 'One loop adds each score to total and keeps the largest in best.'
  })
  topics[5].ex.explain({
    level: 5,
    prompt: 'A C program crashes only on large inputs. Describe your debugging plan.',
    modelAnswer:
      'First suspect memory: buffer overflows, fixed-size arrays filled past their bounds, and off-by-one loops. Compile with -Wall -Wextra -fsanitize=address and run the failing input. Then shrink the input until the crash disappears and compare the boundary. Trace the last successful iteration with printf to see which write lands past the end.',
    hint: 'Large inputs stress buffers and loop bounds.',
    explanation: 'Input-size-dependent crashes in C almost always trace to memory: fixed buffers and boundary math.'
  })

  const placement = [
    placementOf({ format: 'quiz', level: 2, prompt: 'What does printf("%d", x) print?', options: ['The whole-number value of x', 'The address of x', 'The letter d', 'Whatever is in stdin'], answer: 0, hint: '%d is a placeholder for a whole number.', explanation: '%d formats an int as decimal digits.' }, 'foundation', 'c.placement.p1'),
    placementOf({ format: 'predict', answer: '6', level: 2, prompt: 'What does this program print?', code: '#include <stdio.h>\nint main(void) {\n    int a = 2;\n    printf("%d\\n", a + a * 2);\n    return 0;\n}', hint: 'Multiplication binds tighter than addition.', explanation: 'a + a * 2 = 2 + 4 = 6.' }, 'foundation', 'c.placement.p2'),
    placementOf({ format: 'quiz', level: 2, prompt: 'Which operator compares two values for equality in C?', options: ['==', '=', '!=', '&&'], answer: 0, hint: 'One operator assigns, one compares.', explanation: '== compares; = assigns.' }, 'logical', 'c.placement.p3'),
    placementOf({ format: 'predict', answer: 'even', level: 2, prompt: 'What does this program print?', code: '#include <stdio.h>\nint main(void) {\n    int x = 12;\n    if (x % 2 == 0)\n        printf("even\\n");\n    else\n        printf("odd\\n");\n    return 0;\n}', hint: 'What is the remainder when 12 divides by 2?', explanation: '12 % 2 is 0, so even is printed.' }, 'logical', 'c.placement.p4'),
    placementOf({ format: 'predict', answer: '10', level: 3, prompt: 'What does this program print?', code: '#include <stdio.h>\nint main(void) {\n    int s = 0;\n    for (int i = 1; i <= 4; i++)\n        s += i;\n    printf("%d\\n", s);\n    return 0;\n}', hint: 'The loop includes 4.', explanation: '1 + 2 + 3 + 4 = 10.' }, 'solving', 'c.placement.p5'),
    placementOf({ format: 'quiz', level: 2, prompt: 'How many times does for (int i = 0; i < 4; i++) run its body?', options: ['4', '3', '5', '4 or more'], answer: 0, hint: 'i takes values 0, 1, 2, 3.', explanation: 'Four passes: i = 0 through 3.' }, 'solving', 'c.placement.p6'),
    placementOf({ format: 'quiz', level: 2, prompt: 'For int a[6], which index is out of bounds?', options: ['6', '0', '5', '3'], answer: 0, hint: 'Valid indices run 0 through size-1.', explanation: 'Indices 0–5 are valid; a[6] is one past the end.' }, 'core', 'c.placement.p7'),
    placementOf({ format: 'predict', answer: '5', level: 3, prompt: 'What does this program print?', code: '#include <stdio.h>\nint main(void) {\n    int x = 5;\n    int *p = &x;\n    printf("%d\\n", *p);\n    return 0;\n}', hint: 'p holds the address of x; *p reads x.', explanation: 'Reading through the pointer shows 5.' }, 'core', 'c.placement.p8'),
    placementOf({ format: 'quiz', level: 3, prompt: 'Which pair is correct for heap memory?', options: ['malloc / free', 'new / delete', 'alloc / release', 'fopen / fclose'], answer: 0, hint: 'C heap allocation has one famous partner.', explanation: 'malloc reserves heap memory and free returns it.' }, 'advanced', 'c.placement.p9'),
    placementOf({ format: 'predict', answer: '10', level: 3, prompt: 'What does this program print?', code: '#include <stdio.h>\nint main(void) {\n    int n = 3;\n    printf("%d\\n", n > 2 ? 10 : 20);\n    return 0;\n}', hint: 'The ternary picks the first value when the condition is true.', explanation: '3 > 2 is true, so the result is 10.' }, 'advanced', 'c.placement.p10')
  ]

  return { lang: 'c', title: 'C', tagline: 'Systems & embedded programming', topics, placement }
}
