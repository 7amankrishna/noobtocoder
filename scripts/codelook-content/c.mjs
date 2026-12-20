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

  /* ================================================================ */
  /* Phase 2 expansion — four new topics across the learning path     */
  /* ================================================================ */

  topics.push(
    topic('c', 'foundation', 'characters-and-strings', 'Characters and strings', 14, {
      title: 'Characters are numbers in disguise',
      summary: 'A char is a small integer, and a C string is an array of them ending with a zero byte.',
      paragraphs: [
        'Every character is stored as a number: \'A\' is 65, \'a\' is 97. That is why c + 1 is legal and produces the next character, and why comparing chars with < and > sorts them alphabetically. %c prints one character; %d shows the number behind it.',
        'A C string is an array of characters terminated by \'\\0\'. strlen counts characters until it meets that zero — the zero itself is not counted. Because the terminator matters, buffers must be sized to hold it: "hi" needs three bytes, not two.',
        'Strings are just arrays, so the same indexing rules apply: s[0] is the first character, and loops walk them one by one. Choosing between %c, %s and %d is really choosing whether you want a character, a string, or the number behind it.'
      ],
      narration:
        'A character is stored as a small number. Printing c as a number shows sixty five, and printing it as a character shows capital A. A C string is an array of characters ending with a zero byte, which is what strlen counts up to. The same array rules — index zero first, loop through each element — apply to text.',
      example: {
        code: '#include <stdio.h>\n#include <string.h>\nint main(void) {\n    char s[] = "code";\n    printf("%c%c %d\\n", s[0], s[1], (int)strlen(s));\n    return 0;\n}',
        output: 'co 4',
        narration:
          'The array holds four characters plus the zero terminator. Index zero gives c, index one gives o, and strlen counts the four real characters before the zero, printing four.'
      },
      takeaways: [
        'Characters are small integers — %c prints the character, %d the number.',
        'A C string ends with a zero byte; strlen stops there.',
        'Indexing a char array works exactly like indexing any array.'
      ]
    }),

    topic('c', 'logical', 'logic-and-switch', 'Logic, switch and decisions', 14, {
      title: 'Multi-way decisions without endless else',
      summary: 'Short-circuit operators combine conditions safely; switch turns one value into a clean set of branches.',
      paragraphs: [
        '&& and || short-circuit: the right side is evaluated only when the left side leaves any doubt. That is why a && b / a > 0 is safe when a is zero — the division never happens. Use this to guard risky expressions instead of nesting ifs.',
        'switch (value) jumps to the matching case. Execution then falls through into the next case unless break stops it — a feature for sharing code, and a bug factory when forgotten. default catches everything unmatched.',
        'Choose switch when comparing one value against several constants; keep if/else for ranges and complex conditions. Either way, say the rule out loud first — the code is only the last step of a decision you already made in words.'
      ],
      narration:
        'The logical and operator stops as soon as it sees a false on the left, so the dangerous division on the right never runs. Switch statements jump to the case matching the value and then keep going until a break — which is why a missing break prints both labels. Every branch should end with break or return.',
      example: {
        code: '#include <stdio.h>\nint main(void) {\n    int n = 2;\n    switch (n) {\n        case 1:\n            printf("one\\n");\n            break;\n        case 2:\n            printf("two\\n");\n            break;\n        default:\n            printf("many\\n");\n    }\n    return 0;\n}',
        output: 'two',
        narration:
          'The value two matches case two, so that body runs and prints two. The break stops execution before the default label could run. If the break were missing, execution would fall through and print both lines.'
      },
      takeaways: [
        '&& and || short-circuit — the right side may never run.',
        'switch falls through without break.',
        'Say the decision in words before writing the branch.'
      ]
    }),

    topic('c', 'solving', 'sorting-and-searching', 'Sorting and searching', 16, {
      title: 'Order makes search cheap',
      summary: 'Sorting once turns a scan into a binary search — and knowing the cost of each is the heart of algorithms.',
      paragraphs: [
        'Bubble sort walks the array, comparing neighbours and swapping them when they are out of order; each full pass pushes the next largest value to the end. It is simple to reason about and costs about n × n comparisons — fine for teaching, slow for data.',
        'Linear search answers "is it here?" by looking at every value: up to n steps, works on unsorted data, no preparation. Binary search halves the range on every probe: sorted input, about log₂ n steps — a million items need roughly twenty probes.',
        'The trade-off is preparation versus speed. If you search once, sort first only if you will search again enough times to pay for the sort. Always count the steps before choosing.'
      ],
      narration:
        'The first pass compares neighbouring pairs and swaps them when they are out of order, so the largest value bubbles to the end. Binary search is different: it checks the middle value and discards half of the remaining range each time. Sorted data is what makes that halving legal.',
      example: {
        code: '#include <stdio.h>\nint main(void) {\n    int a[] = {3, 7, 9};\n    int target = 7, idx = -1;\n    for (int i = 0; i < 3; i++) {\n        if (a[i] == target) idx = i;\n    }\n    printf("%d\\n", idx);\n    return 0;\n}',
        output: '1',
        narration:
          'The loop visits each value comparing it with the target. When it reaches seven at index one, idx records the position. The final print shows one — the index where the target was found.'
      },
      takeaways: [
        'Each bubble pass locks one more value into its final place.',
        'Binary search needs sorted data and costs O(log n).',
        'Linear search is O(n) but works unsorted.'
      ]
    }),

    topic('c', 'advanced', 'dynamic-memory', 'Dynamic memory', 16, {
      title: 'Memory you choose the size of',
      summary: 'malloc hands out heap blocks at runtime; free gives them back — and every rule about the pair matters.',
      paragraphs: [
        'Arrays on the stack need their size at compile time. malloc(n * sizeof(int)) asks the heap for exactly n integers while the program runs and returns the block\'s address — or NULL when the request fails. Always check for NULL before using the pointer.',
        'Every block you allocate should be freed exactly once, before the last pointer to it goes out of scope. After free(p) the block returns to the heap but p still holds the old address: a dangling pointer. Using it is undefined behaviour; freeing twice corrupts the allocator.',
        'A leak is memory nobody will ever free — the program keeps the block but loses the pointer. Long-running programs leak until they crawl. The discipline is simple to state and hard to keep: allocate, check, use, free — and never use after freeing.'
      ],
      narration:
        'Malloc reserves a block on the heap and gives us its address. We store seven through the pointer. Copying the pointer makes a second name for the same block. Freeing returns the block, but the copies still hold the old address — using them now reads memory that belongs to someone else.',
      example: {
        code: '#include <stdio.h>\n#include <stdlib.h>\nint main(void) {\n    int *p = (int *)malloc(sizeof(int));\n    if (p == NULL) return 1;\n    *p = 7;\n    printf("%d\\n", *p);\n    free(p);\n    return 0;\n}',
        output: '7',
        narration:
          'Malloc asks the heap for one integer and returns its address. We check the pointer is not null, write seven through it, read it back for printing, then free the block so the heap can reuse it.'
      },
      takeaways: [
        'malloc returns an address — check it against NULL.',
        'free exactly once, before the pointer is lost.',
        'After free, every pointer to the block is dangling.'
      ]
    })
  )

  /* ---------- characters and strings ---------- */
  topics[6].ex.quiz({
    level: 1,
    prompt: 'How is a C string stored in memory?',
    options: [
      'An array of characters ending with a zero byte',
      'A length prefix before the characters',
      'Each character in its own heap block',
      'It depends on the compiler version'
    ],
    answer: 0,
    hint: 'strlen can find the end without being told the length.',
    explanation: 'The zero terminator marks the end — strlen counts up to it and printf %s stops at it.'
  })
  topics[6].ex.truefalse({
    level: 1,
    prompt: 'Judge the claim.',
    code: 'char s[] = "hi";\nprintf("%d\\n", s[0]);',
    answer: true,
    hint: 'Characters are stored as numbers — look up the ASCII value of h.',
    explanation: 'h is ASCII 104, so printing the first element as a number gives 104. Characters are small integers.'
  })
  topics[6].ex.predict({
    level: 2,
    prompt: 'What does this program print?',
    answer: '66 B',
    code: '#include <stdio.h>\nint main(void) {\n    printf("%d %c\\n", \'A\' + 1, \'B\');\n    return 0;\n}',
    hint: "'A' + 1 is arithmetic on the ASCII value.",
    explanation: "'A' is 65, so 65 + 1 prints 66; %c prints the character B."
  })
  topics[6].ex.predict({
    level: 2,
    prompt: 'What does this program print?',
    answer: '4',
    code: '#include <stdio.h>\n#include <string.h>\nint main(void) {\n    char s[] = "code";\n    printf("%d\\n", (int)strlen(s));\n    return 0;\n}',
    hint: 'strlen counts characters before the zero terminator.',
    hint2: 'Worked example with different values: strlen("hi") is 2.',
    explanation: 'The string holds four characters — c, o, d, e — before the terminator, so strlen reports 4.'
  })
  topics[6].ex.fill({
    level: 2,
    prompt: 'Complete the include so strlen is declared.',
    code: '#include <stdio.h>\n#include <{{0}}>\nint main(void) {\n    char s[] = "loop";\n    printf("%d\\n", (int)strlen(s));\n    return 0;\n}',
    blanks: [{ choices: ['string.h', 'math.h', 'time.h'], answer: 'string.h' }],
    hint: 'The function lives with the string helpers.',
    explanation: 'strlen is declared in <string.h>; stdio.h alone only covers input/output.'
  })
  topics[6].ex.arraylab({
    level: 2,
    prompt: 'Treat the characters as an array. Set index 0 to "C", insert "!" at index 4, then remove index 1.',
    start: ['c', 'o', 'd', 'e'],
    ops: [
      { op: 'update', index: 0, value: 'C' },
      { op: 'insert', index: 4, value: '!' },
      { op: 'remove', index: 1 }
    ],
    hint: 'Each operation changes what the later indices point at — follow the order.',
    hint2: 'Worked example with different values: after the update the array is C, o, d, e.',
    explanation: 'Update gives C,o,d,e; inserting ! at the end gives C,o,d,e,!; removing index 1 drops the o — leaving C,d,e,!.'
  })
  topics[6].ex.code({
    level: 3,
    prompt: 'Read an ASCII code as an integer and print the character it stands for.',
    starter: '#include <stdio.h>\nint main(void) {\n    int c;\n    scanf("%d", &c);\n    // print the character whose code was read\n    return 0;\n}',
    cases: [
      { input: '65', output: 'A' },
      { input: '98', output: 'b' }
    ],
    stdin: true,
    solution: '#include <stdio.h>\nint main(void) {\n    int c;\n    scanf("%d", &c);\n    printf("%c\\n", c);\n    return 0;\n}',
    hint: '%d reads a number; %c prints it as a character.',
    hint2: 'Worked example with different values: input 66 prints B.',
    explanation: 'The same value is just reinterpreted: %c displays the character whose code was read.'
  })
  topics[6].ex.fix({
    level: 3,
    prompt: 'This program should print the grade as a letter, but it prints a number. Repair it.',
    broken: '#include <stdio.h>\nint main(void) {\n    char grade = \'A\';\n    printf("%d\\n", grade);\n    return 0;\n}',
    cases: [{ input: '', output: 'A' }],
    solution: '#include <stdio.h>\nint main(void) {\n    char grade = \'A\';\n    printf("%c\\n", grade);\n    return 0;\n}',
    hint: 'The value is correct — the format specifier decides how it is displayed.',
    hint2: 'Worked example: %d shows 65, %c shows A, for the same byte.',
    explanation: 'A char holds a character code; %c renders it as the character, %d as the number behind it.'
  })
  topics[6].ex.match({
    level: 2,
    prompt: 'Match each tool to its job.',
    pairs: [
      { left: 'strlen(s)', right: 'Counts characters before the zero byte' },
      { left: '%c', right: 'Prints one single character' },
      { left: '%s', right: 'Prints a whole C string' }
    ],
    hint: 'One counts, one prints a single char, one prints until the terminator.',
    explanation: 'strlen measures, %c prints one character, %s prints the entire zero-terminated string.'
  })

  /* ---------- logic and switch ---------- */
  topics[7].ex.quiz({
    level: 2,
    prompt: 'In `a && b`, when is b evaluated?',
    options: [
      'Only when a is true',
      'Only when a is false',
      'Always — both sides always run',
      'Only when b is true'
    ],
    answer: 0,
    hint: 'The && operator stops as soon as the answer is decided.',
    explanation: 'If a is false the whole expression is already false, so b is never evaluated — that is short-circuiting.'
  })
  topics[7].ex.truefalse({
    level: 2,
    prompt: 'Judge the claim: this code prints "two!".',
    code: 'int n = 2;\nswitch (n) {\n    case 1: printf("one");\n    case 2: printf("two");\n    default: printf("!");\n}',
    answer: true,
    hint: 'Watch what happens after case 2 runs — is there anything to stop it?',
    explanation: 'Without break, execution falls through into default, so the output is "two!" — the claim is correct.'
  })
  topics[7].ex.predict({
    level: 2,
    prompt: 'What does this program print?',
    answer: '0',
    code: '#include <stdio.h>\nint main(void) {\n    int a = 0;\n    int b = 5;\n    printf("%d\\n", a && b / a > 0);\n    return 0;\n}',
    hint: 'a is 0, which is false — what does && do with the right side?',
    hint2: 'Worked example with different values: if a were 1, the right side would be evaluated.',
    explanation: 'a is false, so && short-circuits: b / a never runs (no division by zero) and the result is 0.'
  })
  topics[7].ex.step({
    level: 3,
    prompt: 'The condition below is about to be evaluated. What happens next?',
    code: 'int a = -1;\nint b = 4;\nif (a > 0 && b > 0) {\n    printf("both");\n}',
    state: 'a is -1; the && has just seen that a > 0 is false',
    options: [
      'b > 0 is skipped and the if body does not run',
      'b > 0 is evaluated and then the body runs',
      'An error: both sides must be checked',
      'The body runs because b is positive'
    ],
    answer: 0,
    hint: 'Recall how && decides early.',
    explanation: 'Once the left side is false, && already knows the answer — the right side is skipped entirely.'
  })
  topics[7].ex.fill({
    level: 2,
    prompt: 'Complete the case so execution does not fall through into the next one.',
    code: 'switch (n) {\n    case 1:\n        printf("one\\n");\n        {{0}}\n    case 2:\n        printf("two\\n");\n}',
    blanks: [{ choices: ['break;', 'return 0;', 'continue;'], answer: 'break;' }],
    hint: 'Falling through runs the next case too.',
    explanation: 'break leaves the switch; without it, case 1 would run case 2\'s code as well.'
  })
  topics[7].ex.debug({
    level: 3,
    prompt: 'Running this with n = 1 prints "one" and "two". It should print only "one". Find the bug.',
    code: '#include <stdio.h>\nint main(void) {\n    int n = 1;\n    switch (n) {\n        case 1: printf("one\\n");\n        case 2: printf("two\\n");\n    }\n    return 0;\n}',
    bugLine: 5,
    lineChoices: [1, 2, 3, 4, 5, 6, 7, 8],
    reasons: [
      'Line 5 has no break, so execution falls through into case 2',
      'Line 4 should compare with == first',
      'Line 6 is unreachable and should be deleted',
      'Line 8 returns the wrong status'
    ],
    reasonAnswer: 0,
    fix: 'Add break; after the first printf.',
    hint: 'Trace what happens after the first printf finishes.',
    hint2: 'Worked example with different values: with n = 2 only "two" prints, because nothing follows case 2.',
    explanation: 'switch runs the matching case and keeps going until break — a missing break merges the two cases.'
  })
  topics[7].ex.code({
    level: 3,
    prompt: 'Read a number and print FIZZ when it divides by 3, otherwise NO.',
    cases: [
      { input: '9', output: 'FIZZ' },
      { input: '4', output: 'NO' }
    ],
    stdin: true,
    starter: '#include <stdio.h>\nint main(void) {\n    int n;\n    scanf("%d", &n);\n    // print FIZZ when n divides by 3, otherwise NO\n    return 0;\n}',
    solution: '#include <stdio.h>\nint main(void) {\n    int n;\n    scanf("%d", &n);\n    if (n % 3 == 0)\n        printf("FIZZ\\n");\n    else\n        printf("NO\\n");\n    return 0;\n}',
    hint: 'The remainder operator % answers "divides evenly?"',
    hint2: 'Worked example with different values: input 12 prints FIZZ.',
    explanation: 'n % 3 == 0 is true exactly when 3 divides n — one condition, two outcomes.'
  })
  topics[7].ex.multiselect({
    level: 2,
    prompt: 'Which of these are C logical operators?',
    options: ['&&', '||', '!', '++', '+'],
    answers: [0, 1, 2],
    hint: 'Two of the five change a value rather than judge one.',
    hint3: 'Logical operators answer true/false questions about other expressions.',
    explanation: '&&, || and ! combine or flip conditions. ++ increments and + adds — they are arithmetic.'
  })

  /* ---------- sorting and searching ---------- */
  topics[8].ex.trace({
    level: 3,
    prompt: 'Follow the first pass of this neighbouring-swap loop over {5, 2, 8}.',
    code: 'int a[] = {5, 2, 8};\nfor (int i = 0; i < 2; i++) {\n    if (a[i] > a[i + 1]) {\n        int t = a[i];\n        a[i] = a[i + 1];\n        a[i + 1] = t;\n    }\n}',
    table: [
      { line: 3, vars: { i: '0', a: '5 2 8' }, note: '5 > 2 — swap them' },
      { line: 3, vars: { i: '1', a: '2 5 8' }, note: '5 > 8 is false — no swap' }
    ],
    asks: [
      { question: 'What is a[0] after the first swap?', answer: '2' },
      { question: 'How many swaps does this pass make?', answer: '1' }
    ],
    hint: 'Each comparison looks at neighbours a[i] and a[i+1].',
    explanation: 'The first comparison swaps 5 and 2; the second leaves 5 and 8 alone — one swap, final order 2 5 8.'
  })
  topics[8].ex.step({
    level: 3,
    prompt: 'Bubble sort is scanning {4, 1, 3}. Which comparison comes next?',
    code: 'int a[] = {4, 1, 3};\n// i = 0: compared a[0] and a[1], swapped → {1, 4, 3}\n// next: compare a[1] and a[2]',
    state: 'the array is {1, 4, 3} after one swap',
    options: [
      'Compare 4 and 3 — they are out of order, so swap to {1, 3, 4}',
      'Compare 1 and 4 — already in order, no swap',
      'Start the pass again from a[0]',
      'The pass is finished; {1, 4, 3} is sorted'
    ],
    answer: 0,
    hint: 'After the first pair, the scan moves one position to the right.',
    explanation: 'The inner index advances: 4 and 3 are compared, 4 is larger, so they swap — {1, 3, 4}.'
  })
  topics[8].ex.complexity({
    level: 4,
    prompt: 'What is the worst-case time cost of this binary search?',
    code: 'int lo = 0, hi = n - 1;\nwhile (lo <= hi) {\n    int mid = (lo + hi) / 2;\n    if (a[mid] == target) return mid;\n    if (a[mid] < target) lo = mid + 1;\n    else hi = mid - 1;\n}',
    options: ['O(1)', 'O(n)', 'O(log n)', 'O(n\u00b2)'],
    answer: 2,
    hint: 'Count how much of the range survives each probe.',
    explanation: 'Each comparison discards half the remaining range, so the number of probes grows with log\u2082 n.'
  })
  topics[8].ex.compare({
    level: 4,
    prompt: 'You must find a value in a sorted array of 1,000,000 integers. Which approach and why?',
    a: { label: 'Solution A', code: 'for (int i = 0; i < n; i++)\n    if (a[i] == target) return i;' },
    b: { label: 'Solution B', code: 'int lo = 0, hi = n - 1;\nwhile (lo <= hi) {\n    int mid = (lo + hi) / 2;\n    if (a[mid] == target) return mid;\n    if (a[mid] < target) lo = mid + 1; else hi = mid - 1;\n}' },
    options: [
      'B — the sorted array lets each probe discard half the range: about 20 comparisons instead of up to 1,000,000',
      'A — loops are always simpler and therefore faster',
      'They are the same: both must look at every element',
      'A — binary search only works on unsorted data'
    ],
    answer: 0,
    hint: 'log\u2082 of a million is about twenty.',
    explanation: 'Binary search halves the range per step: roughly twenty probes. Linear search may scan a million.'
  })
  topics[8].ex.code({
    level: 3,
    prompt: 'Read n, then a target, then n numbers. Print FOUND if the target appears, otherwise NOT FOUND.',
    cases: [
      { input: '4\n7\n1 7 3 7', output: 'FOUND' },
      { input: '3\n5\n1 2 3', output: 'NOT FOUND' }
    ],
    stdin: true,
    starter: '#include <stdio.h>\nint main(void) {\n    int n, target;\n    scanf("%d", &n);\n    scanf("%d", &target);\n    // read n numbers and print FOUND if target appears\n    return 0;\n}',
    solution: '#include <stdio.h>\nint main(void) {\n    int n, target;\n    scanf("%d", &n);\n    scanf("%d", &target);\n    int found = 0;\n    for (int i = 0; i < n; i++) {\n        int v;\n        scanf("%d", &v);\n        if (v == target) found = 1;\n    }\n    if (found)\n        printf("FOUND\\n");\n    else\n        printf("NOT FOUND\\n");\n    return 0;\n}',
    hint: 'A flag remembers whether the value was seen during the scan.',
    hint2: 'Worked example with different values: target 2 in 1 2 3 prints FOUND.',
    explanation: 'One pass reads every value; the moment a match appears the flag stays set, and the final if reports it.'
  })
  topics[8].ex.arrange({
    level: 3,
    prompt: 'Arrange the lines of one bubble-sort pass into working order.',
    lines: [
      'for (int i = 0; i < n - 1; i++) {',
      '    for (int j = 0; j < n - 1 - i; j++) {',
      '        if (a[j] > a[j + 1]) {',
      '            int t = a[j];',
      '            a[j] = a[j + 1];',
      '            a[j + 1] = t;',
      '        }',
      '    }',
      '}'
    ],
    hint: 'Outer loop, inner loop, test, then the three-step swap.',
    explanation: 'Nesting order fixes the brace matching: the swap lives inside the comparison, inside both loops.'
  })
  topics[8].ex.predict({
    level: 3,
    prompt: 'What does this program print?',
    answer: '1',
    code: '#include <stdio.h>\nint main(void) {\n    int a[] = {3, 7, 9};\n    int target = 7, idx = -1;\n    for (int i = 0; i < 3; i++) {\n        if (a[i] == target) idx = i;\n    }\n    printf("%d\\n", idx);\n    return 0;\n}',
    hint: 'Track the value of idx after each match.',
    explanation: 'The match at index 1 sets idx to 1; no later value equals 7, so 1 is printed.'
  })
  topics[8].ex.explain({
    level: 4,
    prompt: 'A teammate asks why binary search refuses to run on an unsorted array. Explain in your own words.',
    modelAnswer:
      'Binary search works by asking the middle element whether the target is to its left or right. That judgement is only valid when everything left is smaller and everything right is larger. On unsorted data the middle value tells you nothing about where the target can be, so half of the discarded range might still contain it — the search would return "not found" for a value that is really there.',
    hint: 'What assumption does the "discard half" step rely on?',
    explanation: 'The halving step assumes order; without sorted data the invariant breaks and results become wrong, not just slower.'
  })

  /* ---------- dynamic memory ---------- */
  topics[9].ex.memlab({
    level: 3,
    prompt: 'Step through the allocation, the write, the alias and the free — then answer.',
    ops: [
      { op: 'alloc', ptr: 'p', bytes: 4 },
      { op: 'store', ptr: 'p', value: '7' },
      { op: 'copy', from: 'p', to: 'q' },
      { op: 'free', ptr: 'p' }
    ],
    asks: [
      {
        question: 'What address does p hold right after malloc?',
        answer: '0x1000',
        choices: ['0x1000', '0x1010', 'NULL']
      },
      {
        question: 'After free(p), what does q still hold?',
        answer: 'The address 0x1000 (dangling)',
        choices: ['The address 0x1000 (dangling)', 'NULL', 'The value 7']
      }
    ],
    hint: 'free returns the block to the heap but does not rewrite the copies of the pointer.',
    hint2: 'Worked example: the first block is always allocated at the lowest address, 0x1000.',
    explanation: 'q still holds 0x1000 — the block is freed, so q is dangling. Reading through it is undefined behaviour.'
  })
  topics[9].ex.quiz({
    level: 3,
    prompt: 'What does malloc(n * sizeof(int)) return?',
    options: [
      'The address of the block\'s first byte, or NULL on failure',
      'A guaranteed array of n integers',
      'The value n',
      'A file handle'
    ],
    answer: 0,
    hint: 'The heap does not know about types — only addresses.',
    explanation: 'malloc hands out raw bytes and their address; you interpret it as int* yourself — and NULL means the request failed.'
  })
  topics[9].ex.truefalse({
    level: 3,
    prompt: 'Judge the claim: "Memory from malloc should be freed exactly once before the program stops using it."',
    answer: true,
    hint: 'Think about what happens to the heap if nobody frees.',
    explanation: 'Allocated blocks belong to the program until free returns them — freeing once avoids both leaks and double-frees.'
  })
  topics[9].ex.debug({
    level: 4,
    prompt: 'This program reads the value back after freeing it. Find the bug.',
    code: '#include <stdio.h>\n#include <stdlib.h>\nint main(void) {\n    int *p = (int *)malloc(sizeof(int));\n    *p = 5;\n    printf("%d\\n", *p);\n    free(p);\n    printf("%d\\n", *p);\n    return 0;\n}',
    bugLine: 8,
    lineChoices: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    reasons: [
      'Line 8 dereferences p after free — the block no longer belongs to the program',
      'Line 4 should allocate two integers',
      'Line 5 must assign through q instead of p',
      'Line 6 prints before the value is written'
    ],
    reasonAnswer: 0,
    fix: 'Remove line 8, or copy the value into a local before free(p).',
    hint: 'What does free do to the block, and what does p still hold?',
    hint2: 'Worked example with different values: the same read-after-free fails for any value, not just 5.',
    explanation: 'After free the address is dangling — the second printf reads memory the program no longer owns.'
  })
  topics[9].ex.fill({
    level: 3,
    prompt: 'Complete the allocation so exactly n integers are requested.',
    code: 'int *p = (int *)malloc(n * {{0}}(int));',
    blanks: [{ choices: ['sizeof', 'size', 'length'], answer: 'sizeof' }],
    hint: 'The heap counts bytes, not integers.',
    explanation: 'sizeof(int) is the byte size of one int — multiplying by n asks for exactly n of them.'
  })
  topics[9].ex.predict({
    level: 3,
    prompt: 'What does this program print?',
    answer: '6 6',
    code: '#include <stdio.h>\nint main(void) {\n    int x = 5;\n    int *p = &x;\n    *p = *p + 1;\n    printf("%d %d\\n", x, *p);\n    return 0;\n}',
    hint: 'p points at x — writing through p writes x.',
    explanation: 'p holds x\'s address; *p = *p + 1 changes x itself to 6, so both print 6.'
  })
  topics[9].ex.code({
    level: 4,
    prompt: 'Read n, allocate n integers, read them, and print their sum.',
    cases: [
      { input: '3\n2 3 5', output: '10' },
      { input: '1\n7', output: '7' }
    ],
    stdin: true,
    starter: '#include <stdio.h>\n#include <stdlib.h>\nint main(void) {\n    int n;\n    scanf("%d", &n);\n    // allocate n integers, read them, print the sum, free the block\n    return 0;\n}',
    solution: '#include <stdio.h>\n#include <stdlib.h>\nint main(void) {\n    int n;\n    scanf("%d", &n);\n    int *a = (int *)malloc(n * sizeof(int));\n    int total = 0;\n    for (int i = 0; i < n; i++) {\n        scanf("%d", &a[i]);\n        total += a[i];\n    }\n    printf("%d\\n", total);\n    free(a);\n    return 0;\n}',
    hint: 'Allocate the exact size, fill it in a loop, then free it.',
    hint2: 'Worked example with different values: input "2 4 6" prints 10.',
    explanation: 'malloc reserves n integers, the loop fills and sums them, and free returns the block at the end.'
  })
  topics[9].ex.explain({
    level: 5,
    prompt: 'Explain the difference between a memory leak and a dangling pointer, and why each is dangerous.',
    modelAnswer:
      'A leak happens when a block is allocated but the only pointer to it is lost or overwritten without free — the memory is never returned, so the program\'s footprint keeps growing. A dangling pointer happens when free runs but some pointer still holds the old address; using it reads or writes memory that may now belong to something else, silently corrupting data or crashing. Leaks waste resources over time; dangling pointers cause immediate, hard-to-debug wrong answers.',
    hint: 'One is about losing memory; the other is about keeping a stale address.',
    explanation: 'Both come from mismatched ownership: leaks lose the pointer before freeing, dangling pointers keep the pointer after freeing.'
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

  placement.push(
    placementOf({
      format: 'truefalse',
      level: 1,
      prompt: 'Judge the claim: "A C string is an array of characters that ends with a zero byte."',
      answer: true,
      hint: 'That terminator is how strlen knows where to stop.',
      explanation: 'The zero terminator marks the end; without it, printf %s and strlen would run past the real text.'
    }, 'foundation', 'c.placement.p11'),
    placementOf({
      format: 'multiselect',
      level: 3,
      prompt: 'Which statements about pointers are true?',
      options: [
        'A pointer variable stores an address',
        'free(p) may be called twice safely on the same pointer',
        'NULL represents the absence of a valid address',
        'A dangling pointer still holds an old address'
      ],
      answers: [0, 2, 3],
      hint: 'One of the four would corrupt the allocator.',
      hint3: 'Think about what free does, and what remains in the pointer afterwards.',
      explanation: 'Pointers hold addresses; NULL is the empty address; after free the pointer keeps the old (now dangling) address. Double-freeing is undefined behaviour.'
    }, 'advanced', 'c.placement.p12')
  )


  return { lang: 'c', title: 'C', tagline: 'Systems & embedded programming', topics, placement }
}
