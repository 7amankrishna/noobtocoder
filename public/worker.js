// Persistent teaching worker: loads the engine once, then executes many programs.
// Each execute() call builds its own closures, so no program state survives between requests.
importScripts('engine.js')
onmessage = ({ data }) => {
  const started = performance.now()
  let result
  try {
    result = execute({ language: data.language, source: data.source, input: data.input || '', files: data.files, mode: data.mode === 'run' ? 'run' : 'trace' })
  } catch (e) {
    result = { events: [], output: '', error: String(e && e.message || e) }
  }
  postMessage({ ...result, id: data.id, ms: performance.now() - started })
}
