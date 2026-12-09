import assert from 'node:assert/strict'
import {activateWorkspace,deactivateWorkspace} from './src/cloud/workspaceScope.ts'
class MemoryStorage {
  data=new Map()
  get length(){return this.data.size}
  key(i){return [...this.data.keys()][i]??null}
  getItem(key){return this.data.get(key)??null}
  setItem(key,value){this.data.set(key,String(value))}
  removeItem(key){this.data.delete(key)}
}
const a='11111111-1111-1111-1111-111111111111',b='22222222-2222-2222-2222-222222222222'
const storage=new MemoryStorage()
storage.setItem('pitmaster-races-v1','legacy-data')
assert.equal(activateWorkspace(storage,a),true)
assert.equal(storage.getItem('pitmaster-races-v1'),'legacy-data')
deactivateWorkspace(storage)
assert.equal(storage.getItem('pitmaster-races-v1'),null)
assert.equal(activateWorkspace(storage,b),false)
assert.equal(storage.getItem('pitmaster-races-v1'),null)
storage.setItem('pitmaster-races-v1','user-b')
deactivateWorkspace(storage)
activateWorkspace(storage,a)
assert.equal(storage.getItem('pitmaster-races-v1'),'legacy-data')
deactivateWorkspace(storage)
activateWorkspace(storage,b)
assert.equal(storage.getItem('pitmaster-races-v1'),'user-b')
console.log('OK: isolamento local por conta e migração de dados legados')
