import assert from 'node:assert/strict'
import {validateBackup} from './src/localBackup.ts'
assert.throws(()=>validateBackup(null))
assert.throws(()=>validateBackup({format:'anything',version:1,storage:{},archives:[]}))
assert.throws(()=>validateBackup({format:'pitmaster-local-backup',version:1,storage:{userToken:'hello'},archives:[]}))
assert.throws(()=>validateBackup({format:'pitmaster-local-backup',version:1,storage:{'pitmaster-races-v1':'{}'},archives:[{key:'invalid',raceId:'race',sessionId:'session',lapHistory:[],passages:[],samples:[]}]}))
assert.equal(validateBackup({format:'pitmaster-local-backup',version:1,createdAt:'2026',storage:{'pitmaster-races-v1':'{}'},archives:[]}).version,1)
console.log('full backup validation passed')
