// Pinned by npm lock. Copy attribution and adapt the host bridge, never guest input.
import {mkdir,readFile,writeFile,cp} from 'node:fs/promises'
const from='node_modules/@live-codes/java-wasm/',to='public/java/'
await mkdir(to,{recursive:true})
for(const k of ['LICENSE','THIRD-PARTY-NOTICES.md'])await cp(from+k,to+k)
await cp(from+'dist/teavm',to+'teavm',{recursive:true})
let js=await readFile(from+'dist/worker-java.js','utf8')
function patch(a,b){
 if(js.split(a).length!==2)throw Error('TeaVM host adapter mismatch')
 js=js.replace(a,b)
}
patch('o.addSourceFile("Main.java",t)','o.addSourceFile(self.entry,t),Object.entries(self.helpers).forEach(([k,v])=>o.addSourceFile(k,v))')
patch('c+=String.fromCharCode(T&65535)','if(c.length>=16384)throw Error("Output limit exceeded");c+=String.fromCharCode(T&65535)')
patch('i+=String.fromCharCode(T&65535)','if(i.length>=98304)throw Error("Diagnostic limit exceeded");i+=String.fromCharCode(T&65535);if(T===10&&self.probes.length<500)self.probes.push(c.length)')
patch('await mt(g,r,s)','await (postMessage({type:"running"}),mt(g,r,s))')
patch('type:"result",...r','type:"result",...r,offsets:self.probes')
await writeFile(to+'bridge.js',js)
