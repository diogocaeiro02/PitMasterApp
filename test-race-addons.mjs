import {strict as assert} from 'node:assert'
import {freshAddons,addClass,assignClass,addPenalty,setPenaltyStatus,categoryRank,restoreAddons} from './src/raceAddons.ts'
let d=freshAddons('race','session')
d=addClass(addClass(d,'AM'),'PRO');d=assignClass(d,'7','AM');d=assignClass(d,'8','AM')
assert.deepEqual(categoryRank([{kart:'7',position:8},{kart:'8',position:3},{kart:'9',position:2}],'7',d.kartClasses),{category:'AM',rank:2,total:2})
assert.equal(assignClass(d,'7','UNKNOWN').kartClasses['7'],'AM')
d=addPenalty(d,{id:'p1',kart:'7',type:'next-pit',amount:15,note:'Tempo extra',issuedAt:100})
assert.equal(d.penalties[0].status,'pending')
d=setPenaltyStatus(d,'p1','served',120)
assert.equal(d.penalties[0].servedAt,120)
assert.equal(d.penalties[0].history.length,2)
assert.deepEqual(restoreAddons(JSON.stringify(d),'race','session'),d)
assert.equal(restoreAddons(JSON.stringify(d),'race','different').penalties.length,0)
console.log('classes and penalties tests passed')
