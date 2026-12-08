import {strict as assert} from 'node:assert'
import {makeSessionOps,restoreSessionOps,sessionOpsKey} from './src/sessionOps.ts'
const a=makeSessionOps('race','session-A',[{driver:'A',startedAt:100}],[],[{id:'1',driver:'A',minutes:30}])
assert.deepEqual(restoreSessionOps(JSON.stringify(a),'race','session-A'),a)
assert.equal(restoreSessionOps(JSON.stringify(a),'race','session-B'),null)
assert.equal(restoreSessionOps('not json','race','session-A'),null)
assert.notEqual(sessionOpsKey('race','session-A'),sessionOpsKey('race','session-B'))
const rules={raceMinutes:30,minPitStops:0,minStintMinutes:null,maxStintMinutes:null,minTeamStints:null,minDriverStints:null,minPitSeconds:null,maxDriverMinutes:null}
const withRules=makeSessionOps('race','session-A',[],[],[],rules)
assert.equal(restoreSessionOps(JSON.stringify(withRules),'race','session-A')?.rules?.raceMinutes,30)
assert.equal(restoreSessionOps(JSON.stringify(withRules),'race','session-B'),null)
assert.equal(restoreSessionOps(JSON.stringify({...withRules,rules:{...rules,minPitStops:-8}}),'race','session-A')?.rules?.minPitStops,null)
console.log('independent session operations and rules tests passed')
