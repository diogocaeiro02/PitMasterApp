import assert from 'node:assert/strict'
import {mergeArchivedSession} from './src/sessionArchive.ts'
const lap=(id)=>({id,kart:'7',lap:1,durationMs:60000,receivedAt:2,sectors:[null,null,null]})
const payload={raceId:'race1',raceName:'Verstappen Boraaa',sessionId:'q1',sessionName:'Qualificação',track:'Palmela',source:'live',selectedKart:'7',teamName:'Verstappen Boraaa',at:10,isFinished:false,timing:{racers:[{kart:'7',position:1,laps:1}],lapHistory:[lap('one')],raceControl:[]},turns:[],pits:[]}
const one=mergeArchivedSession(null,payload)
assert.equal(one.lapHistory.length,1);assert.equal(one.key,'race1:q1')
const two=mergeArchivedSession(one,{...payload,at:20,isFinished:true,timing:{...payload.timing,lapHistory:[lap('one'),lap('two')]}})
assert.equal(two.lapHistory.length,2);assert.equal(two.finishedAt,20)
const other=mergeArchivedSession(null,{...payload,sessionId:'race',sessionName:'Corrida',at:30})
assert.notEqual(other.key,two.key)
console.log('archive tests passed')
