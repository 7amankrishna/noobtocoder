/**
 * CodeLook curriculum — Python track (flagship content).
 * Authored exercises are validated by tests/codelook.cjs against the
 * teaching engine (public/engine.js), so every expected answer here is real.
 */
import { topic, placementOf } from '../build-codelook-curriculum.mjs'

export function python() {
  const topics = [
    topic('python', 'foundation', 'variables-and-output', 'Values, variables and output', 12, {
      title: 'Values live behind names',
      summary: 'A variable gives a name to a value so the program can use it later.',
      paragraphs: [
        'Programs work with values: numbers like 1843, text like "Ada", and true/false answers. A variable gives one of these values a name so we can refer to it again — and change it — without repeating the value everywhere.',
        'print sends a value to the output. What you print matters: text in quotes appears exactly as written, while an expression like year + 7 is calculated first and its result is printed.',
        'Reading input works the other way round: input() returns what the learner types, always as text. Wrap it in int(...) or float(...) when you need a number to do arithmetic.'
      ],
      narration:
        'A variable is a name attached to a value. In this example we attach the text Ada to the name name, and the number 1843 to the name year. When we print name, the output shows Ada. When we print year plus seven, Python calculates first, so the output shows 1850. The name stays the same; the value behind it can change.',
      example: {
        code: 'name = "Ada"\nyear = 1843\nprint(name)\nprint(year + 7)',
        output: 'Ada\n1850',
        narration:
          'We create a variable called name and give it the text Ada. Then we create year and give it the number 1843. Printing name shows the text. Adding seven to year gives 1850, which is what the second print shows.'
      },
      takeaways: [
        'A variable is a name attached to a value.',
        'print evaluates expressions before printing them.',
        'input() returns text; int(...) converts it to a number.'
      ]
    }),

    topic('python', 'logical', 'conditions-and-operators', 'Conditions and operators', 14, {
      title: 'Programs that decide',
      summary: 'Comparisons and Boolean logic turn a straight-line program into one that makes decisions.',
      paragraphs: [
        'A condition is a question whose answer is True or False: x > 5, name == "Ada", score != 0. The if statement runs its body only when the condition is True, and the optional else body runs otherwise.',
        'Operators combine conditions. and requires both sides to be True; or requires at least one; not flips the answer. Most real decisions are combinations: an adult is someone whose age is 18 or more.',
        'Conditions are the heart of logical thinking: before writing code, say the rule out loud — "if the number is greater than zero, it is positive" — and the code almost writes itself.'
      ],
      narration:
        'A condition compares values and answers only true or false. The if statement asks the condition before running its body. In this example we compare temperature with thirty. It is greater, so the status becomes hot and that is what gets printed. When two conditions are joined with and, both must be true for the body to run.',
      example: {
        code: 'temp = 35\nif temp > 30:\n    status = "hot"\nelse:\n    status = "mild"\nprint(status)',
        output: 'hot',
        narration:
          'We store 35 in temp. The if checks whether temp is greater than 30. It is, so status becomes hot. The else body is skipped, and the program prints hot.'
      },
      takeaways: [
        'A condition is a True/False question about values.',
        'and needs both sides true; or needs at least one.',
        'Say the rule in words before writing the if.'
      ]
    }),

    topic('python', 'solving', 'loops-and-functions', 'Loops, functions and recursion', 16, {
      title: 'Repeat with purpose',
      summary: 'Loops repeat work; functions package work; recursion lets a function solve a problem by solving a smaller copy of itself.',
      paragraphs: [
        'A for loop visits each value in a sequence. range(1, 5) produces 1, 2, 3, 4 — it stops before its end. The loop variable changes on every pass, and anything you accumulate inside keeps growing until the loop finishes.',
        'A while loop repeats as long as its condition stays True. Something inside the body must move the condition toward False, or the loop runs forever.',
        'A function captures a small piece of work behind a name. It receives arguments, does its job, and returns a result. Recursion is the trick of a function calling itself on a smaller input until it reaches a case it can answer directly.'
      ],
      narration:
        'This loop adds up the numbers from one to four. Total starts at zero. On the first pass i is one and total becomes one. Then two is added, then three, then four. The loop stops before five because range stops at its boundary. The final total is ten, and that is what prints.',
      example: {
        code: 'total = 0\nfor i in range(1, 5):\n    total += i\nprint(total)',
        output: '10',
        narration:
          'We start total at zero. The loop visits one, two, three and four, adding each to total. After the loop finishes, total holds ten, and the program prints it.'
      },
      takeaways: [
        'range(a, b) stops before b.',
        'Accumulators keep a running result across loop passes.',
        'Every recursion needs a base case that stops the descent.'
      ]
    }),

    topic('python', 'core', 'lists-and-dicts', 'Lists, dictionaries and data structures', 16, {
      title: 'Choosing how to store data',
      summary: 'Lists keep order, dictionaries map keys to values, sets keep uniqueness — choosing the right shape is half the solution.',
      paragraphs: [
        'A list stores values in order, addressed by position: nums[0] is the first, nums[-1] the last. Lists grow and shrink with append and pop, and len tells you how many values are inside.',
        'A dictionary maps keys to values, like a phone book maps names to numbers. Lookup by key is direct: ages["Ada"] returns the value stored behind that key.',
        'Think before you store. Ordered scores want a list. Fast lookups want a dictionary. Unique tags want a set. The right structure makes the code shorter and the program faster.'
      ],
      narration:
        'A list keeps values in order. Here we store three scores and add a fourth with append. The length becomes four. The largest score is ninety. A dictionary works differently: it keeps values behind keys, so you ask for a key and get its value directly.',
      example: {
        code: 'scores = [70, 85, 90]\nscores.append(75)\nbest = max(scores)\nprint(len(scores), best)',
        output: '4 90',
        narration:
          'Scores holds three numbers. Append adds a fourth. Length now reports four, and the largest value is ninety. The program prints both facts on one line.'
      },
      takeaways: [
        'Lists store order; dictionaries store lookups.',
        'Indexing counts from zero; -1 reads from the end.',
        'Pick the structure that matches the question you keep asking.'
      ]
    }),

    topic('python', 'advanced', 'efficiency-and-automation', 'Efficiency and real-world problems', 15, {
      title: 'Work smart, not just correct',
      summary: 'Counting steps, avoiding repeated work and breaking big problems into small ones separates a program that works from one that scales.',
      paragraphs: [
        'A correct program can still be too slow. Nested loops over the same data multiply: n outer passes with n inner passes is roughly n × n steps. Before optimizing anything, count how many times the expensive lines run.',
        'Repeated searching is the most common hidden cost. Asking "is this value in the list?" inside a loop scans the list every time; keeping a set or dictionary of seen values answers the same question in one step.',
        'Real-world problems also need decomposition: split the task into read the data, transform it, and report results. Each piece can be tested alone before they are joined.'
      ],
      narration:
        'Counting how often each word appears is a classic problem. The dictionary counts holds each word behind its key. Every time we see a word we add one to its count. At the end we know red appeared twice and blue appeared once. This takes one pass through the data.',
      example: {
        code: 'words = ["red", "blue", "red", "green"]\ncounts = {}\nfor w in words:\n    counts[w] = counts.get(w, 0) + 1\nprint(counts["red"], counts["blue"])',
        output: '2 1',
        narration:
          'We keep a dictionary of counts. Each pass updates one word. Looking up red at the end gives two, and blue gives one. One pass through the data answers every count at once.'
      },
      takeaways: [
        'Count the work: nested loops multiply.',
        'Sets and dictionaries replace repeated searches.',
        'Split big problems into read, transform, report.'
      ]
    }),

    topic('python', 'independent', 'build-and-debug', 'Build and debug like a developer', 18, {
      title: 'Projects, edge cases and clear thinking',
      summary: 'Independent developers plan, test edge cases, and debug by tracing — not by guessing.',
      paragraphs: [
        'A project is just a problem big enough to need a plan. Write down the inputs, the outputs and the steps between them before touching the keyboard. Small functions with clear names keep the plan visible in the code.',
        'Edge cases are the inputs that break careless programs: empty lists, one element, zeros, negatives, and the largest allowed values. Test them on purpose, early.',
        'When something is wrong, do not rewrite at random. Trace the program line by line, watch the variables, and compare what actually happens with what you assumed. The first divergence is the bug.'
      ],
      narration:
        'Functions let us package a piece of work and reuse it. The function total of adds every value in a list and returns the sum. We call it once with three values and once with one value. Both calls work because the function does not care how long the list is. This is how small tested pieces become a project.',
      example: {
        code: 'def total_of(nums):\n    s = 0\n    for v in nums:\n        s += v\n    return s\n\nvalues = [2, 3, 5]\nprint(total_of(values), total_of([10]))',
        output: '10 10',
        narration:
          'The function total of takes a list, adds its values and returns the sum. The first call passes two, three and five, so it returns ten. The second call passes only ten, and also returns ten. Reusing the function keeps the program small.'
      },
      takeaways: [
        'Plan inputs, outputs and steps before coding.',
        'Test edge cases on purpose: empty, one, zero, negative, huge.',
        'Debug by finding the first place reality diverges from your assumption.'
      ]
    })
  ]

  /* ---------- Topic 1: values, variables and output ---------- */
  topics[0].ex.quiz({
    level: 1,
    prompt: 'What does a variable do in a program?',
    options: [
      'It gives a name to a value so the program can use it later',
      'It repeats a block of code',
      'It can only store text',
      'It slows the program down'
    ],
    answer: 0,
    hint: 'Think about why we write price = 10 instead of writing 10 everywhere.',
    explanation: 'A variable attaches a name to a value. The name stays stable while the value behind it can change.'
  })
  topics[0].ex.predict({
    level: 1,
    prompt: 'What does this program print?',
    answer: '7',
    code: 'x = 4\ny = x + 3\nprint(y)',
    hint: 'Replace x with its value before adding.',
    explanation: 'x holds 4, so y becomes 4 + 3 = 7.'
  })
  topics[0].ex.fill({
    level: 2,
    prompt: 'Complete the program so it prints the total price of 3 items at 12 each.',
    code: 'count = 3\nprice = 12\ntotal = count {{0}} price\nprint({{1}})',
    blanks: [
      { choices: ['*', '+', '/', '-'], answer: '*' },
      { choices: ['total', 'count', 'price'], answer: 'total' }
    ],
    hint: 'The total price is the count times the price of one item.',
    explanation: 'Multiplication combines count and price into total, and print shows the variable that holds the result.'
  })
  topics[0].ex.arrange({
    level: 2,
    prompt: 'Arrange these lines into a working program that prints the total cost.',
    lines: ['price = 12', 'count = 3', 'total = price * count', 'print(total)'],
    hint: 'Follow the data: create the values first, then calculate, then print.',
    explanation: 'Values must exist before they are used, and total must be calculated before it is printed.'
  })
  topics[0].ex.code({
    level: 2,
    prompt: 'Read the number of notebooks and print the cost at 40 each.',
    starter: 'n = int(input())\n',
    cases: [
      { input: '2', output: '80' },
      { input: '10', output: '400' }
    ],
    stdin: true,
    solution: 'n = int(input())\nprint(n * 40)',
    hint: 'Read the number first, then multiply by 40 and print.',
    hint2: 'Worked example with different values: if the input were 5, the output should be 200.',
    explanation: 'The program converts the typed text into a number, multiplies by the price of one notebook, and prints the result.'
  })
  topics[0].ex.quiz({
    level: 2,
    prompt: 'What does print("2 + 2", 2 + 2) show?',
    options: ['2 + 2 4', '4 4', '2 + 2', '2 + 2 2 + 2'],
    answer: 0,
    hint: 'Text in quotes is printed as written. Expressions are calculated first.',
    explanation: 'The quoted text stays literal, while the second argument is evaluated to 4.'
  })

  /* ---------- Topic 2: conditions and operators ---------- */
  topics[1].ex.quiz({
    level: 2,
    prompt: 'When does the body of `if a and b:` run?',
    options: [
      'When both a and b are true',
      'When either a or b is true',
      'When exactly one is true',
      'When neither is true'
    ],
    answer: 0,
    hint: 'and demands both sides.',
    explanation: 'and is true only when both of its sides are true; or would accept either.'
  })
  topics[1].ex.predict({
    level: 2,
    prompt: 'What does this program print?',
    answer: 'yes',
    code: 'x = 7\nif x > 5 and x < 10:\n    print("yes")\nelse:\n    print("no")',
    hint: 'Check each comparison separately, then combine them with and.',
    explanation: '7 is greater than 5 and also less than 10, so both comparisons are true and yes is printed.'
  })
  topics[1].ex.trace({
    level: 2,
    prompt: 'Follow the variables through the program and answer the questions.',
    code: 'n = 5\nr = n % 2\nif r == 0:\n    kind = "even"\nelse:\n    kind = "odd"\nprint(kind)',
    table: [
      { line: 2, vars: { n: '5' }, note: 'n is created' },
      { line: 3, vars: { n: '5', r: '1' }, note: '5 % 2 leaves remainder 1' },
      { line: 8, vars: { n: '5', r: '1', kind: '"odd"' }, note: 'the else body ran' }
    ],
    asks: [
      { question: 'What value does r hold after line 2?', answer: '1' },
      { question: 'Which word is printed?', answer: 'odd' }
    ],
    hint: 'The % operator asks what remains after dividing.',
    explanation: '5 divided by 2 leaves remainder 1, so the condition r == 0 is false and kind becomes odd.'
  })
  topics[1].ex.fill({
    level: 3,
    prompt: 'Complete the condition so the program prints "adult" for anyone aged 18 or more.',
    code: 'age = 20\nif age {{0}} 18:\n    print("adult")',
    blanks: [{ choices: ['>=', '<=', '==', '!='], answer: '>=' }],
    hint: 'The rule includes people who are exactly 18.',
    explanation: '>= reads "greater than or equal to", which includes 18 itself.'
  })
  topics[1].ex.compare({
    level: 3,
    prompt: 'Which check is better for testing whether n is even, and why?',
    a: {
      label: 'Solution A',
      code: 'if n % 2 == 0:\n    print("even")'
    },
    b: {
      label: 'Solution B',
      code: 'k = n\nwhile k >= 2:\n    k = k - 2\nif k == 0:\n    print("even")'
    },
    options: [
      'A — it decides in one step, while B repeats subtraction up to n ÷ 2 times',
      'B — loops are always faster than operators',
      'They always do the same amount of work',
      'B — it works for negative numbers while A does not'
    ],
    answer: 0,
    hint: 'Count how many steps each solution needs as n grows.',
    explanation: 'The remainder operator answers immediately. The loop repeats many times for large n, doing the same job more slowly.'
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
    solution: 'n = int(input())\nif n > 0:\n    print("POSITIVE")\nelif n < 0:\n    print("NEGATIVE")\nelse:\n    print("ZERO")',
    hint: 'Three outcomes need two conditions plus a final else.',
    hint2: 'Worked example with different values: input 0 must print ZERO exactly.',
    explanation: 'The first condition handles positives, elif handles negatives, and the else catches exactly zero.'
  })

  /* ---------- Topic 3: loops, functions and recursion ---------- */
  topics[2].ex.predict({
    level: 2,
    prompt: 'What value will be printed after the loop finishes?',
    code: 'total = 0\n\nfor i in range(1, 5):\n    total += i\n\nprint(total)',
    answer: '10',
    choices: ['6', '10', '15', '20'],
    hint: 'range(1, 5) stops before 5.',
    hint2: 'Worked example with different values: range(1, 3) would add 1 and 2, giving 3.',
    explanation: 'The loop adds 1 + 2 + 3 + 4. The last value, 5, is not included, so total is 10.'
  })
  topics[2].ex.pseudocode({
    level: 3,
    prompt: 'Convert this pseudocode into Python.',
    pseudo: ['SET total TO 0', 'FOR i FROM 1 TO n INCLUSIVE', '    ADD i TO total', 'PRINT total'],
    lines: ['total = 0', 'for i in range(1, n + 1):', '    total += i', 'print(total)'],
    hint: 'range stops before its end, so to include n we stop before n + 1.',
    explanation: 'The pseudocode says 1 to n inclusive; range(1, n + 1) produces exactly that.'
  })
  topics[2].ex.recursion({
    level: 3,
    prompt: 'Follow the calls and predict what this program prints.',
    code: 'def f(n):\n    if n == 0:\n        return 1\n    return n * f(n - 1)\n\nprint(f(4))',
    answer: '24',
    choices: ['4', '12', '24', '120'],
    hint: 'Draw the call tree from f(4) down to f(0), then unwind.',
    explanation: 'f(4) = 4 × f(3) = 4 × 3 × f(2) = … = 4 × 3 × 2 × 1 × 1 = 24. The base case f(0) returns 1.'
  })
  topics[2].ex.arrange({
    level: 2,
    prompt: 'Arrange these lines into a countdown loop that prints 3, 2, 1.',
    lines: ['i = 3', 'while i > 0:', '    print(i)', '    i -= 1'],
    hint: 'Something inside the loop must move i toward the stopping condition.',
    explanation: 'i starts at 3 and drops by one each pass; when it reaches 0 the condition i > 0 becomes false.'
  })
  topics[2].ex.trace({
    level: 3,
    prompt: 'Watch the accumulator across the passes.',
    code: 'total = 0\nfor i in range(1, 4):\n    total += i * 2\nprint(total)',
    table: [
      { line: 3, vars: { i: '1', total: '2' }, note: 'first pass: 0 + 2' },
      { line: 3, vars: { i: '2', total: '6' }, note: 'second pass: 2 + 4' },
      { line: 3, vars: { i: '3', total: '12' }, note: 'third pass: 6 + 6' }
    ],
    asks: [
      { question: 'What is total after the second pass?', answer: '6' },
      { question: 'How many times does the loop body run?', answer: '3' }
    ],
    hint: 'Each pass adds i × 2 to the running total.',
    explanation: 'range(1, 4) visits 1, 2, 3 — three passes adding 2, 4 and 6, ending at 12.'
  })
  topics[2].ex.code({
    level: 3,
    prompt: 'Read N and print the sum 1 + 2 + … + N.',
    cases: [
      { input: '5', output: '15' },
      { input: '1', output: '1' },
      { input: '10', output: '55' }
    ],
    stdin: true,
    solution: 'n = int(input())\ntotal = 0\nfor i in range(1, n + 1):\n    total += i\nprint(total)',
    hint: 'Accumulate with a running total starting at 0.',
    hint2: 'Worked example with different values: N = 3 gives 1 + 2 + 3 = 6.',
    explanation: 'A for loop visits every value from 1 to N and adds each to total before printing it.'
  })

  /* ---------- Topic 4: lists, dictionaries and data structures ---------- */
  topics[3].ex.quiz({
    level: 2,
    prompt: 'Which structure maps unique keys to values?',
    options: ['Dictionary', 'List', 'String', 'Loop'],
    answer: 0,
    hint: 'Think of a phone book that maps names to numbers.',
    explanation: 'A dictionary stores each value behind a key and looks it up directly.'
  })
  topics[3].ex.predict({
    level: 2,
    prompt: 'What does this program print?',
    answer: '4 3',
    code: 'nums = [3, 1, 2]\nnums.append(4)\nprint(len(nums), nums[0])',
    hint: 'append adds to the end; indexing counts from zero.',
    explanation: 'The list grows to 4 values, and nums[0] is still the first value, 3.'
  })
  topics[3].ex.debug({
    level: 2,
    prompt: 'This program should print the largest value, but it gives the wrong answer when every value is negative. Find the bug.',
    code: 'nums = [-4, -9, -2]\nbest = 0\nfor n in nums:\n    if n > best:\n        best = n\nprint(best)',
    bugLine: 2,
    lineChoices: [1, 2, 3, 4, 5, 6],
    reasons: [
      'Line 2 starts best at 0, which is larger than every negative value, so best never updates',
      'Line 3 visits the values in the wrong order',
      'Line 4 should use >= instead of >',
      'Line 6 prints the wrong variable'
    ],
    reasonAnswer: 0,
    fix: 'best = nums[0]',
    hint: 'Track what best holds at the start — and whether any list value can beat it.',
    hint2: 'Worked example with different values: with [5, 2] the program looks right, because 0 is smaller than 5.',
    explanation: 'Starting the running best at 0 silently assumes values are positive. Start from the first real value instead: best = nums[0].'
  })
  topics[3].ex.match({
    level: 3,
    prompt: 'Match each structure to the job it does best.',
    pairs: [
      { left: 'Dictionary', right: 'A phone book: name → number' },
      { left: 'List', right: 'Scores in the order they were recorded' },
      { left: 'Set', right: 'Unique tags with fast membership checks' }
    ],
    hint: 'Ask what question the structure answers fastest.',
    explanation: 'Dictionaries answer "what is behind this key?", lists answer "what is at this position?", sets answer "have we seen this before?".'
  })
  topics[3].ex.code({
    level: 3,
    prompt: 'Read n, then n numbers on one line, and print the largest.',
    cases: [
      { input: '4\n3 9 2 7', output: '9' },
      { input: '1\n-5', output: '-5' }
    ],
    stdin: true,
    solution: 'n = int(input())\nnums = list(map(int, input().split()))\nbest = nums[0]\nfor v in nums:\n    if v > best:\n        best = v\nprint(best)',
    hint: 'Keep a running best, starting from the first real value — not from 0.',
    hint2: 'Worked example with different values: for "2 8" the passes leave best at 8.',
    explanation: 'input().split() breaks the line into pieces, map(int, …) converts them, and one loop keeps the largest.'
  })
  topics[3].ex.fill({
    level: 3,
    prompt: 'Complete the lookup that prints Grace\'s age.',
    code: 'ages = {"Ada": 36, "Grace": 42}\nprint(ages{{0}})',
    blanks: [
      {
        choices: ['["Grace"]', '["Ada"]', '.keys()', '[0]'],
        answer: '["Grace"]'
      }
    ],
    hint: 'Dictionary lookup puts the key inside square brackets.',
    explanation: 'ages["Grace"] reads the value stored behind the key "Grace": 42.'
  })

  /* ---------- Topic 5: efficiency and real-world problems ---------- */
  topics[4].ex.compare({
    level: 4,
    prompt: 'Inside a loop that scans n items, you must answer "have we seen this value before?". Which approach scales better?',
    a: {
      label: 'Solution A',
      code: 'seen = set()\nfor x in data:\n    if x in seen:\n        print("again")\n    seen.add(x)'
    },
    b: {
      label: 'Solution B',
      code: 'history = []\nfor x in data:\n    found = False\n    for y in history:\n        if y == x:\n            found = True\n    if found:\n        print("again")\n    history.append(x)'
    },
    options: [
      'A — membership in a set takes about one step, while B re-scans the whole history every pass',
      'B — nested loops are more thorough',
      'They always do the same amount of work',
      'B — lists are faster than sets'
    ],
    answer: 0,
    hint: 'Count the inner work: how many comparisons happen over n passes?',
    explanation: 'B performs about n × n comparisons overall. A answers each membership question in about one step, so total work stays near n.'
  })
  topics[4].ex.predict({
    level: 4,
    prompt: 'What does this program print?',
    answer: '*\n**\n***',
    code: 'for i in range(1, 4):\n    print("*" * i)',
    hint: 'Each pass prints a string built from i stars.',
    explanation: 'Passes print 1, 2 and 3 stars, each on its own line.'
  })
  topics[4].ex.debug({
    level: 4,
    prompt: 'This countdown never stops. Find the bug.',
    code: 'i = 5\nwhile i > 0:\n    print(i)',
    bugLine: 3,
    lineChoices: [1, 2, 3],
    reasons: [
      'Line 3 prints i but never changes it, so the condition stays true forever',
      'Line 1 starts i too high',
      'Line 2 should test i >= 0'
    ],
    reasonAnswer: 0,
    fix: 'Add i -= 1 inside the loop body.',
    hint: 'Ask what each pass changes.',
    hint2: 'Worked example with different values: if the body also ran i -= 1, the prints would stop after 1.',
    explanation: 'A while loop repeats only while its condition holds; something in the body must move the state toward the stop.'
  })
  topics[4].ex.explain({
    level: 4,
    prompt: 'A teammate says: "My program gives the right answer but takes forever on big inputs." Describe two things you would look for first.',
    modelAnswer:
      '1) Count how many times the expensive lines run — nested loops over the same data multiply (n outer passes × n inner passes). 2) Look for repeated work inside loops, like scanning a list linearly for membership when a set or dictionary would answer in one step. Reducing repeated work or passes helps far more than polishing syntax.',
    hint: 'Think about counting steps and repeated searches.',
    explanation: 'Slow-but-correct programs usually waste work in the same two ways: too many passes, or re-answering questions a smarter structure could answer once.'
  })
  topics[4].ex.code({
    level: 4,
    prompt: 'Read n, then n numbers on one line, and print how many of them are even.',
    cases: [
      { input: '5\n1 2 3 4 5', output: '2' },
      { input: '3\n2 4 6', output: '3' }
    ],
    stdin: true,
    solution: 'n = int(input())\nnums = list(map(int, input().split()))\ncount = 0\nfor v in nums:\n    if v % 2 == 0:\n        count += 1\nprint(count)',
    hint: 'A counter behaves like a total, but adds 1 for each match.',
    hint2: 'Worked example with different values: "1 1 1" should print 0.',
    explanation: 'One pass checks each value with % 2 and counts the matches — no nested loops needed.'
  })
  topics[4].ex.quiz({
    level: 3,
    prompt: 'Roughly how many steps does a loop nested inside a loop over n items take?',
    options: ['About n × n', 'About n', 'About 2 × n', 'About log n'],
    answer: 0,
    hint: 'Each of the n outer passes runs n inner passes.',
    explanation: 'n passes of n steps multiply: about n × n total steps.'
  })

  /* ---------- Topic 6: build and debug like a developer ---------- */
  topics[5].ex.debug({
    level: 5,
    prompt: 'The average of [2, 3, 5] should be about 3.33, but this program prints 3. Find the bug.',
    code: 'nums = [2, 3, 5]\ntotal = 0\nfor n in nums:\n    total += n\navg = total // len(nums)\nprint(avg)',
    bugLine: 5,
    lineChoices: [1, 2, 3, 4, 5, 6],
    reasons: [
      'Line 5 uses //, which throws away the fractional part of the average',
      'Line 2 should start total at 1',
      'Line 4 adds one value too many',
      'Line 6 prints the sum instead of the average'
    ],
    reasonAnswer: 0,
    fix: 'avg = total / len(nums)',
    hint: 'Which division operator keeps the fraction?',
    explanation: '// is floor division: 10 // 3 is 3. Plain / keeps the fraction: 10 / 3 is about 3.33.'
  })
  topics[5].ex.code({
    level: 5,
    prompt: 'Read n and n scores (one per line), then print the total and the best score on one line.',
    cases: [
      { input: '3\n7\n9\n8', output: '24 9' },
      { input: '1\n5', output: '5 5' }
    ],
    stdin: true,
    solution: 'n = int(input())\ntotal = 0\nbest = 0\nfor i in range(n):\n    score = int(input())\n    total += score\n    if score > best:\n        best = score\nprint(total, best)',
    hint: 'Accumulate the total and track the best in the same pass.',
    hint2: 'Worked example with different values: scores 4 and 6 print "10 6".',
    explanation: 'One loop reads each score, adds it to total and keeps the largest in best. Two accumulators, one pass.'
  })
  topics[5].ex.arrange({
    level: 5,
    prompt: 'Arrange these lines into a program that defines a function and calls it twice.',
    lines: ['def double(n):', '    return n * 2', 'print(double(4))', 'print(double(10))'],
    hint: 'A function must be defined before it is called.',
    explanation: 'The def block creates the function; the calls below use it with different arguments, printing 8 and 20.'
  })
  topics[5].ex.explain({
    level: 5,
    prompt: 'Your program works for the sample input but fails the hidden tests. Lay out your debugging plan.',
    modelAnswer:
      'Reproduce the failure with my own edge cases: empty input, one element, zeros, negatives, and the largest allowed size. Trace or print values step by step and find the first place where what actually happens diverges from what I assumed. Fix that first divergence — not the symptom — then re-run every case plus earlier inputs as a regression check.',
    hint: 'Edge cases first, then find the first divergence.',
    explanation: 'Methodical debugging beats guessing: reproduce, locate the first wrong assumption, fix, then regression-test.'
  })
  topics[5].ex.quiz({
    level: 4,
    prompt: 'A program prints an unexpected value. What should you do first?',
    options: [
      'Trace the variables line by line and compare them with what you expected',
      'Rewrite the whole program from scratch',
      'Add random print statements and hope',
      'Assume the compiler is broken'
    ],
    answer: 0,
    hint: 'Find where reality first differs from your expectation.',
    explanation: 'Tracing reveals the first divergence between assumption and reality — that divergence is the bug.'
  })

  const placement = [
    placementOf({ format: 'predict', answer: '4', level: 2, prompt: 'What does this program print?', code: 'x = 2\nprint(x * x)', hint: 'Replace x with its value.', explanation: 'x is 2, and 2 × 2 is 4.' }, 'foundation', 'python.placement.p1'),
    placementOf({ format: 'quiz', level: 2, prompt: 'Which line stores the number 5 in a variable named count?', options: ['count = 5', '5 = count', 'print(5)', 'count == 5'], answer: 0, hint: 'Assignment puts the value on the right behind the name on the left.', explanation: 'Assignment uses a single =, name on the left and value on the right.' }, 'foundation', 'python.placement.p2'),
    placementOf({ format: 'predict', answer: 'small', level: 2, prompt: 'What does this program print?', code: 'x = 8\nif x > 10:\n    print("big")\nelse:\n    print("small")', hint: 'Is 8 greater than 10?', explanation: 'The condition is False, so the else body runs and prints small.' }, 'logical', 'python.placement.p3'),
    placementOf({ format: 'quiz', level: 2, prompt: 'What is the difference between = and ==?', options: ['= assigns a value; == compares two values', '= compares; == assigns', 'They do the same thing', '= is only for numbers'], answer: 0, hint: 'One is an action, the other is a question.', explanation: '= stores a value behind a name. == asks whether two values are equal.' }, 'logical', 'python.placement.p4'),
    placementOf({ format: 'predict', answer: '6', level: 3, prompt: 'What does this program print?', code: 'total = 0\nfor i in range(1, 4):\n    total += i\nprint(total)', hint: 'range(1, 4) visits 1, 2, 3.', explanation: '1 + 2 + 3 = 6.' }, 'solving', 'python.placement.p5'),
    placementOf({ format: 'quiz', level: 2, prompt: 'How many times does `for i in range(4):` run its body?', options: ['4 times', '3 times', '5 times', 'Forever'], answer: 0, hint: 'range(4) starts at 0 and stops before 4.', explanation: 'range(4) produces 0, 1, 2, 3 — four values.' }, 'solving', 'python.placement.p6'),
    placementOf({ format: 'quiz', level: 2, prompt: 'Which structure maps unique keys to values?', options: ['Dictionary', 'List', 'String', 'Loop'], answer: 0, hint: 'Think of a phone book.', explanation: 'A dictionary stores each value behind a key.' }, 'core', 'python.placement.p7'),
    placementOf({ format: 'predict', answer: '8', level: 3, prompt: 'What does this program print?', code: 'nums = [4, 8, 15]\nprint(nums[1])', hint: 'Indexing counts from zero.', explanation: 'nums[1] is the second value: 8.' }, 'core', 'python.placement.p8'),
    placementOf({ format: 'quiz', level: 3, prompt: 'A loop inside a loop runs about n × n times. What do we call this when estimating speed?', options: ['The growth rate of the work', 'A syntax error', 'A variable scope', 'A Boolean condition'], answer: 0, hint: 'We describe how work grows as the input grows.', explanation: 'Growth rate (complexity) describes how the number of steps grows with input size.' }, 'advanced', 'python.placement.p9'),
    placementOf({ format: 'predict', answer: 'True', level: 3, prompt: 'What does this program print?', code: 'seen = set()\nseen.add(3)\nprint(3 in seen)', hint: 'A set remembers what was added.', explanation: '3 was added to the set, so the membership test prints True.' }, 'advanced', 'python.placement.p10')
  ]

  return {
    lang: 'python',
    title: 'Python',
    tagline: 'Automation & data processing',
    topics,
    placement
  }
}
