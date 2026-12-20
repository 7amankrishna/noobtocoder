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


  /* ================================================================ */
  /* Phase 2 expansion — four new topics across the learning path     */
  /* ================================================================ */

  topics.push(
    topic('python', 'foundation', 'strings-and-text', 'Strings and text', 14, {
      title: 'Text is data too',
      summary: 'Strings are sequences of characters — index them, transform them and build new ones without changing the originals.',
      paragraphs: [
        'A string is an ordered sequence of characters: "CodeLook" has eight of them, numbered 0 through 7. Indexing reads one character (word[0]), negative indexing counts from the end (word[-1]), and slicing (word[1:4]) takes a piece. len asks how many characters are inside.',
        'String methods never change the original string — they return a new one. upper() returns an uppercase copy, split() breaks text into a list of pieces, strip() removes spaces at both ends. This is because strings are immutable: once created, their characters cannot be rewritten.',
        'Building text is therefore a matter of combining: + joins two strings, f-strings embed values ("total: {n}"), and join glues a list into one string. Choose the method that matches the question you are asking about the text.'
      ],
      narration:
        'Strings behave like read-only lists of characters. We can ask for the first character, the last character and the length. Methods such as upper and strip produce new strings instead of modifying the old one, because strings in Python are immutable. When you need different text, you build a new string from the pieces you already have.',
      example: {
        code: 'word = "CodeLook"\nprint(len(word), word[0], word[-1])\nprint(word.upper())',
        output: '8 C k\nCODELOOK',
        narration:
          'The word CodeLook holds eight characters. Index zero gives the first character C, and minus one gives the last character k. The upper method returns a brand-new string in uppercase, while the original word stays exactly as it was.'
      },
      takeaways: [
        'Indexing starts at 0; -1 reads the last character.',
        'String methods return new strings — originals stay unchanged.',
        'f-strings embed values: f"total: {n}".'
      ]
    }),

    topic('python', 'solving', 'functions-and-comprehensions', 'Functions and comprehensions', 15, {
      title: 'Small pieces, clearly named',
      summary: 'Functions package work behind a name; comprehensions build lists from a single expressive pass.',
      paragraphs: [
        'A function receives arguments, works in its own local scope and returns a result. Locals live only inside the call — outside they do not exist. Default arguments (def greet(name="you")) let one function serve two call styles, and returning early keeps edge cases near the top.',
        'A list comprehension is a loop compressed into one line: [n * n for n in nums] builds a new list by visiting every value. It always produces a new list, never edits the original — exactly the same rule as string methods.',
        'Use functions to name the steps of a problem and comprehensions to express simple transformations. When a comprehension needs three lines of explanation, it has stopped being a comprehension and should become a loop.'
      ],
      narration:
        'This function takes a list and returns a new list where every value has been doubled. The comprehension on the second line does the same job in one expression: visit each value, transform it, collect the results. Both approaches create a new list and leave the original untouched.',
      example: {
        code: 'def double_all(nums):\n    return [n * 2 for n in nums]\n\nvalues = [1, 2, 3]\nprint(double_all(values), values)',
        output: '[2, 4, 6] [1, 2, 3]',
        narration:
          'The function double of all takes a list and returns a doubled copy built with a comprehension. The original list stays one, two, three — the function never modified it, it only read from it.'
      },
      takeaways: [
        'Locals exist only while their function runs.',
        'Comprehensions build new lists; they never mutate the source.',
        'Return early for edge cases, then handle the normal path.'
      ]
    }),

    topic('python', 'core', 'files-and-exceptions', 'Files and exceptions', 15, {
      title: 'When things go wrong (and they will)',
      summary: 'Files end with errors eventually — open them safely, expect failure and handle it where you can actually respond.',
      paragraphs: [
        'open("data.txt") returns a file object; the with statement guarantees it is closed even if something breaks halfway through. Reading gives you the whole text as one string — split() turns it into lines when you need them.',
        'Exceptions are how Python reports trouble: FileNotFoundError when a file is missing, ZeroDivisionError when dividing by zero, ValueError when int("abc") cannot convert. A try/except block guards the risky lines and gives you a place to respond instead of crashing.',
        'Catch the exception you actually expect — a broad except hides real bugs. Handle it where the program can react meaningfully (retry, use a default, report to the user), not wherever happens to be convenient.'
      ],
      narration:
        'We guard the division with a try block. When the divisor is zero Python raises ZeroDivisionError, execution jumps to the except block, and x becomes minus one instead of crashing. The program continues and prints minus one. This is the shape of dependable code: risky action, named failure, calm response.',
      example: {
        code: 'try:\n    x = 10 / 0\nexcept ZeroDivisionError:\n    x = -1\nprint(x)',
        output: '-1',
        narration:
          'The division by zero raises an error. Because it happens inside the try block, Python looks for a matching except clause. ZeroDivisionError matches, so x is set to minus one and the program keeps running. Without the guard, the program would have stopped right there.'
      },
      takeaways: [
        'with open(...) closes the file for you, even on errors.',
        'try/except turns a crash into a named, handleable event.',
        'Catch the specific exception you expect.'
      ]
    }),

    topic('python', 'advanced', 'classes-and-objects', 'Classes and objects', 16, {
      title: 'Blueprints for your own data',
      summary: 'A class describes what an object knows (attributes) and what it can do (methods); each object gets its own copy of the state.',
      paragraphs: [
        'A class is a blueprint. __init__ runs when an object is created and sets up its attributes; methods receive the object itself as the first argument, conventionally named self. Every call to tick() updates that object\'s own state — two instances never share attributes.',
        'Objects live on the heap; the names in your code are references to them. Assigning b2 = b1 copies the reference, not the object — both names then describe the same object, exactly like p and q pointing at one block in C.',
        'Classes pay off when several pieces of data must stay consistent together. If you find yourself passing the same three variables to five functions, they are asking to become one object.'
      ],
      narration:
        'The class Counter describes one piece of state, n, and one action, tick. Creating an object runs the initialiser and sets n to zero. Each call to tick adds one and returns the new count. Two counters would keep two separate counts, because each object owns its own attributes.',
      example: {
        code: 'class Counter:\n    def __init__(self):\n        self.n = 0\n    def tick(self):\n        self.n += 1\n        return self.n\n\nc = Counter()\nc.tick()\nprint(c.tick())',
        output: '2',
        narration:
          'Creating c runs init and sets n to zero. The first tick makes n one. The second tick makes n two and returns it, which is what gets printed. The method always sees the object it was called on through self.'
      },
      takeaways: [
        '__init__ runs once, when the object is created.',
        'self is the object the method was called on.',
        'Assigning copies the reference — both names share one object.'
      ]
    })
  )

  /* ---------- strings and text ---------- */
  topics[6].ex.quiz({
    level: 1,
    prompt: 'What does s[0] give you for s = "CodeLook"?',
    options: ['The character "C"', 'The whole string "CodeLook"', 'An error — strings have no index 0', 'The last character'],
    answer: 0,
    hint: 'Counting of positions starts at zero.',
    explanation: 'Python counts positions from 0, so s[0] reads the first character, "C".'
  })
  topics[6].ex.truefalse({
    level: 1,
    prompt: 'Judge the claim.',
    code: 's = "ad"\nt = s.upper()\nprint(s, t)',
    answer: false,
    hint: 'Look at what print shows for s after the method call.',
    explanation: 'upper() returns a new string — t holds "AD" while s is still "ad". Strings are immutable.'
  })
  topics[6].ex.predict({
    level: 2,
    prompt: 'What does this program print?',
    answer: 'o p 4',
    code: 'word = "loop"\nprint(word[1], word[-1], len(word))',
    hint: 'word[1] is the second character; word[-1] counts from the end.',
    hint2: 'Worked example with different values: for "hi", word[1] is "i", word[-1] is "i", len is 2.',
    explanation: 'Index 1 is "o", index -1 is the last character "p", and the word has 4 characters.'
  })
  topics[6].ex.fill({
    level: 2,
    prompt: 'Complete the program so it prints Ada from the lowercase name.',
    code: 'name = "ada"\nprint(name{{0}})',
    blanks: [
      {
        choices: ['.capitalize()', '.split()', '[0]', '.append()'],
        answer: '.capitalize()'
      }
    ],
    hint: 'You need a method that returns a new string with the first letter uppercase.',
    explanation: 'capitalize() returns a new string with only the first character uppercase: "Ada".'
  })
  topics[6].ex.step({
    level: 2,
    prompt: 'The loop below walks over the characters of a string. What happens next?',
    code: 'total = 0\nfor ch in "abc":\n    total += 1\nprint(total)',
    state: 'the loop has already visited "a" and "b"; total is 2',
    options: [
      'total becomes 3 for "c", then prints 3',
      'total stays 2 and prints 2',
      'the loop stops — strings cannot be looped',
      'an error: ch is not a number'
    ],
    answer: 0,
    hint: 'A for loop over a string visits every character, one per pass.',
    explanation: 'Three characters mean three passes: after "c", total is 3, and that is what prints.'
  })
  topics[6].ex.multiselect({
    level: 2,
    prompt: 'Which of these are string methods?',
    options: ['upper()', 'split()', 'push_back()', 'strip()', 'append()'],
    answers: [0, 1, 3],
    hint: 'Two of the five belong to lists, one to a C++ vector.',
    hint3: 'upper, split and strip all start with a string and return text-shaped results.',
    explanation: 'upper(), split() and strip() are string methods. append() belongs to lists and push_back() to C++ vectors.'
  })
  topics[6].ex.code({
    level: 3,
    prompt: 'Read one word and print how many characters it has.',
    starter: 'word = input().strip()\n',
    cases: [
      { input: 'hello', output: '5' },
      { input: 'CodeLook', output: '8' }
    ],
    stdin: true,
    solution: 'word = input().strip()\nprint(len(word))',
    hint: 'Strip the trailing newline, then ask for the length.',
    hint2: 'Worked example with different values: input "abc" prints 3.',
    explanation: 'input() includes the newline, strip() removes it, and len() counts the remaining characters.'
  })
  topics[6].ex.match({
    level: 2,
    prompt: 'Match each string method to the job it does.',
    pairs: [
      { left: 'strip()', right: 'Removes spaces at both ends' },
      { left: 'split()', right: 'Breaks text into a list of pieces' },
      { left: 'join()', right: 'Combines a list into one string' }
    ],
    hint: 'Think about what shape the data has before and after each call.',
    explanation: 'strip cleans the edges, split explodes text into a list, and join glues a list back into text.'
  })

  /* ---------- functions and comprehensions ---------- */
  topics[7].ex.quiz({
    level: 2,
    prompt: 'Where can a local variable be used?',
    options: [
      'Only inside the function that created it',
      'Anywhere in the program after the function is defined',
      'Only inside loops',
      'In every function that has the same name'
    ],
    answer: 0,
    hint: 'Locals are created when the function runs and destroyed when it returns.',
    explanation: 'A local lives in the function\'s own scope — outside it does not exist.'
  })
  topics[7].ex.predict({
    level: 2,
    prompt: 'What does this program print?',
    answer: '[2, 4, 6]',
    code: 'nums = [1, 2, 3]\ndouble = [n * 2 for n in nums]\nprint(double)',
    hint: 'The comprehension visits each value once and collects n * 2.',
    explanation: 'Each value is doubled into a new list: 2, 4 and 6.'
  })
  topics[7].ex.arrange({
    level: 2,
    prompt: 'Arrange these lines into a working program that prints the area of a 3 × 4 rectangle.',
    lines: ['def area(w, h):', '    return w * h', 'first = area(3, 4)', 'print(first)'],
    hint: 'Define the function before you call it, and calculate before you print.',
    explanation: 'The def creates area, the call computes 12, and print shows it.'
  })
  topics[7].ex.arraylab({
    level: 3,
    prompt: 'Use the workbench to apply these operations to the list: set index 1 to 7, insert 1 at index 0, then remove index 2.',
    start: ['5', '2', '9'],
    ops: [
      { op: 'update', index: 1, value: '7' },
      { op: 'insert', index: 0, value: '1' },
      { op: 'remove', index: 2 }
    ],
    hint: 'Apply them in the order written — each operation changes what index 2 means.',
    hint2: 'Worked example with different values: after the first operation the list is [5, 7, 9].',
    explanation: 'Update gives [5, 7, 9], the insert gives [1, 5, 7, 9], and removing index 2 drops the 7 — leaving [1, 5, 9].'
  })
  topics[7].ex.fill({
    level: 3,
    prompt: 'Complete the comprehension so the program prints 4 (the number of squares collected).',
    code: 'squares = [{{0}} for n in range(4)]\nprint(len(squares))',
    blanks: [
      { choices: ['n * n', 'range', 'len'], answer: 'n * n' }
    ],
    hint: 'The expression before "for" is what gets collected into the list.',
    explanation: 'range(4) produces four values, so four squares are collected and len reports 4.'
  })
  topics[7].ex.step({
    level: 3,
    prompt: 'The program is about to call add(2, 3). What happens first?',
    code: 'def add(a, b):\n    return a + b\n\nx = add(2, 3)\nprint(x)',
    state: 'the call add(2, 3) is about to execute',
    options: [
      'A new frame is created binding a = 2 and b = 3',
      'x becomes 5 without any frame',
      'An error — add is not defined yet',
      'print runs before the call'
    ],
    answer: 0,
    hint: 'Every call gets its own workspace for its parameters.',
    explanation: 'A call creates a new frame where the parameters hold the arguments; only then does the body run.'
  })
  topics[7].ex.code({
    level: 3,
    prompt: 'Read one word and print it reversed.',
    starter: 'word = input().strip()\n',
    cases: [
      { input: 'abc', output: 'cba' },
      { input: 'Ada', output: 'adA' }
    ],
    stdin: true,
    solution: 'word = input().strip()\nprint("".join(reversed(word)))',
    hint: 'reversed() walks the string backwards; join() glues the pieces into text.',
    hint2: 'Worked example with different values: "de" reversed is "ed".',
    explanation: 'reversed(word) yields the characters from last to first, and join combines them into one new string.'
  })
  topics[7].ex.compare({
    level: 4,
    prompt: 'Which statement compares these two ways of building a list?',
    a: { label: 'Solution A', code: 'result = []\nfor n in nums:\n    result.append(n * 2)' },
    b: { label: 'Solution B', code: 'result = [n * 2 for n in nums]' },
    options: [
      'They take about the same time — B just expresses the same single pass more directly',
      'A is always faster because loops avoid function calls',
      'B is O(n²) because of the brackets',
      'They produce different lists'
    ],
    answer: 0,
    hint: 'Count the passes over nums in each solution.',
    explanation: 'Both visit every value exactly once — same work, same result; the comprehension is simply the shorter spelling.'
  })

  /* ---------- files and exceptions ---------- */
  topics[8].ex.quiz({
    level: 2,
    prompt: 'Which line opens a text file for reading?',
    options: ['f = open("data.txt")', 'f = read("data.txt")', 'f = file.load("data.txt")', 'f = get("data.txt")'],
    answer: 0,
    hint: 'One builtin does the opening; the mode defaults to reading.',
    explanation: 'open() returns a file object; "r" (read) is the default mode.'
  })
  topics[8].ex.truefalse({
    level: 2,
    prompt: 'Judge the claim.',
    code: 'try:\n    print(10 / 0)\nexcept ZeroDivisionError:\n    print("safe")',
    answer: true,
    hint: 'Run the program in your head — which print statement actually fires?',
    explanation: 'The exception raised inside try is caught by the matching except, so "safe" prints and the program continues.'
  })
  topics[8].ex.predict({
    level: 3,
    prompt: 'What does this program print?',
    answer: '-1',
    code: 'try:\n    x = 5 / 0\nexcept ZeroDivisionError:\n    x = -1\nprint(x)',
    hint: 'The division raises; the except block assigns.',
    explanation: '5 / 0 raises ZeroDivisionError, the handler sets x to -1, and that is printed.'
  })
  topics[8].ex.fill({
    level: 3,
    prompt: 'Complete the file read so text receives the file\'s contents.',
    code: 'with open("notes.txt") as f:\n    text = f.{{0}}()',
    blanks: [{ choices: ['read', 'write', 'load'], answer: 'read' }],
    hint: 'The file object offers methods named after what you want to do.',
    explanation: 'read() returns the whole file as one string; write() would need a different open mode.'
  })
  topics[8].ex.debug({
    level: 4,
    prompt: 'This handler never fires when the file is missing. Find the bug.',
    code: 'try:\n    f = open("notes.txt")\n    print(f.read())\nexcept ValueError:\n    print("missing")',
    bugLine: 4,
    lineChoices: [1, 2, 3, 4],
    reasons: [
      'Line 4 catches ValueError, but a missing file raises FileNotFoundError',
      'Line 2 should use read() instead of open()',
      'Line 3 prints the wrong variable',
      'Line 1 must be inside the except block'
    ],
    reasonAnswer: 0,
    fix: 'except FileNotFoundError:',
    hint: 'Name the exception a missing file actually raises.',
    explanation: 'Handlers match by exception type: only FileNotFoundError (or OSError) matches a missing file.'
  })
  topics[8].ex.step({
    level: 3,
    prompt: 'The division below raises. Where does execution go next?',
    code: 'try:\n    result = 10 / 0\nexcept ZeroDivisionError:\n    result = "undefined"\nprint(result)',
    state: 'ZeroDivisionError has just been raised inside the try block',
    options: [
      'The except ZeroDivisionError block runs and result becomes "undefined"',
      'The program crashes immediately',
      'The try block restarts from the top',
      'print runs with result unchanged'
    ],
    answer: 0,
    hint: 'Python searches for a handler that matches the raised exception.',
    explanation: 'A matching except block catches the exception, assigns result, and execution continues after the try statement.'
  })
  topics[8].ex.code({
    level: 3,
    prompt: 'Read a number and print its reciprocal — or "undefined" when the number is 0.',
    cases: [
      { input: '4', output: '0.25' },
      { input: '0', output: 'undefined' }
    ],
    stdin: true,
    solution: 'n = int(input())\nif n == 0:\n    print("undefined")\nelse:\n    print(1 / n)',
    hint: 'Guard the risky division with a condition before performing it.',
    hint2: 'Worked example with different values: input 2 prints 0.5.',
    explanation: 'The guard sends zero down the safe branch; every other input gets 1 / n.'
  })
  topics[8].ex.multiselect({
    level: 3,
    prompt: 'Which of these can raise an exception at runtime?',
    options: ['int("abc")', 'open("missing.txt")', 'print("hi")', '10 / 0'],
    answers: [0, 1, 3],
    hint: 'One of the four is ordinary work that never fails this way.',
    hint3: 'Think about conversions, missing resources and division by zero.',
    explanation: 'int("abc") raises ValueError, a missing file raises FileNotFoundError and 10 / 0 raises ZeroDivisionError. print never raises here.'
  })

  /* ---------- classes and objects ---------- */
  topics[9].ex.quiz({
    level: 3,
    prompt: 'When does __init__ run?',
    options: [
      'When an object is created',
      'Every time a method is called',
      'When the class file is imported, once per program',
      'Only when the object is deleted'
    ],
    answer: 0,
    hint: 'Its other name is "constructor".',
    explanation: '__init__ initialises a brand-new object at the moment of creation.'
  })
  topics[9].ex.predict({
    level: 3,
    prompt: 'What does this program print?',
    answer: '2',
    code: 'class Counter:\n    def __init__(self):\n        self.n = 0\n    def tick(self):\n        self.n += 1\n        return self.n\n\nc = Counter()\nc.tick()\nprint(c.tick())',
    hint: 'Each tick adds one to the same object.',
    hint2: 'Worked example with different values: a third tick would return 3.',
    explanation: 'The first tick makes n = 1, the second makes n = 2 and returns it — that is what prints.'
  })
  topics[9].ex.truefalse({
    level: 3,
    prompt: 'Judge the claim.',
    code: 'class Box:\n    def __init__(self, v):\n        self.v = v\n\nb = Box(7)\nprint(b.v)',
    answer: true,
    hint: 'Ask what self refers to when the method runs.',
    explanation: 'self is the object the method was called on, so self.v stores the value on that object — b.v then reads it.'
  })
  topics[9].ex.fill({
    level: 3,
    prompt: 'Complete the constructor so each Box remembers its own value.',
    code: 'class Box:\n    def __init__(self, v):\n        {{0}}.v = v',
    blanks: [{ choices: ['self', 'this', 'Box'], answer: 'self' }],
    hint: 'Python passes the object explicitly as the first parameter.',
    explanation: 'self is the conventional first parameter — it is the object being built.'
  })
  topics[9].ex.arrange({
    level: 4,
    prompt: 'Arrange these lines into a program that defines a class and uses it.',
    lines: ['class Dog:', '    def bark(self):', '        return "woof"', 'd = Dog()', 'print(d.bark())'],
    hint: 'The class must exist before you instantiate it; the object before you call on it.',
    explanation: 'Define the class, create an instance, then call the method — printing "woof".'
  })
  topics[9].ex.memlab({
    level: 3,
    prompt: 'Step through the reference assignments, then answer the questions.',
    ops: [
      { op: 'alloc', ptr: 'p', bytes: 8 },
      { op: 'store', ptr: 'p', value: '7' },
      { op: 'copy', from: 'p', to: 'q' }
    ],
    asks: [
      {
        question: 'What address do p and q both hold after q = p?',
        answer: '0x1000',
        choices: ['0x1000', '0x1010', 'NULL']
      },
      {
        question: 'Do p and q describe the same object?',
        answer: 'yes',
        choices: ['yes', 'no']
      }
    ],
    hint: 'Copying a reference copies the address, not the object.',
    hint2: 'Worked example: a second alloc would get the next address, 0x1010.',
    explanation: 'Both names hold 0x1000 — they alias one object, so writing through either is visible through both.'
  })
  topics[9].ex.code({
    level: 4,
    prompt: 'Define a class Box that stores one value, then read a number, wrap it and print the stored value.',
    cases: [
      { input: '5', output: '5' },
      { input: '-2', output: '-2' }
    ],
    stdin: true,
    solution: 'class Box:\n    def __init__(self, v):\n        self.v = v\n\nn = int(input())\nb = Box(n)\nprint(b.v)',
    hint: 'The constructor takes the value and stores it on self.',
    hint2: 'Worked example with different values: input 9 creates Box(9) and prints 9.',
    explanation: 'init stores the argument as an attribute; creating the object with n passes the value in, and b.v reads it back.'
  })
  topics[9].ex.debug({
    level: 4,
    prompt: 'Creating the object works, but calling tick crashes. Find the bug.',
    code: 'class Counter:\n    def __init__(self):\n        self.n = 0\n    def tick():\n        self.n += 1\n\nc = Counter()\nc.tick()',
    bugLine: 4,
    lineChoices: [1, 2, 3, 4, 5, 6, 7],
    reasons: [
      'Line 4 defines tick without self, so the method never receives the object',
      'Line 2 should not use self',
      'Line 7 creates the wrong class',
      'Line 5 should use a local variable instead'
    ],
    reasonAnswer: 0,
    fix: 'def tick(self):',
    hint: 'Compare the parameters of __init__ with the parameters of tick.',
    explanation: 'Every instance method receives the object as its first argument — without self, the body cannot reach the object\'s state.'
  })


  topics[6].ex.fix({
    level: 3,
    prompt: 'This program should print the length of the word, but it prints the word itself. Repair it.',
    broken: 'word = input().strip()\nprint(word)\n',
    cases: [
      { input: 'hello', output: '5' },
      { input: 'Ada', output: '3' }
    ],
    stdin: true,
    solution: 'word = input().strip()\nprint(len(word))',
    hint: 'The prompt asks how many characters, not what they are.',
    hint2: 'Worked example with different values: input "abc" should print 3.',
    explanation: 'print(word) echoes the text; print(len(word)) prints the count of characters.'
  })
  topics[4].ex.complexity({
    level: 4,
    prompt: 'What is the time cost of this double loop as n grows?',
    code: 'total = 0\nfor i in range(n):\n    for j in range(n):\n        total += 1',
    options: ['O(1)', 'O(n)', 'O(n²)', 'O(log n)'],
    answer: 2,
    hint: 'How many times does the inner line run in total?',
    explanation: 'n outer passes each run n inner steps — about n × n additions, which is O(n²).'
  })

  placement.push(
    placementOf({
      format: 'truefalse',
      level: 1,
      prompt: 'Judge the claim: "Python numbers the first character of a string as 1."',
      answer: false,
      hint: 'Count positions the way Python does.',
      explanation: 'Positions start at 0 — s[0] is the first character.'
    }, 'foundation', 'python.placement.p11'),
    placementOf({
      format: 'multiselect',
      level: 2,
      prompt: 'Which of these are Python collection types?',
      options: ['List', 'Dictionary', 'Integer', 'Set'],
      answers: [0, 1, 3],
      hint: 'One of the four stores a single value, not a collection.',
      hint3: 'Lists hold order, dictionaries hold key→value pairs, sets hold unique values.',
      explanation: 'List, Dictionary and Set are collections; Integer is a single numeric value.'
    }, 'core', 'python.placement.p12')
  )

  return {
    lang: 'python',
    title: 'Python',
    tagline: 'Automation & data processing',
    topics,
    placement
  }
}
