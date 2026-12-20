import {learning,validateState,type Lang,type Program} from './model'
import {example} from './course'

export function copyDraft(program:Program):Program{
 const files={...program.files}
 const activeFile=program.activeFile&&Object.hasOwn(files,program.activeFile)?program.activeFile:''
 return {language:program.language,source:program.source,input:program.input,files,activeFile,
  ...(program.name!==undefined?{name:program.name}:{}),...(program.time!==undefined?{time:program.time}:{})}
}
export function loadDraft(language:Lang):Program{
 const program=learning.state.drafts?.[language]
 if(program)return copyDraft(program)
 // A guest draft exceeding the new cloud limits is kept in its old local
 // keys for recovery, rather than silently truncated or uploaded to an account.
 if(!learning.address){
  const source=learning.read('play:'+language)
  if(source!==null){
   let files:Record<string,string>={}
   try{files=JSON.parse(learning.read('play:'+language+':files')||'{}')}catch{}
   const legacy=copyDraft({language,source,input:learning.read('play:'+language+':input')||'',files})
   if(legacy.source.length>16000||legacy.input.length>4096||Object.values(legacy.files||{}).some(file=>file.length>16000))return legacy
  }
 }
 return {language,source:example(language,11),input:'',files:{},activeFile:''}
}
/** Keep source, input and selected tab together; never persist partial drafts. */
export function storageError(state:typeof learning.state):string{
 try{
  validateState(state)
  if(new TextEncoder().encode(JSON.stringify(state)).length>850000)throw Error('Workspace cloud limit reached. Export or remove saved copies before syncing.')
  return ''
 }catch(e){return e instanceof Error?e.message:'Workspace exceeds the saved file limits.'}
}
export function saveDraft(program:Program):string{
 const draft=copyDraft(program)
 const state=learning.state
 const previous=state.drafts?.[program.language]
 if(previous&&JSON.stringify(previous)===JSON.stringify(draft)){
  if(!learning.address&&learning.warning)learning.commit()
  return learning.address?'':learning.warning
 }
 if(draft.source.length>16000||draft.input.length>4096||Object.values(draft.files||{}).some(file=>file.length>16000))return 'Draft limit: 16,000 characters per file and 4,096 for input. Copy excess code before leaving.'
 const next={...state,drafts:{...state.drafts,[program.language]:draft}}
 const error=storageError(next)
 if(error)return error
 state.drafts=next.drafts
 learning.commit()
 return learning.address?'':learning.warning
}
