/**
 * CodeLook curriculum — Java track.
 * Code exercises stay inside the teaching-engine subset (validated by tests).
 */
import { topic, placementOf } from '../build-codelook-curriculum.mjs'

export function java() {
  const topics = [
    topic('java', 'foundation', 'jvm-and-io', 'Java basics and input/output', 12, {
      title: 'Running on the JVM',
      summary: 'Source compiles to bytecode, main is the entry point, and System.out prints while Scanner reads.',
      paragraphs: [
        'Java source compiles to bytecode that the Java Virtual Machine runs — the same program runs anywhere a JVM exists. Every application begins at public static void main.',
        'System.out.println prints a line. Scanner reads typed input: new Scanner(System.in), then in.nextInt() for whole numbers and in.next() for words.',
        'Java is strongly typed: declare int, double, char, boolean or String for every variable, and the compiler enforces the rules before anything runs.'
      ],
      narration:
        'Java programs run on the Java Virtual Machine. The main method is where execution starts. Here we store a width and a height and print their product. System out prints the result, and the types of both variables are declared before use.',
      example: {
        code: 'public class Main {\n    public static void main(String[] args) {\n        int width = 6;\n        int height = 7;\n        System.out.println(width * height);\n    }\n}',
        output: '42',
        narration:
          'The main method creates two integers, six and seven. Multiplying them gives forty two, and System out prints it.'
      },
      takeaways: [
        'main is the entry point of every Java application.',
        'System.out.println prints a line; Scanner reads input.',
        'Types are declared and checked before running.'
      ]
    }),

    topic('java', 'logical', 'conditions-and-loops', 'Conditions and loops', 14, {
      title: 'Decisions and repetition, Java style',
      summary: 'if/else decides; for/while repeat; && and || combine conditions.',
      paragraphs: [
        'Java conditions must be boolean expressions — unlike C, if (x) will not compile unless x is a boolean. Comparisons return true or false.',
        'The for loop carries its plan in one line; the enhanced for (for (int v : values)) visits each element directly.',
        'Watch the classic trap: = assigns, == compares numbers, and .equals() compares text. "abc" == "abc" can be false for constructed strings.'
      ],
      narration:
        'This example classifies a score. Java conditions must be boolean questions. The if branch handles passes, the else handles the rest. For loops repeat a known number of times, and the enhanced for loop visits every element without index arithmetic.',
      example: {
        code: 'public class Main {\n    public static void main(String[] args) {\n        int score = 70;\n        if (score >= 50) {\n            System.out.println("pass");\n        } else {\n            System.out.println("fail");\n        }\n    }\n}',
        output: 'pass',
        narration:
          'Score is seventy, which is at least fifty, so the program prints pass. The else branch is skipped.'
      },
      takeaways: [
        'Java conditions must be boolean.',
        '== compares numbers; .equals() compares text.',
        'The enhanced for visits each element directly.'
      ]
    }),

    topic('java', 'solving', 'arrays-and-strings', 'Arrays, strings and methods', 16, {
      title: 'Collections of values and named steps',
      summary: 'Arrays hold many values; String offers rich text tools; methods package steps behind names.',
      paragraphs: [
        'An int[] is a reference to an array object: int[] a = {2, 7, 4};. Indices run 0 … length-1, and a bad index throws ArrayIndexOutOfBoundsException at runtime.',
        'String is immutable — every "change" builds a new string. length() counts characters, charAt(i) reads one, and concatenation joins with +.',
        'A static method receives copies of its arguments and returns one result. Methods make intent visible and testing cheap.'
      ],
      narration:
        'Arrays store values in order, addressed from zero. Strings are immutable: methods return new strings rather than changing the original. Methods package a step behind a name, take arguments and return results — the basic unit of a program you can trust.',
      example: {
        code: 'public class Main {\n    static int total(int[] values) {\n        int s = 0;\n        for (int v : values)\n            s += v;\n        return s;\n    }\n    public static void main(String[] args) {\n        System.out.println(total(new int[]{2, 3, 5}));\n    }\n}',
        output: '10',
        narration:
          'The total method visits every value in the array and adds them up. Passing two, three and five returns ten, which main prints.'
      },
      takeaways: [
        'Array indices run 0 … length-1; bad ones throw.',
        'Strings are immutable — build new ones.',
        'Methods take arguments and return exactly one result.'
      ]
    }),

    topic('java', 'core', 'methods-and-oop', 'OOP, interfaces and design', 16, {
      title: 'Objects with intent',
      summary: 'Classes model things, interfaces model contracts, and composition keeps designs flexible.',
      paragraphs: [
        'A class declares fields (state) and methods (behaviour). The constructor initializes new objects; private fields with public methods protect invariants.',
        'An interface declares what a type can do without saying how. Programming to interfaces lets implementations swap without rewriting callers.',
        'Favour composition: build classes from other classes rather than deep inheritance chains. Inheritance models "is a"; composition models "has a".'
      ],
      narration:
        'A class bundles state and behaviour for one kind of object. This Counter keeps its value private and exposes increment and get. Because the field is private, no outside code can corrupt it. Interfaces describe what a type can do, and programming to them keeps designs flexible.',
      example: {
        code: 'public class Main {\n    static class Counter {\n        private int value = 0;\n        void increment() { value++; }\n        int get() { return value; }\n    }\n    public static void main(String[] args) {\n        Counter c = new Counter();\n        c.increment();\n        c.increment();\n        System.out.println(c.get());\n    }\n}',
        output: '2',
        narration:
          'The counter starts at zero. Two increments later, its getter reports two. The private field keeps the value safe.'
      },
      takeaways: [
        'Private fields + public methods protect invariants.',
        'Interfaces define contracts, not implementations.',
        'Prefer composition over deep inheritance.'
      ]
    }),

    topic('java', 'advanced', 'collections-and-errors', 'Collections, generics and exceptions', 15, {
      title: 'The professional toolkit',
      summary: 'ArrayList and HashMap replace hand-rolled storage; generics keep types safe; exceptions make failure explicit.',
      paragraphs: [
        'The Collections Framework ships the structures every program needs: ArrayList for growable lists, HashMap for key → value, HashSet for uniqueness — all generic, all typed.',
        'Generics put the type inside the angle brackets: ArrayList<Integer> holds integers and the compiler rejects anything else.',
        'Exceptions separate the happy path from failure handling. try/catch declares what can fail and what to do about it; unchecked bugs like bad indices still surface loudly.'
      ],
      narration:
        'Real programs lean on the collections framework. An ArrayList grows as needed, a HashMap answers lookups, and generics keep the compiler checking the types you actually store. Exceptions make failure a declared possibility rather than a silent corruption.',
      example: {
        code: 'import java.util.HashMap;\npublic class Main {\n    public static void main(String[] args) {\n        HashMap<String, Integer> ages = new HashMap<>();\n        ages.put("Ada", 36);\n        ages.put("Grace", 42);\n        System.out.println(ages.get("Grace"));\n    }\n}',
        output: '42',
        narration:
          'The map stores each age behind a name. Looking up Grace returns forty two. Generics ensure only strings and integers enter this map.'
      },
      takeaways: [
        'ArrayList, HashMap, HashSet cover most storage.',
        'Generics make the compiler enforce element types.',
        'try/catch makes failure explicit and recoverable.'
      ]
    }),

    topic('java', 'independent', 'testing-and-projects', 'Testing and real projects', 18, {
      title: 'Code you can trust',
      summary: 'Real projects separate layers, test edge cases and automate checks so refactoring stays safe.',
      paragraphs: [
        'Structure a project by responsibility: model classes hold data, services hold logic, and a small main wires them together. Each layer can be tested alone.',
        'Tests encode intent. Name them after behaviour ("rejects empty input"), cover edges first, and run the whole suite before every change.',
        'Debugging has a method: reproduce small, hypothesize, verify with the first failing assertion, fix the cause, then re-run the suite.'
      ],
      narration:
        'Trustworthy projects are tested projects. A test names one behaviour and checks it forever. When every edge case has a test, refactoring becomes safe because the suite catches regressions immediately. That is how small programs grow into real systems.',
      example: {
        code: 'public class Main {\n    static int clamp(int v, int lo, int hi) {\n        if (v < lo) return lo;\n        if (v > hi) return hi;\n        return v;\n    }\n    public static void main(String[] args) {\n        System.out.println(clamp(15, 0, 10) + " " + clamp(-5, 0, 10) + " " + clamp(7, 0, 10));\n    }\n}',
        output: '10 0 7',
        narration:
          'Clamp limits a value to a range. Fifteen clamps to ten, negative five clamps to zero, and seven is inside the range so it stays. Three cases, one small function, clear intent.'
      },
      takeaways: [
        'Separate model, logic and wiring.',
        'Name tests after behaviour; cover edges first.',
        'Reproduce small, fix the cause, re-run everything.'
      ]
    })
  ]

  topics[0].ex.quiz({
    level: 1,
    prompt: 'Where does a Java application start running?',
    options: ['In public static void main', 'At the top line of the file', 'Inside any loop', 'In the constructor'],
    answer: 0,
    hint: 'There is exactly one standard entry point.',
    explanation: 'The JVM calls main first — its signature is fixed: public static void main(String[] args).'
  })
  topics[0].ex.predict({
    level: 2,
    prompt: 'What does this program print?',
    answer: '13',
    code: 'public class Main {\n    public static void main(String[] args) {\n        int a = 3;\n        System.out.println(a * 4 + 1);\n    }\n}',
    hint: 'Multiplication binds tighter than addition.',
    explanation: 'a * 4 is 12, plus 1 is 13.'
  })
  topics[0].ex.fill({
    level: 2,
    prompt: 'Complete the Scanner usage so it reads a whole number.',
    code: 'Scanner in = new Scanner(System.in);\nint n = in.{{0}}();',
    blanks: [{ choices: ['nextInt', 'print', 'nextLine always', 'readInt'], answer: 'nextInt' }],
    hint: 'The method name says what it reads.',
    explanation: 'nextInt() reads the next whole number from standard input.'
  })
  topics[0].ex.code({
    level: 2,
    prompt: 'Read a number and print its square.',
    starter: 'import java.util.Scanner;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int n = in.nextInt();\n        // your code\n    }\n}',
    cases: [
      { input: '5', output: '25' },
      { input: '12', output: '144' }
    ],
    stdin: true,
    solution: 'import java.util.Scanner;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int n = in.nextInt();\n        System.out.println(n * n);\n    }\n}',
    hint: 'Multiply the number by itself and print the result.',
    hint2: 'Worked example with different values: input 10 prints 100.',
    explanation: 'n * n computes the square; System.out.println prints it on its own line.'
  })

  topics[1].ex.quiz({
    level: 2,
    prompt: 'Which comparison correctly tests text equality in Java?',
    options: ['a.equals(b)', 'a == b', 'a = b', 'a.compare(b) == 1'],
    answer: 0,
    hint: 'Strings are objects, not primitives.',
    explanation: '== checks whether two references point at the same object; .equals() compares the characters.'
  })
  topics[1].ex.predict({
    level: 2,
    prompt: 'What does this program print?',
    answer: 'yes',
    code: 'public class Main {\n    public static void main(String[] args) {\n        int x = 7;\n        if (x > 5 && x < 10) {\n            System.out.println("yes");\n        } else {\n            System.out.println("no");\n        }\n    }\n}',
    hint: 'Check each comparison, then combine with &&.',
    explanation: '7 is between 5 and 10, so both conditions hold and yes is printed.'
  })
  topics[1].ex.arrange({
    level: 2,
    prompt: 'Arrange these lines into a loop that prints 3, 2, 1.',
    lines: ['int i = 3;', 'while (i > 0) {', '    System.out.println(i);', '    i--;', '}'],
    hint: 'The loop must move toward its stopping condition.',
    explanation: 'i decrements each pass; the loop stops when i reaches 0.'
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
    solution: 'import java.util.Scanner;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int n = in.nextInt();\n        if (n > 0) {\n            System.out.println("POSITIVE");\n        } else if (n < 0) {\n            System.out.println("NEGATIVE");\n        } else {\n            System.out.println("ZERO");\n        }\n    }\n}',
    hint: 'Three outcomes need two conditions and a final else.',
    hint2: 'Worked example with different values: input -8 prints NEGATIVE.',
    explanation: 'The if handles positives, else if handles negatives, and the else catches exactly zero.'
  })

  topics[2].ex.quiz({
    level: 2,
    prompt: 'For int[] a = new int[5], which index is out of bounds?',
    options: ['5', '0', '4', '2'],
    answer: 0,
    hint: 'Indices start at 0.',
    explanation: 'Indices 0–4 are valid; a[5] throws ArrayIndexOutOfBoundsException.'
  })
  topics[2].ex.predict({
    level: 3,
    prompt: 'What does this program print?',
    answer: '4 a',
    code: 'public class Main {\n    public static void main(String[] args) {\n        String s = "java";\n        System.out.println(s.length() + " " + s.charAt(1));\n    }\n}',
    hint: 'length counts characters; charAt counts from zero.',
    explanation: '"java" has 4 characters, and charAt(1) is the second: a.'
  })
  topics[2].ex.trace({
    level: 3,
    prompt: 'Watch the method frame and the running total.',
    code: 'static int total(int[] values) {\n    int s = 0;\n    for (int v : values)\n        s += v;\n    return s;\n}',
    table: [
      { line: 2, vars: { s: '0' }, note: 'new frame: values = {2, 3, 5}' },
      { line: 4, vars: { v: '5', s: '10' }, note: 'after the third pass' },
      { line: 5, vars: { s: '10' }, note: 'return resumes the caller with 10' }
    ],
    asks: [
      { question: 'What value is returned to the caller?', answer: '10' },
      { question: 'How many times does the loop body run?', answer: '3' }
    ],
    hint: 'The enhanced for visits every element once.',
    explanation: 'Three passes add 2, 3 and 5; the return hands 10 back to the caller.'
  })
  topics[2].ex.code({
    level: 3,
    prompt: 'Read n, then n numbers, and print the largest.',
    cases: [
      { input: '4\n3 9 2 7', output: '9' },
      { input: '1\n-5', output: '-5' }
    ],
    stdin: true,
    solution: 'import java.util.Scanner;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int n = in.nextInt();\n        int best = 0;\n        for (int i = 0; i < n; i++) {\n            int v = in.nextInt();\n            if (i == 0 || v > best)\n                best = v;\n        }\n        System.out.println(best);\n    }\n}',
    hint: 'Seed the running best from the first value read — not from 0.',
    hint2: 'Worked example with different values: 8 2 leaves best at 8.',
    explanation: 'The first value seeds best; later values replace it only when larger, so all-negative input works.'
  })

  topics[3].ex.quiz({
    level: 3,
    prompt: 'What does an interface define?',
    options: [
      'A contract of what a type can do, without saying how',
      'The full implementation of every method',
      'A place to store global variables',
      'The program entry point'
    ],
    answer: 0,
    hint: 'Interfaces describe ability, not behaviour.',
    explanation: 'An interface lists method signatures; each implementing class supplies the behaviour.'
  })
  topics[3].ex.predict({
    level: 3,
    prompt: 'What does this program print?',
    answer: '2',
    code: 'public class Main {\n    static class Counter {\n        private int value = 0;\n        void increment() { value++; }\n        int get() { return value; }\n    }\n    public static void main(String[] args) {\n        Counter c = new Counter();\n        c.increment();\n        c.increment();\n        System.out.println(c.get());\n    }\n}',
    hint: 'Each increment adds one to the object’s own private state.',
    explanation: 'The counter starts at 0 and is incremented twice, so get() reports 2.'
  })
  topics[3].ex.match({
    level: 3,
    prompt: 'Match each OOP idea to its meaning.',
    pairs: [
      { left: 'Encapsulation', right: 'Private state guarded by public methods' },
      { left: 'Interface', right: 'A contract of abilities without implementation' },
      { left: 'Composition', right: 'Building a class from other objects it owns' }
    ],
    hint: 'One hides, one promises, one assembles.',
    explanation: 'Encapsulation hides details, interfaces promise abilities, composition assembles behaviour from parts.'
  })
  topics[3].ex.compare({
    level: 4,
    prompt: 'Two designs for a notification sender. Which scales better and why?',
    a: {
      label: 'Solution A',
      code: 'interface Sender { void send(String msg); }\nclass EmailSender implements Sender { … }\nclass SmsSender implements Sender { … }'
    },
    b: {
      label: 'Solution B',
      code: 'class Sender {\n    void sendEmail(String msg) { … }\n    void sendSms(String msg) { … }\n}'
    },
    options: [
      'A — adding a channel means one new class; callers depend on the interface, not on every method',
      'B — one class is always simpler',
      'They scale identically',
      'A — because interfaces are faster at runtime'
    ],
    answer: 0,
    hint: 'What changes when a third channel arrives?',
    explanation: 'A grows by adding one implementation; B grows every class and every caller. The open/closed principle favours A.'
  })

  topics[4].ex.quiz({
    level: 3,
    prompt: 'Which collection maps unique keys to values?',
    options: ['HashMap', 'ArrayList', 'String[]', 'StringBuilder'],
    answer: 0,
    hint: 'The name says map.',
    explanation: 'HashMap stores values behind keys and answers lookups directly.'
  })
  topics[4].ex.fill({
    level: 3,
    prompt: 'Complete the generic list declaration so it holds only integers.',
    code: 'ArrayList<{{0}}> nums = new ArrayList<>();',
    blanks: [{ choices: ['Integer', 'int', 'Number always', 'Object'], answer: 'Integer' }],
    hint: 'Generics need reference types, and the wrapper of int is…',
    explanation: 'ArrayList<Integer> is the standard generic list of whole numbers (autoboxing bridges int).'
  })
  topics[4].ex.debug({
    level: 4,
    prompt: 'This method claims to return the first word of a sentence but fails on empty input. Find the bug.',
    code: 'static String firstWord(String s) {\n    int space = s.indexOf(" ");\n    return s.substring(0, space);\n}',
    bugLine: 3,
    lineChoices: [1, 2, 3],
    reasons: [
      'Line 3 assumes a space exists; when indexOf returns -1 for a one-word (or empty) string, substring(0, -1) throws',
      'Line 1 should return void',
      'Line 2 should use lastIndexOf',
      'substring cannot be used on String'
    ],
    reasonAnswer: 0,
    fix: 'return space == -1 ? s : s.substring(0, space);',
    hint: 'What does indexOf return when the character is absent?',
    hint2: 'Worked example with different values: "hello world" works, but "hello" crashes.',
    explanation: 'indexOf returns -1 when there is no space; substring(0, -1) throws StringIndexOutOfBoundsException. Handle the no-space case explicitly.'
  })
  topics[4].ex.code({
    level: 4,
    prompt: 'Read n and n numbers, then print how many are even.',
    cases: [
      { input: '5\n1 2 3 4 5', output: '2' },
      { input: '3\n2 4 6', output: '3' }
    ],
    stdin: true,
    solution: 'import java.util.Scanner;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int n = in.nextInt();\n        int count = 0;\n        for (int i = 0; i < n; i++) {\n            int v = in.nextInt();\n            if (v % 2 == 0)\n                count++;\n        }\n        System.out.println(count);\n    }\n}',
    hint: 'A counter adds 1 for each match.',
    hint2: 'Worked example with different values: "1 1 1" prints 0.',
    explanation: 'One pass checks each value with % 2 and counts matches.'
  })
  topics[4].ex.explain({
    level: 4,
    prompt: 'Explain when to use try/catch and when to let an exception propagate.',
    modelAnswer:
      'Catch an exception when this layer can genuinely handle it — recover, retry, or translate it into a meaningful message. Let it propagate when handling belongs to a caller that has more context. Never catch broadly and ignore: silent catch blocks hide real bugs. Translate low-level exceptions into domain-level ones at layer boundaries.',
    hint: 'Handle where you can act; pass on where you cannot.',
    explanation: 'Exception handling belongs at the layer with enough context to respond meaningfully.'
  })

  topics[5].ex.debug({
    level: 5,
    prompt: 'This gradebook compiles but reports wrong averages. Find the bug.',
    code: 'static double average(int[] scores) {\n    int total = 0;\n    for (int s : scores)\n        total += s;\n    return total / scores.length;\n}',
    bugLine: 5,
    lineChoices: [1, 2, 4, 5],
    reasons: [
      'Line 5 divides int by int, so Java throws away the fraction before the implicit conversion to double',
      'Line 1 must return int',
      'Line 2 should start total at 1',
      'Line 4 adds one value too many'
    ],
    reasonAnswer: 0,
    fix: 'return (double) total / scores.length;',
    hint: 'Integer division happens before the result becomes a double.',
    hint2: 'Worked example with different values: scores 2, 3, 5 give 3.0 instead of about 3.33.',
    explanation: 'total / length is integer division; cast one operand to double first to keep the fraction.'
  })
  topics[5].ex.code({
    level: 5,
    prompt: 'Read n and n scores (one per line), then print the total and the best on one line.',
    cases: [
      { input: '3\n7\n9\n8', output: '24 9' },
      { input: '1\n5', output: '5 5' }
    ],
    stdin: true,
    solution: 'import java.util.Scanner;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int n = in.nextInt();\n        int total = 0;\n        int best = 0;\n        for (int i = 0; i < n; i++) {\n            int v = in.nextInt();\n            total += v;\n            if (i == 0 || v > best)\n                best = v;\n        }\n        System.out.println(total + " " + best);\n    }\n}',
    hint: 'Track two accumulators in one pass.',
    hint2: 'Worked example with different values: 4 and 6 print "10 6".',
    explanation: 'One loop accumulates the total and keeps the running best.'
  })
  topics[5].ex.explain({
    level: 5,
    prompt: 'A project works in production but tests fail after a refactor. What is your plan?',
    modelAnswer:
      'First determine whether the refactor changed behaviour or the tests encoded an accident: run the failing test alone, inspect the first failing assertion, and compare with the intended contract. If behaviour changed accidentally, fix the code and add a regression test. If the tests pinned an implementation detail, update them deliberately — and record why in the commit.',
    hint: 'Contract vs accident: which changed?',
    explanation: 'Tests failing after a refactor signal either a real regression or over-specified tests; decide deliberately which it is.'
  })

  /* ================================================================ */
  /* Phase 2 expansion — four new topics across the learning path     */
  /* ================================================================ */

  topics.push(
    topic('java', 'foundation', 'scanner-and-formatting', 'Scanner and formatting', 14, {
      title: 'Reading input without surprises',
      summary: 'Scanner answers different questions with different methods — and printf decides how results look.',
      paragraphs: [
        'Scanner is a question-asker: nextInt() reads one whole number, next() reads one whitespace-separated token, and nextLine() reads everything up to the end of the line. Mixing them carelessly is the classic bug — nextInt() leaves the newline in the buffer, so a following nextLine() returns an empty string.',
        'Formatting is presentation logic. printf("score: %d%%", n) embeds a number and escapes the percent sign; concatenation ("sum = " + (a + b)) is fine for simple cases but clumsy for aligned columns or fixed decimals.',
        'Decide the input shape first — one number, a word, a whole sentence — then pick the matching method. Decide the output shape second, then pick printf or println. Reading and formatting are two separate decisions.'
      ],
      narration:
        'The scanner reads a whole number with next int, then the rest of the line with next line. The format string prints the score with a percent sign, where the doubled percent is an escaped literal. Different questions need different reader methods, and formatting decides only how the answer looks.',
      example: {
        code: 'import java.util.Scanner;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int score = in.nextInt();\n        System.out.printf("score: %d%%\\n", score);\n    }\n}',
        output: 'score: 85%',
        narration:
          'Next int reads the number the user typed. The format string prints the label, the number in decimal, and a literal percent sign written as two percents, followed by a new line.'
      },
      takeaways: [
        'nextInt reads a number; nextLine reads a whole line.',
        'nextLine after nextInt often returns "" — the newline is still buffered.',
        'printf controls layout; %% prints a literal percent.'
      ]
    }),

    topic('java', 'logical', 'input-validation', 'Input validation', 14, {
      title: 'Trust nothing that comes from outside',
      summary: 'Validate input at the boundary — before it reaches the logic that assumes it is sane.',
      paragraphs: [
        'Everything a user, file or network sends is a claim, not a fact. "abc" is not a number, -5 is not an age, 1000 is not a percentage. Parse with a guard: check the shape (does it parse?), then check the range, and only then let the value into your logic.',
        'Exceptions are part of the contract: Integer.parseInt("abc") throws NumberFormatException. You can guard with try/catch or pre-check with a regex or character scan — either way, handle the failure where the program can still respond to the user.',
        'Validate at the edge, once. Deep inside the code every value should already be trustworthy; if the same check appears in five places, it belongs in the one place where the data enters.'
      ],
      narration:
        'Parsing happens before any comparison. If the text is not a number, the program says invalid input instead of crashing. Then the range check sends real numbers to the eligible or not branches. Two guards, each at the boundary, keep the inner logic simple.',
      example: {
        code: 'import java.util.Scanner;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        String text = in.nextLine();\n        try {\n            int age = Integer.parseInt(text);\n            System.out.println(age >= 18 ? "adult" : "minor");\n        } catch (NumberFormatException e) {\n            System.out.println("invalid input");\n        }\n    }\n}',
        output: 'adult',
        narration:
          'The line is parsed inside a try block. If parsing succeeds, the ternary prints adult or minor based on the range. If the text is not a number, the catch block runs and reports invalid input instead of crashing.'
      },
      takeaways: [
        'Check the shape (parses?) before the range.',
        'Catch the specific exception you expect.',
        'Validate once, at the boundary.'
      ]
    }),

    topic('java', 'solving', 'methods-and-recursion', 'Methods and recursion', 16, {
      title: 'Name the steps, reuse the reasoning',
      summary: 'Methods package a step behind a name; recursion applies the same name to a smaller problem.',
      paragraphs: [
        'A method has a signature (return type, name, parameters) and a body. Parameters are local: the caller passes values, the method works with its own copies, and return hands the answer back. Overloading lets one name serve several shapes — as long as each version does the same job.',
        'Recursion replaces a loop with self-reference: sum(n) = n + sum(n - 1), with a base case that answers directly. Each call gets its own frame; the deep frame returns first and every waiting frame finishes the arithmetic on the way back.',
        'Choose recursion when the problem is naturally self-similar (trees, nested structures, divide and choose); choose a loop when the state is a simple counter. Either way, name your steps — a method with one clear job is a sentence in the story of your program.'
      ],
      narration:
        'The method sum takes a number and adds it to the sum of everything smaller. Zero answers zero immediately. Each waiting frame then adds its own number as the answers come back up, and the outermost frame prints the final total.',
      example: {
        code: 'public class Main {\n    static int sum(int n) {\n        if (n <= 0) return 0;\n        return n + sum(n - 1);\n    }\n    public static void main(String[] args) {\n        System.out.println(sum(4));\n    }\n}',
        output: '10',
        narration:
          'Sum of four calls sum of three, down to sum of zero, which answers zero. Then each frame adds its own n: one, three, six, ten — and ten is printed.'
      },
      takeaways: [
        'Parameters are local copies owned by the method.',
        'Base case first, recursive step second.',
        'Overloads share a name — keep them sharing a meaning.'
      ]
    }),

    topic('java', 'core', 'inheritance-and-polymorphism', 'Inheritance and polymorphism', 16, {
      title: 'One interface, many shapes',
      summary: 'extends shares structure; overriding changes behaviour; the reference type decides what you can call.',
      paragraphs: [
        'A subclass inherits the fields and methods of its superclass — "Dog is an Animal" — and can add fields of its own or override methods to change behaviour. super(...) calls the parent constructor; @Override documents that a method intentionally replaces one from above.',
        'Polymorphism is the payoff: a variable typed Animal can hold a Dog, and a call to speak() runs the Dog version. The object\'s real type decides the behaviour; the reference type only decides which methods are visible to the compiler.',
        'Inheritance models a true is-a relationship. When the relationship is weaker ("has-a"), compose instead: a Car has an Engine, it is not an Engine. Misusing extends couples classes that should stay independent.'
      ],
      narration:
        'The variable x has type Animal but holds a Dog. Calling speak runs the Dog version, because the object decides the behaviour — that is polymorphism. The reference type only controls which methods the compiler lets you call.',
      example: {
        code: 'class Animal {\n    String speak() { return "..."; }\n}\nclass Dog extends Animal {\n    String speak() { return "woof"; }\n}\npublic class Main {\n    public static void main(String[] args) {\n        Animal x = new Dog();\n        System.out.println(x.speak());\n    }\n}',
        output: 'woof',
        narration:
          'Dog overrides speak. Even though the variable is declared as Animal, the object inside is a Dog, so the overridden method runs and prints woof.'
      },
      takeaways: [
        'extends means is-a; has-a means compose, not extend.',
        'The object\'s type decides which override runs.',
        '@Override protects you from silent signature mistakes.'
      ]
    })
  )

  /* ---------- scanner and formatting ---------- */
  topics[6].ex.quiz({
    level: 1,
    prompt: 'Which Scanner method reads an entire line, spaces included?',
    options: ['nextLine()', 'nextInt()', 'next()', 'read()'],
    answer: 0,
    hint: 'The name mentions the unit it reads.',
    explanation: 'nextLine() consumes up to the newline; nextInt reads one number and next() one token.'
  })
  topics[6].ex.truefalse({
    level: 2,
    prompt: 'Judge the claim: after nextInt() reads a number, the newline stays in the buffer for the next read.',
    code: 'Scanner in = new Scanner(System.in);\nint n = in.nextInt();\nString rest = in.nextLine();',
    answer: true,
    hint: 'What does nextInt leave behind at the end of the line?',
    explanation: 'nextInt consumes the digits but not the trailing newline — the classic reason the next nextLine() comes back empty.'
  })
  topics[6].ex.predict({
    level: 2,
    prompt: 'What does this program print?',
    answer: 'Code',
    code: 'public class Main {\n    public static void main(String[] args) {\n        String s = "CodeLook";\n        System.out.println(s.substring(0, 4));\n    }\n}',
    hint: 'substring takes characters from the start index up to (but not including) the end index.',
    hint2: 'Worked example with different values: "abcdef".substring(1, 3) is "bc".',
    explanation: 'Indices 0 to 3 spell C, o, d, e.'
  })
  topics[6].ex.predict({
    level: 2,
    prompt: 'What does this program print?',
    answer: '50%',
    code: 'public class Main {\n    public static void main(String[] args) {\n        int pct = 50;\n        System.out.println(pct + "%");\n    }\n}',
    hint: 'A String and an int joined with + concatenate, they do not add.',
    explanation: 'The int converts to text and the plus glues it to "%", printing 50%.'
  })
  topics[6].ex.fill({
    level: 2,
    prompt: 'Complete the read so n receives a whole number.',
    code: 'Scanner in = new Scanner(System.in);\nint n = in.{{0}}();',
    blanks: [{ choices: ['nextInt', 'nextLine', 'next'], answer: 'nextInt' }],
    hint: 'The value is an int, so the reader should be too.',
    explanation: 'nextInt() parses the next whitespace-separated token as an integer.'
  })
  topics[6].ex.step({
    level: 3,
    prompt: 'The input line is "5 9". The first read just finished. What happens next?',
    code: 'Scanner in = new Scanner(System.in);\nint n = in.nextInt();\nint m = in.nextInt();\nSystem.out.println(n + m);',
    state: 'nextInt() has read 5; the cursor sits after the space',
    options: [
      'The second nextInt() reads 9 and the program prints 14',
      'The second nextInt() reads 5 again',
      'An error — the line is fully consumed',
      'println runs before m is read'
    ],
    answer: 0,
    hint: 'Each read resumes from the current position in the input.',
    explanation: 'Whitespace between tokens is skipped, so the second read picks up 9 and the sum is 14.'
  })
  topics[6].ex.match({
    level: 2,
    prompt: 'Match each reader to what it reads.',
    pairs: [
      { left: 'nextInt()', right: 'One whole number' },
      { left: 'next()', right: 'One whitespace-separated token' },
      { left: 'nextLine()', right: 'The entire line including spaces' }
    ],
    hint: 'Think in units: number, token, line.',
    explanation: 'Each method draws the boundary differently — number, word, or full line.'
  })
  topics[6].ex.code({
    level: 3,
    prompt: 'Read two integers from one line and print them as "sum = X".',
    cases: [
      { input: '3 4', output: 'sum = 7' },
      { input: '-5 5', output: 'sum = 0' }
    ],
    stdin: true,
    solution: 'import java.util.Scanner;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int a = in.nextInt();\n        int b = in.nextInt();\n        System.out.println("sum = " + (a + b));\n    }\n}',
    starter: 'import java.util.Scanner;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int a = in.nextInt();\n        int b = in.nextInt();\n        // print "sum = X" where X is a + b\n    }\n}',
    hint: 'Add inside parentheses so the sum is computed before concatenation.',
    hint2: 'Worked example with different values: 1 and 2 print "sum = 3".',
    explanation: 'Two nextInt calls collect the values; the concatenation joins the label with their sum.'
  })
  topics[6].ex.multiselect({
    level: 2,
    prompt: 'Which of these are Scanner instance methods?',
    options: ['nextInt()', 'nextLine()', 'next()', 'parseInt()'],
    answers: [0, 1, 2],
    hint: 'One of the four belongs to Integer, not to a Scanner object.',
    hint3: 'Scanner answers questions about the input stream — the odd one out converts strings.',
    explanation: 'nextInt, nextLine and next read from the stream; parseInt is a static method on Integer.'
  })

  /* ---------- input validation ---------- */
  topics[7].ex.quiz({
    level: 2,
    prompt: 'Where should input from the user be validated?',
    options: [
      'As early as possible, before the value reaches the logic',
      'Only in the final output stage',
      'Nowhere — the compiler checks it',
      'Inside every method that uses the value'
    ],
    answer: 0,
    hint: 'One check at the door beats five checks in the hallway.',
    explanation: 'Validating at the boundary keeps the inner logic simple and the checks in one place.'
  })
  topics[7].ex.truefalse({
    level: 2,
    prompt: 'Judge the claim: Integer.parseInt("abc") throws NumberFormatException.',
    code: 'try {\n    int n = Integer.parseInt("abc");\n} catch (NumberFormatException e) {\n    System.out.println("invalid");\n}',
    answer: true,
    hint: 'What kind of value is "abc" when a number is demanded?',
    explanation: 'The text cannot be parsed as an integer, so the conversion throws NumberFormatException — which this catch handles.'
  })
  topics[7].ex.debug({
    level: 3,
    prompt: 'A 18-year-old is rejected as under age. Find the bug.',
    code: 'import java.util.Scanner;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int age = in.nextInt();\n        if (age > 18) {\n            System.out.println("ELIGIBLE");\n        } else {\n            System.out.println("NOT ELIGIBLE");\n        }\n    }\n}',
    bugLine: 6,
    lineChoices: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    reasons: [
      'Line 6 uses > instead of >=, so exactly 18 falls into the else branch',
      'Line 5 should read a String instead of an int',
      'Line 7 prints the wrong label',
      'Line 10 closes the class too early'
    ],
    reasonAnswer: 0,
    fix: 'if (age >= 18)',
    hint: 'The rule is "18 or more" — check whether the boundary value itself passes.',
    hint2: 'Worked example with different values: age 17 correctly fails; age 18 should not.',
    explanation: 'Off-by-one at the boundary: >= includes 18, > excludes it.'
  })
  topics[7].ex.fill({
    level: 3,
    prompt: 'Complete the condition so adults (18 and over) pass the check.',
    code: 'int age = in.nextInt();\nif (age {{0}} 18) {\n    System.out.println("ELIGIBLE");\n}',
    blanks: [{ choices: ['>=', '>', '=='], answer: '>=' }],
    hint: 'The boundary value itself must be included.',
    explanation: '>= reads "greater than or equal to" and admits exactly-18 users.'
  })
  topics[7].ex.step({
    level: 3,
    prompt: 'The user typed -5 for a score. What should the guarded program do next?',
    code: 'int score = in.nextInt();\nif (score < 0 || score > 100) {\n    // ???\n}\n// use score',
    state: 'the range check has just evaluated to true',
    options: [
      'Reject the value — report the error instead of using score',
      'Continue and use -5 in the logic',
      'Silently change the score to 0 without telling the user',
      'Throw away the whole program'
    ],
    answer: 0,
    hint: 'Validation means the bad value never reaches the logic.',
    explanation: 'A failed check must divert the flow — report or re-prompt — so the logic only ever sees valid data.'
  })
  topics[7].ex.code({
    level: 3,
    prompt: 'Read a score and print PASS (50–100), FAIL (0–49), or INVALID when outside 0–100.',
    cases: [
      { input: '75', output: 'PASS' },
      { input: '30', output: 'FAIL' },
      { input: '150', output: 'INVALID' }
    ],
    stdin: true,
    solution: 'import java.util.Scanner;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int score = in.nextInt();\n        if (score < 0 || score > 100) {\n            System.out.println("INVALID");\n        } else if (score >= 50) {\n            System.out.println("PASS");\n        } else {\n            System.out.println("FAIL");\n        }\n    }\n}',
    starter: 'import java.util.Scanner;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int score = in.nextInt();\n        // INVALID outside 0..100, PASS at 50+, else FAIL\n    }\n}',
    hint: 'Check the range first, then the pass mark.',
    hint2: 'Worked example with different values: 101 prints INVALID, 50 prints PASS.',
    explanation: 'The first branch traps out-of-range values; the remaining two split at the pass mark.'
  })
  topics[7].ex.explain({
    level: 4,
    prompt: 'Explain why validating the same age in five different methods is a design problem.',
    modelAnswer:
      'When every method re-checks the same rule, the rule lives in five places — and the moment the rule changes (18 becomes 21), you must find and fix all five, hoping none is missed. It also hides the real contract: callers cannot tell which methods tolerate bad data and which assume good data. The fix is to validate once where the data enters, then let the rest of the program trust its own inputs, with a single source of truth for the rule itself.',
    hint: 'What happens when the rule changes next month?',
    explanation: 'Duplicate checks scatter the contract; boundary validation keeps one trustworthy entry point.'
  })
  topics[7].ex.multiselect({
    level: 2,
    prompt: 'Which of these deserve validation before use?',
    options: [
      'Text converted to numbers with parseInt',
      'Values read from files or the network',
      'Numbers the user typed into a form',
      'Constants you wrote yourself in the source'
    ],
    answers: [0, 1, 2],
    hint: 'One of the four can never be wrong at runtime.',
    hint3: 'Validation protects against values that vary — which sources can vary?',
    explanation: 'Anything from outside the program is a claim: parses, ranges and formats all need checking. Compile-time constants do not.'
  })

  /* ---------- methods and recursion ---------- */
  topics[8].ex.recursion({
    level: 3,
    prompt: 'Follow the calls and predict what this program prints.',
    code: 'public class Main {\n    static int f(int n) {\n        if (n == 0) return 1;\n        return n * f(n - 1);\n    }\n    public static void main(String[] args) {\n        System.out.println(f(4));\n    }\n}',
    answer: '24',
    choices: ['4', '12', '24', '120'],
    hint: 'Unwind from f(4) to f(0), then multiply back up.',
    hint2: 'Worked example with different values: f(3) = 6.',
    explanation: '4 × 3 × 2 × 1 × f(0), with f(0) returning 1, gives 24.'
  })
  topics[8].ex.predict({
    level: 3,
    prompt: 'What does this program print?',
    answer: '13',
    code: 'public class Main {\n    static int triple(int x) {\n        return x * 3;\n    }\n    public static void main(String[] args) {\n        System.out.println(triple(4) + 1);\n    }\n}',
    hint: 'Call first, then add — precedence is on your side.',
    explanation: 'triple(4) returns 12, and 12 + 1 prints 13.'
  })
  topics[8].ex.trace({
    level: 3,
    prompt: 'Trace the frames of sum(3) below.',
    code: 'static int sum(int n) {\n    if (n <= 0) return 0;\n    return n + sum(n - 1);\n}\n// sum(3) is called',
    table: [
      { line: 3, vars: { frame: 'sum(3)', waiting: 'n = 3' }, note: 'calls sum(2)' },
      { line: 3, vars: { frame: 'sum(1)', waiting: 'n = 1' }, note: 'calls sum(0)' },
      { line: 3, vars: { frame: 'sum(0)', result: '0' }, note: 'base case answers' },
      { line: 3, vars: { frame: 'unwind', result: '6' }, note: '1 + 2 + 3' }
    ],
    asks: [
      { question: 'Which frame answers first?', answer: 'sum(0)' },
      { question: 'What does sum(3) finally return?', answer: '6' }
    ],
    hint: 'The deepest frame returns first; additions happen on the way back.',
    explanation: 'sum(0) returns 0, then each frame adds its own n: 1, 3, 6.'
  })
  topics[8].ex.fill({
    level: 3,
    prompt: 'Complete the method header so it defines a method named double that returns an int.',
    code: 'public static {{0}} double(int n) {\n    return n * 2;\n}',
    blanks: [{ choices: ['int', 'void', 'static'], answer: 'int' }],
    hint: 'The header order is modifiers, return type, name, parameters.',
    explanation: 'int is the return type — the method hands back an int, matching the return statement.'
  })
  topics[8].ex.step({
    level: 3,
    prompt: 'f(4) has just been called and n is not yet 0. What happens next?',
    code: 'static int f(int n) {\n    if (n == 0) return 1;\n    return n * f(n - 1);\n}',
    state: 'a frame for f(4) exists with n = 4',
    options: [
      'A new frame for f(3) is created on top of f(4)',
      'f(4) returns 4 immediately',
      'The base case runs and returns 1',
      'main exits — no more frames are possible'
    ],
    answer: 0,
    hint: 'Each call waits for the next one to answer.',
    explanation: 'The recursive call pushes another frame until n reaches 0 at the base case.'
  })
  topics[8].ex.code({
    level: 3,
    prompt: 'Read n and print the sum of its digits (e.g. 1234 → 10).',
    cases: [
      { input: '1234', output: '10' },
      { input: '7', output: '7' }
    ],
    stdin: true,
    solution: 'import java.util.Scanner;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int n = in.nextInt();\n        int sum = 0;\n        while (n > 0) {\n            sum += n % 10;\n            n /= 10;\n        }\n        System.out.println(sum);\n    }\n}',
    starter: 'import java.util.Scanner;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int n = in.nextInt();\n        int sum = 0;\n        // peel off the last digit each pass until none remain\n        System.out.println(sum);\n    }\n}',
    hint: '% 10 grabs the last digit; / 10 drops it.',
    hint2: 'Worked example with different values: 909 prints 18.',
    explanation: 'Each pass adds the last digit and removes it; the loop ends when no digits remain.'
  })
  topics[8].ex.arrange({
    level: 3,
    prompt: 'Arrange these lines into a complete, compilable program.',
    lines: [
      'public class Main {',
      '    public static void main(String[] args) {',
      '        System.out.println(square(5));',
      '    }',
      '    static int square(int x) {',
      '        return x * x;',
      '    }',
      '}'
    ],
    hint: 'Class opens first; main contains the call; the helper square closes the class.',
    explanation: 'Braces must nest correctly: class → main (with the call) → square method → closing braces.'
  })
  topics[8].ex.compare({
    level: 4,
    prompt: 'Compare the loop and the recursion that both sum 1..n.',
    a: { label: 'Solution A', code: 'int s = 0;\nfor (int i = 1; i <= n; i++) s += i;\nreturn s;' },
    b: { label: 'Solution B', code: 'if (n <= 0) return 0;\nreturn n + sum(n - 1);' },
    options: [
      'Both do about n additions; B additionally keeps n frames on the call stack',
      'A is O(n) and B is O(n²)',
      'B uses less memory because it has no variables',
      'They are identical down to the machine code'
    ],
    answer: 0,
    hint: 'Count additions, then count what each keeps alive while working.',
    explanation: 'Same arithmetic work; recursion pays for it in pending stack frames.'
  })

  /* ---------- inheritance and polymorphism ---------- */
  topics[9].ex.quiz({
    level: 3,
    prompt: 'What does `class Dog extends Animal` establish?',
    options: [
      'Dog is an Animal: it inherits Animal\'s fields and methods',
      'Animal is a Dog: Animal inherits from Dog',
      'Dog and Animal are unrelated classes with similar names',
      'Dog copies Animal\'s source code at compile time'
    ],
    answer: 0,
    hint: 'Read it as an English sentence.',
    explanation: 'extends builds an is-a relationship: a Dog object is an Animal wherever an Animal is expected.'
  })
  topics[9].ex.predict({
    level: 3,
    prompt: 'What does this program print?',
    answer: 'woof',
    code: 'class Animal {\n    String speak() { return "..."; }\n}\nclass Dog extends Animal {\n    String speak() { return "woof"; }\n}\npublic class Main {\n    public static void main(String[] args) {\n        Animal x = new Dog();\n        System.out.println(x.speak());\n    }\n}',
    hint: 'The reference type picks the visible methods; the object picks the behaviour.',
    hint2: 'Worked example with different values: new Animal() would print "...".',
    explanation: 'x is declared Animal but holds a Dog, so the overridden speak() runs — polymorphism in one line.'
  })
  topics[9].ex.truefalse({
    level: 3,
    prompt: 'Judge the claim: a subclass inherits the public methods of its superclass unless it overrides them.',
    code: 'class Animal {\n    public String speak() { return "..."; }\n}\nclass Dog extends Animal {\n    public String speak() { return "woof"; }\n}',
    answer: true,
    hint: 'What does a Dog object have unless it redefines something?',
    explanation: 'Inheritance brings the parent\'s methods along; an override replaces one, the rest remain available.'
  })
  topics[9].ex.match({
    level: 3,
    prompt: 'Match each keyword to its job.',
    pairs: [
      { left: 'extends', right: 'Creates an is-a relationship with a superclass' },
      { left: '@Override', right: 'Documents that a method intentionally replaces a parent method' },
      { left: 'super', right: 'Calls the parent constructor or parent method' }
    ],
    hint: 'One builds the relationship, one documents a replacement, one reaches upward.',
    explanation: 'extends inherits, @Override documents, super delegates to the parent.'
  })
  topics[9].ex.fill({
    level: 3,
    prompt: 'Complete the declaration so Dog inherits from Animal.',
    code: 'class Animal { }\nclass Dog extends {{0}} { }',
    blanks: [{ choices: ['Animal', 'Dog', 'String'], answer: 'Animal' }],
    hint: 'The parent class comes after extends.',
    explanation: 'extends names the superclass — Animal is the one being inherited.'
  })
  topics[9].ex.debug({
    level: 4,
    prompt: 'Creating a Dog prints "..." instead of "woof". Find the bug.',
    code: 'class Animal {\n    String speak() { return "..."; }\n}\nclass Dog extends Animal {\n    String Speaks() { return "woof"; }\n}\npublic class Main {\n    public static void main(String[] args) {\n        Dog d = new Dog();\n        System.out.println(d.speak());\n    }\n}',
    bugLine: 5,
    lineChoices: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    reasons: [
      'Line 5 is named Speaks, not speak — so it is a new method, not an override',
      'Line 2 should be private',
      'Line 10 creates the wrong class',
      'Line 11 should print Speaks()'
    ],
    reasonAnswer: 0,
    fix: 'Rename Speaks to speak.',
    hint: 'An override must match the parent\'s name and signature exactly.',
    hint2: 'Worked example: with speak() spelled correctly, the Dog version runs.',
    explanation: 'Java only overrides on an exact signature match — a differently named method simply adds a new one.'
  })
  topics[9].ex.code({
    level: 4,
    prompt: 'Define a Counter class with a tick() method, then read n, tick n times, and print the count.',
    cases: [
      { input: '3', output: '3' },
      { input: '0', output: '0' }
    ],
    stdin: true,
    solution: 'import java.util.Scanner;\nclass Counter {\n    int n = 0;\n    void tick() {\n        n++;\n    }\n}\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int times = in.nextInt();\n        Counter c = new Counter();\n        for (int i = 0; i < times; i++) {\n            c.tick();\n        }\n        System.out.println(c.n);\n    }\n}',
    starter: 'import java.util.Scanner;\nclass Counter {\n    // a field n and a method tick() that increments it\n}\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int times = in.nextInt();\n        Counter c = new Counter();\n        // tick n times, then print c.n\n    }\n}',
    hint: 'The object keeps its own state — tick updates that state, main only calls it.',
    hint2: 'Worked example with different values: input 1 prints 1.',
    explanation: 'Each tick() call increments the object\'s own field; after n calls the field holds n.'
  })
  topics[9].ex.multiselect({
    level: 3,
    prompt: 'Which of these are object-oriented programming principles?',
    options: ['Encapsulation', 'Inheritance', 'Polymorphism', 'Compilation'],
    answers: [0, 1, 2],
    hint: 'One of the four is something a compiler does, not a design idea.',
    hint3: 'Think about bundling data with behaviour, is-a relationships, and many shapes behind one interface.',
    explanation: 'Encapsulation, inheritance and polymorphism are OOP pillars; compilation is just how Java runs.'
  })
  topics[9].ex.explain({
    level: 4,
    prompt: 'When would you model a Car with an Engine field instead of extending Engine? Explain the rule of thumb.',
    modelAnswer:
      'extends should model a true is-a relationship: a Car is not an Engine, so inheriting from it would be nonsense — you could not drive() an Engine or honk() a Car through that hierarchy. Composition ("Car has an Engine") keeps the two concepts independent: the engine can be swapped, tested and replaced without touching Car\'s type. The rule of thumb: if you can honestly say "every X is a Y" forever, extend; otherwise, hold it as a field.',
    hint: 'Ask "is a car an engine?" out loud.',
    explanation: 'Inheritance couples types along a real is-a axis; composition assembles behaviour from parts that stay interchangeable.'
  })

  const placement = [
    placementOf({ format: 'quiz', level: 2, prompt: 'What does System.out.println(x) do?', options: ['Prints x and moves to a new line', 'Reads x from input', 'Deletes x', 'Compiles x'], answer: 0, hint: 'The name says print line.', explanation: 'println prints its argument and ends the line.' }, 'foundation', 'java.placement.p1'),
    placementOf({ format: 'predict', answer: '8', level: 2, prompt: 'What does this program print?', code: 'public class Main {\n    public static void main(String[] args) {\n        int x = 2;\n        System.out.println(x + x * 3);\n    }\n}', hint: 'Multiplication binds tighter than addition.', explanation: 'x + x * 3 = 2 + 6 = 8.' }, 'foundation', 'java.placement.p2'),
    placementOf({ format: 'quiz', level: 2, prompt: 'Which tests whether two Strings hold the same characters?', options: ['a.equals(b)', 'a == b', 'a = b', 'a.compare(b)'], answer: 0, hint: 'Strings are objects.', explanation: '.equals() compares string contents.' }, 'logical', 'java.placement.p3'),
    placementOf({ format: 'predict', answer: 'even', level: 2, prompt: 'What does this program print?', code: 'public class Main {\n    public static void main(String[] args) {\n        int x = 8;\n        if (x % 2 == 0) {\n            System.out.println("even");\n        } else {\n            System.out.println("odd");\n        }\n    }\n}', hint: '8 divides evenly by 2.', explanation: '8 % 2 is 0, so even is printed.' }, 'logical', 'java.placement.p4'),
    placementOf({ format: 'predict', answer: '10', level: 3, prompt: 'What does this program print?', code: 'public class Main {\n    public static void main(String[] args) {\n        int s = 0;\n        for (int i = 1; i <= 4; i++)\n            s += i;\n        System.out.println(s);\n    }\n}', hint: 'The loop includes 4.', explanation: '1 + 2 + 3 + 4 = 10.' }, 'solving', 'java.placement.p5'),
    placementOf({ format: 'quiz', level: 2, prompt: 'For int[] a of length 3, which index is out of bounds?', options: ['3', '0', '1', '2'], answer: 0, hint: 'Indices run 0 … length-1.', explanation: 'Indices 0–2 are valid; a[3] throws.' }, 'solving', 'java.placement.p6'),
    placementOf({ format: 'quiz', level: 2, prompt: 'What does an interface provide?', options: ['A contract of methods a type must implement', 'A loop', 'A variable', 'The main method'], answer: 0, hint: 'It describes ability, not behaviour.', explanation: 'Interfaces declare method signatures; classes implement them.' }, 'core', 'java.placement.p7'),
    placementOf({ format: 'predict', answer: 'a', level: 3, prompt: 'What does this program print?', code: 'public class Main {\n    public static void main(String[] args) {\n        String s = "java";\n        System.out.println(s.charAt(1));\n    }\n}', hint: 'charAt counts from zero.', explanation: 'charAt(1) is the second character: a.' }, 'core', 'java.placement.p8'),
    placementOf({ format: 'quiz', level: 3, prompt: 'Which collection answers key → value lookups?', options: ['HashMap', 'ArrayList', 'StringBuilder', 'Stack trace'], answer: 0, hint: 'The name says map.', explanation: 'HashMap stores values behind keys.' }, 'advanced', 'java.placement.p9'),
    placementOf({ format: 'predict', answer: '10', level: 3, prompt: 'What does this program print?', code: 'public class Main {\n    public static void main(String[] args) {\n        int n = 3;\n        System.out.println(n > 2 ? 10 : 20);\n    }\n}', hint: 'The ternary takes the first value when the condition is true.', explanation: '3 > 2 is true, so the result is 10.' }, 'advanced', 'java.placement.p10')
  ]


  topics[6].ex.fix({
    level: 3,
    prompt: 'This program prints "sum = 34" for 3 and 4. Repair it so the numbers are added first.',
    cases: [
      { input: '3 4', output: 'sum = 7' },
      { input: '-5 5', output: 'sum = 0' }
    ],
    stdin: true,
    solution: 'import java.util.Scanner;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int a = in.nextInt();\n        int b = in.nextInt();\n        System.out.println("sum = " + (a + b));\n    }\n}',
    broken: 'import java.util.Scanner;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int a = in.nextInt();\n        int b = in.nextInt();\n        System.out.println("sum = " + a + b);\n    }\n}',
    hint: 'Left to right: what does "sum = " + a become before b joins?',
    hint2: 'Worked example with different values: 1 and 2 must print "sum = 3", not "sum = 12".',
    explanation: '+ associates left to right, so the label joins a first and b is appended as text — parentheses force the addition first.'
  })
  topics[2].ex.arraylab({
    level: 3,
    prompt: 'Work the array: set index 1 to 5, remove index 0, then insert 9 at index 0.',
    start: ['7', '3', '1'],
    ops: [
      { op: 'update', index: 1, value: '5' },
      { op: 'remove', index: 0 },
      { op: 'insert', index: 0, value: '9' }
    ],
    hint: 'The remove shifts every later element one position left.',
    hint2: 'Worked example with different values: after the update the array is 7, 5, 1.',
    explanation: 'Update gives 7,5,1; removing index 0 leaves 5,1; inserting 9 at the front gives 9,5,1.'
  })
  topics[8].ex.complexity({
    level: 4,
    prompt: 'What is the worst-case time cost of this linear search?',
    code: 'for (int i = 0; i < a.length; i++) {\n    if (a[i] == target) return i;\n}\nreturn -1;',
    options: ['O(1)', 'O(n)', 'O(log n)', 'O(n²)'],
    answer: 1,
    hint: 'The loop may visit every element when the target sits at the end or is absent.',
    explanation: 'Each element is checked once — up to n checks, so the worst case is O(n).'
  })
  topics[9].ex.memlab({
    level: 3,
    prompt: 'Step through the allocations and the shared reference — then answer.',
    ops: [
      { op: 'alloc', ptr: 'a', bytes: 8 },
      { op: 'store', ptr: 'a', value: 'woof' },
      { op: 'copy', from: 'a', to: 'b' }
    ],
    asks: [
      {
        question: 'What address do a and b share after b = a?',
        answer: '0x1000',
        choices: ['0x1000', '0x1010', 'NULL']
      },
      {
        question: 'How many objects exist after the copy?',
        answer: '1',
        choices: ['1', '2', '0']
      }
    ],
    hint: 'In Java a variable holds a reference — copying it copies the address.',
    hint2: 'Worked example: a second new would get the next address, 0x1010.',
    explanation: 'Both names hold 0x1000: one object, two references — exactly the aliasing behaviour of Dog d2 = d1.'
  })

  placement.push(
    placementOf({
      format: 'truefalse',
      level: 1,
      prompt: 'Judge the claim: "nextLine() reads the whole line, including spaces between words."',
      answer: true,
      hint: 'Compare it with next(), which stops at the first space.',
      explanation: 'nextLine consumes up to the newline — spaces and all; next and nextInt stop earlier.'
    }, 'foundation', 'java.placement.p11'),
    placementOf({
      format: 'multiselect',
      level: 3,
      prompt: 'Which statements about Java methods are true?',
      options: [
        'Parameters are local to the method',
        'A method must be declared with a return type',
        'Methods may be called before they appear in the file',
        'Methods can only ever return int'
      ],
      answers: [0, 1, 2],
      hint: 'One of the four contradicts everything you have seen.',
      hint3: 'Think about scope, the header syntax, and where Java looks up methods.',
      explanation: 'Parameters are locals, every header names a return type (void included), and class members may be used in any order — but returning values is not limited to int.'
    }, 'solving', 'java.placement.p12')
  )


  return { lang: 'java', title: 'Java', tagline: 'Application development', topics, placement }
}
