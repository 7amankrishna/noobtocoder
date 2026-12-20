// Deterministic regression checks for the real session module, with a fake
// Firebase boundary. No production account, credentials, or network needed.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const ts = require('typescript')
const source = fs.readFileSync('src/session.ts', 'utf8').replaceAll('import.meta.env', 'testEnv')
const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
const fresh = () => ({ rooms: [], mastery: [], completed: [], solved: [], attempts: {}, projects: [], goal: '' })
function harness(initialUid) {
  let uid = initialUid, observer, reloads = 0, logins = 0, logouts = 0
  let offline = false, failSave = false, changeOnLoad
  const saves = [], guest = fresh(), events = new EventTarget(), doc = new EventTarget()
  const learning = {
    state: guest, address: '', dirty: false,
    enter(address, data) { this.address = address; this.state = data; this.dirty = false },
    leave() { this.address = ''; this.state = guest; this.dirty = false },
    saved() { this.dirty = false },
  }
  const setUid = next => { uid = next; observer?.(next) }
  const firebase = {
    async ready() {},
    uid: () => uid,
    email: () => uid ? uid + '@test.example' : undefined,
    observeAuth(fn) { observer = fn; fn(uid); return () => {} },
    async login() { logins++; setUid('learner') },
    async googleLogin() { logins++; setUid('google') },
    async logout() { logouts++; setUid(undefined) },
    async loadProfile(accountId) {
      assert.equal(accountId, uid)
      if (offline) throw Error('network unavailable')
      if (changeOnLoad) { setUid(changeOnLoad); changeOnLoad = undefined }
      return structuredClone(fresh())
    },
    async saveProfile(data, accountId) {
      assert.equal(accountId, uid)
      if (failSave) throw Error('network unavailable')
      saves.push({ accountId, data })
    },
  }
  const window = { catalog: { fresh, validateState: x => x }, setTimeout, addEventListener: events.addEventListener.bind(events) }
  const exports = {}
  const sandbox = {
    exports, window, document: doc, Event, structuredClone, setTimeout, clearTimeout,
    testEnv: { DEV: true, VITE_FIREBASE_EMULATOR: '1' },
    location: { hostname: 'localhost', reload() { reloads++ } },
    require(name) {
      if (name === 'react') return { useSyncExternalStore: (_subscribe, snapshot) => snapshot() }
      if (name === './model') return { learning }
      if (name === './deviceSessions') return {startDeviceSession(){},stopDeviceSession(){},async endDeviceSession(){}}
      if (name === './firebase') return firebase
      throw Error('Unexpected dependency: ' + name)
    },
  }
  vm.runInNewContext(code, sandbox, { filename: 'session.ts' })
  return { api: exports, learning, window, saves, setUid, counts: () => ({ logins, logouts, reloads }),
    offline(value) { offline = value }, failSave(value) { failSave = value }, changeOnLoad(value) { changeOnLoad = value },
    online() { events.dispatchEvent(new Event('online')) } }
}
// Exercise the actual Firebase wrapper's persistence configuration and
// migration path with SDK spies; the emulator browser test covers real storage.
async function testPersistencePolicy() {
  const source = fs.readFileSync('src/firebase.ts', 'utf8').replaceAll('import.meta.env', 'testEnv')
  const js = ts.transpileModule(source, {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
  for (const blockedStorage of [false, true]) {
    const auth = { currentUser:{uid:'legacy',email:'legacy@test.example'}, async authStateReady(){} }
    const LOCAL = {type:'LOCAL_BROWSER'}, IDB = {type:'LOCAL_IDB'}, SESSION = {type:'SESSION'}
    const promotions = []
    let options, signedOut = 0
    const exports = {}
    vm.runInNewContext(js, {
      exports, testEnv:{ DEV:true,VITE_FIREBASE_EMULATOR:'1' }, location:{hostname:'localhost'},
      localStorage:{setItem(){if(blockedStorage)throw Error('storage blocked')},removeItem(){}},
      require(name) {
        if(name==='firebase/app')return {initializeApp:()=>({})}
        if(name==='firebase/auth')return {
          browserLocalPersistence:LOCAL,indexedDBLocalPersistence:IDB,browserSessionPersistence:SESSION,
          initializeAuth(_app,config){options=config;return auth},
          browserPopupRedirectResolver:{},connectAuthEmulator(){},
          async setPersistence(instance,persistence){assert.equal(instance,auth);promotions.push(persistence)},
          async signOut(){signedOut++},
        }
        if(name==='firebase/firestore')return {getFirestore:()=>({}),connectFirestoreEmulator(){}}
        throw Error('unexpected module ' + name)
      }
    })
    assert.equal(options.persistence[0],LOCAL)
    assert.equal(options.persistence[1],IDB)
    assert.equal(options.persistence[2],SESSION)
    await exports.ready()
    await exports.ready()
    assert.deepEqual(promotions,blockedStorage?[]:[LOCAL])
    assert.equal(exports.uid(),'legacy')
    assert.equal(signedOut,0)
  }
  console.log('Firebase persistence: durable first, legacy session migration and blocked storage passed')
}

async function main() {
  await testPersistencePolicy()
  // Restore an existing login; a workspace failure remains a login, not
  // a silent sign-out. Retrying neither reauthenticates nor deletes data.
  const existing = harness('existing')
  existing.offline(true)
  await assert.rejects(existing.api.restore(), { name: 'WorkspaceLoadError' })
  assert.equal(existing.api.hasPendingSession(), true)
  assert.equal(existing.counts().logouts, 0)
  existing.offline(false)
  await existing.api.retryWorkspace()
  assert.equal(existing.learning.address, 'existing@test.example')
  assert.equal(existing.api.hasPendingSession(), false)
  assert.equal(existing.counts().logins, 0)
  assert.equal(existing.counts().reloads, 0)

  // Same behavior when signup or Google authentication succeeds but Firestore
  // fails. User can explicitly retry with no second password/account creation.
  for (const mode of ['signup', 'login', 'google']) {
    const h = harness()
    await h.api.restore()
    h.offline(true)
    await assert.rejects(h.api.authenticate(mode, 'learner@test.example', 'test-only', false), { name: 'WorkspaceLoadError' })
    assert.equal(h.counts().logouts, 0)
    assert.equal(h.api.hasPendingSession(), true)
    h.offline(false)
    await h.api.retryWorkspace()
    assert.equal(h.counts().logins, 1)
    assert.equal(h.learning.address, (mode === 'google' ? 'google' : 'learner') + '@test.example')
    assert.equal(h.counts().reloads, 0)
  }

  // Failed autosaves retain dirty progress and signed-in identity; reconnect
  // retries the same account. Explicit sign-out alone clears the workspace.
  const h = harness('learner')
  await h.api.restore()
  h.learning.state.completed.push(1)
  h.learning.state.drafts={python:{language:'python',source:'import helper',input:'3',files:{'helper.py':'x=1'},activeFile:'helper.py'}}
  h.learning.dirty = true
  h.failSave(true)
  await assert.rejects(h.window.accountSync.flush(), /network unavailable/)
  assert.equal(h.learning.dirty, true)
  assert.equal(h.learning.address, 'learner@test.example')
  assert.equal(h.counts().logouts, 0)
  h.failSave(false)
  h.online()
  await h.window.accountSync.flush()
  assert.equal(h.learning.dirty, false)
  assert.equal(h.saves[0].accountId, 'learner')
  assert.deepEqual(Array.from(h.saves[0].data.completed), [1])
  assert.equal(h.saves[0].data.drafts.python.activeFile,'helper.py')
  assert.equal(h.saves[0].data.drafts.python.files['helper.py'],'x=1')
  await h.window.accountSync.logout()
  assert.equal(h.learning.address, '')
  assert.equal(h.api.useWorkspaceIdentity(),'')
  assert.equal(h.counts().logouts, 1)
  assert.equal(h.counts().reloads, 0)

  // A different user (or remote sign-out) must never inherit a stale
  // workspace or have the previous learner's data uploaded to their profile.
  for (const next of ['other', undefined]) {
    const switched = harness('learner')
    await switched.api.restore()
    switched.learning.dirty = true
    switched.setUid(next)
    assert.equal(switched.learning.address, '')
    assert.equal(switched.counts().reloads, 1)
    await switched.window.accountSync.flush()
    assert.equal(switched.saves.length, 0)
  }
  const duringLoad = harness('learner')
  duringLoad.changeOnLoad('other')
  await assert.rejects(duringLoad.api.restore(), { name: 'WorkspaceLoadError' })
  assert.equal(duringLoad.learning.address, '')
  assert.equal(duringLoad.saves.length, 0)
  console.log('Auth session: restore, sync-failure recovery, reconnect, explicit logout and account isolation passed')
}
main().catch(e => { console.error(e); process.exitCode = 1 })
