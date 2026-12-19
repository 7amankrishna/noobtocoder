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

  return { lang: 'java', title: 'Java', tagline: 'Application development', topics, placement }
}
