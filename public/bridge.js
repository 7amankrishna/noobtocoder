// Compatibility boundary for the existing learning studio.
const $=id=>document.getElementById(id),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const read=k=>learning.read(k),save=(k,v)=>learning.write(k,v)
const code={value:''},lang={value:'python',selectedOptions:[{textContent:'Python'}]},examples={value:'1'}
let events=[],cursor=0,tab=1
const eventAt=()=>events[cursor-1],pause=()=>window.lab.pause()
window.catalog={lessons,lesson,patterns,learning,fresh,validateState}
window.launchStudio=(s,tabIndex)=>{
 window.currentProgram={language:s.language,source:s.source,input:s.input,files:s.files||{}}
 window.currentBaseline=s.baseline;code.value=s.source;lang.value=s.language;lang.selectedOptions[0].textContent=s.label
 events=s.events;cursor=s.cursor;examples.value=s.example;tab=s.pattern>=0?2:1
 $('rows').value=s.rows;$('file').textContent=s.file;$('input').value=s.input
 $('learningButton').click()
 $('studioTabs').children[tabIndex].click()
}

