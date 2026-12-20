const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const ts=require('typescript')
const script=['public/study.js','public/learning.js'].map(p=>fs.readFileSync(p,'utf8')).join('\n')+'\n;globalThis.api={learning,fresh,validateState}'
const source=ts.transpileModule(fs.readFileSync('src/drafts.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
const clone=value=>JSON.parse(JSON.stringify(value))
function browser(storage=new Map()){
 let changes=0
 const sandbox={localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},document:{dispatchEvent:e=>{if(e.type==='lens-dirty')changes++}},Event,TextEncoder,exports:{}}
 vm.createContext(sandbox);vm.runInContext(script,sandbox)
 sandbox.require=name=>name==='./model'?sandbox.api:name==='./course'?{example:lang=>'example '+lang}:null
 vm.runInContext(source,sandbox)
 return {...sandbox.api,...sandbox.exports,changes:()=>changes,storage}
}
const legacy=new Map([['lens:play:python','print(4)'],['lens:play:python:input','a'],['lens:play:python:files','{"helper.py":"x=4"}']])
const a=browser(legacy)
assert.equal(a.loadDraft('python').source,'print(4)')
assert.equal(a.loadDraft('python').files['helper.py'],'x=4')
assert.equal(browser(legacy).loadDraft('python').source,'print(4)')
a.learning.enter('owner@example.test',a.fresh())
assert.equal(a.loadDraft('python').source,'example python','guest draft must not leak into signed-in account')
const program={language:'python',source:'import helper\nprint(helper.n)',input:'3',files:{'helper.py':'n=7'},activeFile:'helper.py',name:'File demo',time:123}
assert.equal(a.saveDraft(program),'')
assert.equal(a.learning.dirty,true)
assert.equal(a.changes(),1,'one atomic draft update')
a.learning.saved();a.saveDraft(program);assert.equal(a.changes(),1,'unchanged drafts do not dirty profile')
const other=browser();other.learning.enter('owner@example.test',clone(a.learning.state))
assert.deepEqual(clone(other.loadDraft('python')),program,'fresh device gets main, helper, input and selected file')
assert.equal(other.saveDraft({...program,files:{'helper.py':'n=9'},activeFile:''}),'')
assert.equal(other.loadDraft('python').activeFile,'')
assert.equal(other.saveDraft({...program,files:{},activeFile:'helper.py'}),'')
assert.equal(other.loadDraft('python').activeFile,'','removed helper resets selection')
assert.equal(other.saveDraft({language:'java',source:'class Main{}',input:'',files:{'Helper.java':'class Helper{}'}}),'')
assert.equal(other.loadDraft('python').source,program.source)
assert.equal(other.loadDraft('java').files['Helper.java'],'class Helper{}')
const prior=clone(other.learning.state)
assert.match(other.saveDraft({...program,source:'x'.repeat(16001)}),/limit/i)
assert.deepEqual(clone(other.learning.state),prior,'invalid draft cannot poison last good cloud state')
assert.throws(()=>other.validateState({...other.fresh(),drafts:{java:{...program}}}),/Invalid editor draft/)
assert.throws(()=>other.validateState({...other.fresh(),drafts:{python:{...program,activeFile:'nonexistent.py'}}}),/Invalid editor draft/)
other.learning.leave();other.learning.enter('other@example.test',other.fresh())
assert.equal(other.loadDraft('python').source,'example python')
a.learning.leave();assert.equal(a.loadDraft('python').source,'print(4)')
console.log('Draft sync: guest migration, atomic cloud state, cross-device restoration, file selection, limits and account isolation passed')
