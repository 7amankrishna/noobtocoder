const {readFileSync}=require('node:fs'),assert=require('node:assert/strict')
const execute=require('node:vm').runInNewContext(readFileSync('public/engine.js','utf8')+'\nexecute')
const trace=source=>execute({language:'python',source}).events
const e=trace('for i in range(1,6):\n    for j in range(i):\n        print("*", end="")\n    print()')
assert.equal(e.map(x=>x.stdoutDelta).join(''),'*\n**\n***\n****\n*****\n')
for(const x of e.filter(t=>t.stdoutDelta==='*')){
 const v=x.stackFrames[0].vars
 assert.equal(x.loops.length,2)
 assert.equal(x.loops[0].iteration,v.i)
 assert.equal(x.loops[1].iteration,v.j+1)
}
assert.equal(e.filter(x=>x.eventType==='loopEnd').length,6)
assert.equal(e.at(-1).loops.length,0)
const output=trace('for t in range(2,10,2):\n    print(t)').filter(x=>x.eventType==='output')
assert.equal(output[2].from,'t')
assert.equal(output[2].stdoutDelta,'6\n')
assert.equal(output[2].loops[0].iteration,3)
const bad=trace('a=10\nb=0\nprint(a/b)')
assert.equal(bad.at(-2).operation.b,0)
assert.equal(bad.at(-1).sourceLine,3)
assert.equal(bad.at(-1).stackFrames[0].vars.a,10)
console.log('Loop nesting, origins and division history passed')
