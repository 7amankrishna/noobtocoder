# Offline curriculum cases. Python, C and C++ expected output is produced by the real toolchains
# (scripts/gen-curriculum.py). Java expected output is hand-verified (no JDK in this environment).
CASES = [
# ---------- Python ----------
dict(id='py-factorial', language='python', topic='recursion', input='', source='''def fact(n):
    return 1 if n <= 1 else n * fact(n - 1)
print(fact(10))
'''),
dict(id='py-nested-loops', language='python', topic='nested loops', input='', source='''for i in range(1, 4):
    row = []
    for j in range(1, 4):
        row.append(i * j)
    print(row)
'''),
dict(id='py-pattern', language='python', topic='pattern printing', input='', source='''for i in range(1, 5):
    print(' ' * (4 - i) + '*' * (2 * i - 1))
'''),
dict(id='py-bubble-sort', language='python', topic='sorting', input='', source='''arr = [5, 2, 9, 1, 7]
for i in range(len(arr)):
    for j in range(len(arr) - 1 - i):
        if arr[j] > arr[j + 1]:
            arr[j], arr[j + 1] = arr[j + 1], arr[j]
print(arr)
'''),
dict(id='py-merge-sort', language='python', topic='sorting', input='', source='''def merge_sort(a):
    if len(a) <= 1:
        return a
    mid = len(a) // 2
    left = merge_sort(a[:mid])
    right = merge_sort(a[mid:])
    out = []
    i = j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            out.append(left[i]); i += 1
        else:
            out.append(right[j]); j += 1
    return out + left[i:] + right[j:]
print(merge_sort([38, 27, 43, 3, 9, 82, 10]))
'''),
dict(id='py-quick-sort', language='python', topic='sorting', input='', source='''def quick(a):
    if len(a) < 2:
        return a
    p = a[0]
    less = [x for x in a[1:] if x < p]
    more = [x for x in a[1:] if x >= p]
    return quick(less) + [p] + quick(more)
print(quick([3, 6, 1, 8, 2, 9, 2]))
'''),
dict(id='py-binary-search', language='python', topic='searching', input='', source='''def bsearch(a, t):
    lo, hi = 0, len(a) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == t:
            return mid
        if a[mid] < t:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1
print(bsearch([1, 3, 5, 7, 9, 11], 7), bsearch([1, 3, 5], 4))
'''),
dict(id='py-linked-list', language='python', topic='linked list', input='', source='''class Node:
    def __init__(self, value):
        self.value = value
        self.next = None

head = None
for v in [3, 2, 1]:
    n = Node(v)
    n.next = head
    head = n
cur = head
while cur is not None:
    print(cur.value)
    cur = cur.next
'''),
dict(id='py-stack-queue', language='python', topic='stack and queue', input='', source='''from collections import deque
stack = []
stack.append(1); stack.append(2); stack.append(3)
print(stack.pop(), stack)
q = deque()
q.append('a'); q.append('b')
print(q.popleft(), list(q))
'''),
dict(id='py-bst', language='python', topic='binary search tree', input='', source='''class T:
    def __init__(self, k):
        self.k = k; self.l = None; self.r = None
def insert(t, k):
    if t is None:
        return T(k)
    if k < t.k:
        t.l = insert(t.l, k)
    else:
        t.r = insert(t.r, k)
    return t
def inorder(t, out):
    if t:
        inorder(t.l, out); out.append(t.k); inorder(t.r, out)
    return out
root = None
for k in [50, 30, 70, 20, 40]:
    root = insert(root, k)
print(inorder(root, []))
'''),
dict(id='py-bfs-dfs', language='python', topic='graph traversal', input='', source='''from collections import deque
g = {'A': ['B', 'C'], 'B': ['D'], 'C': ['D', 'E'], 'D': [], 'E': []}
seen = {'A'}; order = []; q = deque(['A'])
while q:
    u = q.popleft(); order.append(u)
    for v in g[u]:
        if v not in seen:
            seen.add(v); q.append(v)
print(order)
def dfs(u, vis, out):
    vis.add(u); out.append(u)
    for v in g[u]:
        if v not in vis:
            dfs(v, vis, out)
    return out
print(dfs('A', set(), []))
'''),
dict(id='py-dijkstra', language='python', topic='shortest path', input='', source='''import heapq
graph = {'a': {'b': 1, 'c': 4}, 'b': {'c': 2, 'd': 5}, 'c': {'d': 1}, 'd': {}}
dist = {n: float('inf') for n in graph}
dist['a'] = 0
pq = [(0, 'a')]
while pq:
    d, u = heapq.heappop(pq)
    if d > dist[u]:
        continue
    for v, w in graph[u].items():
        if d + w < dist[v]:
            dist[v] = d + w
            heapq.heappush(pq, (dist[v], v))
print(dist['d'])
'''),
dict(id='py-hash-map', language='python', topic='hash maps', input='', source='''words = 'the cat and the hat and the bat'.split()
counts = {}
for w in words:
    counts[w] = counts.get(w, 0) + 1
for w in sorted(counts):
    print(w, counts[w])
'''),
dict(id='py-exceptions', language='python', topic='exceptions', input='', source='''try:
    x = int('oops')
except ValueError:
    print('bad number')
try:
    print(10 / 0)
except ZeroDivisionError as e:
    print('caught', e)
finally:
    print('done')
'''),
dict(id='py-input', language='python', topic='interactive input', input='3\n10 20 30\n', source='''n = int(input())
nums = list(map(int, input().split()))
print(sum(nums) * n)
'''),
dict(id='py-strings', language='python', topic='string methods', input='', source='''s = '  Hello, World  '
print(s.strip().lower())
print('a-b-c'.split('-'))
print('abc'.upper(), len('hello'), 'x'.join(['1', '2', '3']))
print(f'{3.14159:.2f}', 'ab' * 3)
'''),
# ---------- Java (hand-verified) ----------
dict(id='java-factorial', language='java', topic='recursion', input='', expected='3628800\n', source='''public class Main {
    static int fact(int n) { return n <= 1 ? 1 : n * fact(n - 1); }
    public static void main(String[] args) {
        System.out.println(fact(10));
    }
}
'''),
dict(id='java-nested-pattern', language='java', topic='nested loops and patterns', input='', expected='*\n**\n***\n', source='''public class Main {
    public static void main(String[] args) {
        for (int i = 1; i <= 3; i++) {
            for (int j = 0; j < i; j++) {
                System.out.print("*");
            }
            System.out.println();
        }
    }
}
'''),
dict(id='java-bubble-sort', language='java', topic='sorting', input='', expected='[1, 2, 5, 7, 9]\n', source='''import java.util.Arrays;
public class Main {
    public static void main(String[] args) {
        int[] arr = {5, 2, 9, 1, 7};
        for (int i = 0; i < arr.length; i++) {
            for (int j = 0; j < arr.length - 1 - i; j++) {
                if (arr[j] > arr[j + 1]) {
                    int t = arr[j]; arr[j] = arr[j + 1]; arr[j + 1] = t;
                }
            }
        }
        System.out.println(Arrays.toString(arr));
    }
}
'''),
dict(id='java-arraylist-sort', language='java', topic='collections', input='', expected='[1, 4, 9]\n', source='''import java.util.*;
public class Main {
    public static void main(String[] args) {
        List<Integer> xs = new ArrayList<>();
        xs.add(9); xs.add(1); xs.add(4);
        Collections.sort(xs);
        System.out.println(xs);
    }
}
'''),
dict(id='java-hashmap-count', language='java', topic='hash maps', input='', expected='and 2\ncat 1\nthe 2\n', source='''import java.util.*;
public class Main {
    public static void main(String[] args) {
        String[] words = "the cat and the and".split(" ");
        Map<String, Integer> counts = new TreeMap<>();
        for (String w : words) {
            counts.put(w, counts.getOrDefault(w, 0) + 1);
        }
        for (Map.Entry<String, Integer> e : counts.entrySet()) {
            System.out.println(e.getKey() + " " + e.getValue());
        }
    }
}
'''),
dict(id='java-linked-list', language='java', topic='linked list', input='', expected='3\n2\n1\n', source='''public class Main {
    static class Node {
        int value; Node next;
        Node(int value) { this.value = value; }
    }
    public static void main(String[] args) {
        Node head = null;
        for (int v : new int[]{1, 2, 3}) {
            Node n = new Node(v);
            n.next = head;
            head = n;
        }
        for (Node cur = head; cur != null; cur = cur.next) {
            System.out.println(cur.value);
        }
    }
}
'''),
dict(id='java-stack-queue', language='java', topic='stack and queue', input='', expected='3 2\na b\n', source='''import java.util.*;
public class Main {
    public static void main(String[] args) {
        Deque<Integer> stack = new ArrayDeque<>();
        stack.push(1); stack.push(2); stack.push(3);
        System.out.print(stack.pop() + " ");
        System.out.println(stack.pop());
        Queue<String> q = new LinkedList<>();
        q.offer("a"); q.offer("b");
        System.out.println(q.poll() + " " + q.peek());
    }
}
'''),
dict(id='java-exceptions', language='java', topic='exceptions', input='', expected='caught / by zero\nafter\n', source='''public class Main {
    public static void main(String[] args) {
        try {
            int x = 10 / (args.length);
            System.out.println(x);
        } catch (ArithmeticException e) {
            System.out.println("caught " + e.getMessage());
        } finally {
            System.out.println("after");
        }
    }
}
'''),
dict(id='java-scanner', language='java', topic='interactive input', input='30 10 20\n', expected='[10, 20, 30]\n', source='''import java.util.*;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        List<Integer> xs = new ArrayList<>();
        while (sc.hasNextInt()) xs.add(sc.nextInt());
        Collections.sort(xs);
        System.out.println(xs);
    }
}
'''),
dict(id='java-overload', language='java', topic='overload resolution', input='', expected='3\n3.5\n', source='''public class Main {
    static int add(int a, int b) { return a + b; }
    static double add(double a, double b) { return a + b; }
    public static void main(String[] args) {
        System.out.println(add(1, 2));
        System.out.println(add(1.5, 2.0));
    }
}
'''),
dict(id='java-bst', language='java', topic='binary search tree', input='', expected='20 30 40 50 70 70\n', source='''public class Main {
    static class Tree {
        int key; Tree left, right;
        Tree(int k) { key = k; }
        Tree insert(int k) {
            if (k < key) { if (left == null) left = new Tree(k); else left.insert(k); }
            else { if (right == null) right = new Tree(k); else right.insert(k); }
            return this;
        }
        void inorder(StringBuilder sb) {
            if (left != null) left.inorder(sb);
            sb.append(key).append(" ");
            if (right != null) right.inorder(sb);
        }
    }
    public static void main(String[] args) {
        Tree root = new Tree(50);
        for (int k : new int[]{30, 70, 20, 40}) root.insert(k);
        root.insert(70);
        StringBuilder sb = new StringBuilder();
        root.inorder(sb);
        System.out.println(sb.toString().trim());
    }
}
'''),
# ---------- C (gcc-verified) ----------
dict(id='c-factorial', language='c', topic='recursion', input='', source='''#include <stdio.h>
long fact(int n) { return n <= 1 ? 1 : n * fact(n - 1); }
int main(void) { printf("%ld\\n", fact(10)); return 0; }
'''),
dict(id='c-pattern', language='c', topic='pattern printing', input='', source='''#include <stdio.h>
int main(void) {
    for (int i = 1; i <= 4; i++) {
        for (int j = 0; j < i; j++) printf("%d", j + 1);
        printf("\\n");
    }
    return 0;
}
'''),
dict(id='c-bubble-sort', language='c', topic='sorting', input='', source='''#include <stdio.h>
int main(void) {
    int a[5] = {5, 2, 9, 1, 7};
    for (int i = 0; i < 5; i++)
        for (int j = 0; j < 4 - i; j++)
            if (a[j] > a[j + 1]) { int t = a[j]; a[j] = a[j + 1]; a[j + 1] = t; }
    for (int i = 0; i < 5; i++) printf("%d ", a[i]);
    printf("\\n");
    return 0;
}
'''),
dict(id='c-binary-search', language='c', topic='searching', input='', source='''#include <stdio.h>
int bsearch_(int *a, int n, int t) {
    int lo = 0, hi = n - 1;
    while (lo <= hi) {
        int mid = (lo + hi) / 2;
        if (a[mid] == t) return mid;
        if (a[mid] < t) lo = mid + 1; else hi = mid - 1;
    }
    return -1;
}
int main(void) {
    int a[] = {1, 3, 5, 7, 9, 11};
    printf("%d %d\\n", bsearch_(a, 6, 7), bsearch_(a, 6, 4));
    return 0;
}
'''),
dict(id='c-malloc-list', language='c', topic='linked list and malloc', input='', source='''#include <stdio.h>
#include <stdlib.h>
struct Node { int val; struct Node *next; };
int main(void) {
    struct Node *head = NULL;
    for (int v = 1; v <= 3; v++) {
        struct Node *n = malloc(sizeof(struct Node));
        n->val = v; n->next = head; head = n;
    }
    for (struct Node *c = head; c != NULL; c = c->next) printf("%d\\n", c->val);
    while (head) { struct Node *t = head->next; free(head); head = t; }
    return 0;
}
'''),
dict(id='c-strings', language='c', topic='string functions', input='', source='''#include <stdio.h>
#include <string.h>
int main(void) {
    char a[16];
    strcpy(a, "hello");
    printf("%d %d\\n", (int)strlen(a), strcmp(a, "hello"));
    return 0;
}
'''),
dict(id='c-scanf-sum', language='c', topic='interactive input', input='4\n1 2 3 4\n', source='''#include <stdio.h>
int main(void) {
    int n, x, sum = 0;
    scanf("%d", &n);
    for (int i = 0; i < n; i++) { scanf("%d", &x); sum += x; }
    printf("%d\\n", sum);
    return 0;
}
'''),
# ---------- C++ (g++-verified) ----------
dict(id='cpp-stl-sort', language='cpp', topic='STL algorithms', input='', source='''#include <iostream>
#include <vector>
#include <algorithm>
#include <numeric>
using namespace std;
int main() {
    vector<int> v = {5, 2, 8, 1};
    sort(v.begin(), v.end());
    for (int x : v) cout << x << " ";
    cout << endl << accumulate(v.begin(), v.end(), 0) << endl;
    return 0;
}
'''),
dict(id='cpp-class', language='cpp', topic='classes', input='', source='''#include <iostream>
using namespace std;
class Box {
public:
    int w;
    Box(int x) : w(x) {}
    int area() const { return w * w; }
};
int main() {
    Box b(4);
    cout << b.area() << endl;
    return 0;
}
'''),
dict(id='cpp-map-count', language='cpp', topic='hash maps', input='', source='''#include <iostream>
#include <map>
#include <string>
using namespace std;
int main() {
    map<string, int> counts;
    string words[] = {"the", "cat", "the"};
    for (auto &w : words) counts[w]++;
    for (auto &kv : counts) cout << kv.first << " " << kv.second << endl;
    return 0;
}
'''),
dict(id='cpp-stack-queue', language='cpp', topic='stack and queue', input='', source='''#include <iostream>
#include <stack>
#include <queue>
using namespace std;
int main() {
    stack<int> s;
    s.push(1); s.push(2);
    cout << s.top() << endl;
    s.pop();
    queue<int> q;
    q.push(7); q.push(8);
    cout << q.front() << " " << q.size() << endl;
    return 0;
}
'''),
dict(id='cpp-input', language='cpp', topic='interactive input', input='3 4\n', source='''#include <iostream>
using namespace std;
int main() {
    int a, b;
    cin >> a >> b;
    cout << a * b << endl;
    return 0;
}
'''),
# ---------- Error cases: must fail with a diagnostic, never print fake output ----------
dict(id='py-syntax-error', language='python', topic='invalid syntax', input='', expectError=True, source='x = 1 +\n'),
dict(id='py-unsupported-import', language='python', topic='unsupported import', input='', expectError=True, source='import numpy\nprint(1)\n'),
dict(id='py-infinite-loop', language='python', topic='infinite loop interruption', input='', expectError=True, source='while True:\n    pass\n'),
dict(id='java-syntax-error', language='java', topic='invalid syntax', input='', expectError=True, source='public class Main { public static void main(String[] a) { int x = ; } }'),
]
