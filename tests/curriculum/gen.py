"""Regenerates tests/curriculum/expected.json.

Python, C and C++ expected output comes from the real toolchains (python3, gcc, g++), so the
offline engine is compared with real behaviour. Java expected output is hand-written in cases.py
because no JDK is available where this was generated. Run: python3 tests/curriculum/gen.py
"""
import json, os, subprocess, sys, tempfile
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
from cases import CASES

def run(cmd, stdin, cwd):
    r = subprocess.run(cmd, input=stdin, text=True, capture_output=True, cwd=cwd, timeout=20)
    return r.stdout

out = []
with tempfile.TemporaryDirectory() as d:
    for c in CASES:
        item = dict(id=c['id'], language=c['language'], topic=c['topic'], source=c['source'], input=c['input'])
        if c.get('expectError'):
            item['expectError'] = True
        elif c['language'] == 'python':
            path = os.path.join(d, c['id'] + '.py')
            open(path, 'w').write(c['source'])
            item['expected'] = run(['python3', path], c['input'], d)
        elif c['language'] in ('c', 'cpp'):
            src = os.path.join(d, c['id'] + ('.c' if c['language'] == 'c' else '.cpp'))
            exe = os.path.join(d, c['id'])
            open(src, 'w').write(c['source'])
            cc = ['gcc', '-std=c17', '-O0', '-o', exe, src] if c['language'] == 'c' else ['g++', '-std=c++17', '-O0', '-o', exe, src]
            subprocess.run(cc, check=True, capture_output=True, text=True)
            item['expected'] = run([exe], c['input'], d)
        else:
            item['expected'] = c['expected']
        out.append(item)

with open(os.path.join(here, 'expected.json'), 'w') as f:
    json.dump(out, f, indent=1)
print('wrote', len(out), 'cases')
