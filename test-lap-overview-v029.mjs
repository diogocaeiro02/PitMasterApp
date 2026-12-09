import assert from 'node:assert/strict'
import {lapOverview} from './src/lapOverview.ts'
const r=(kart,bestLap)=>({kart,bestLap})
const lap=(kart,durationMs,receivedAt)=>({kart,durationMs,receivedAt})
const all=[lap('12',65000,1000),lap('12',64000,2500),lap('12',63000,3500),lap('23',62500,2400)]
assert.deepEqual(lapOverview([r('12','1:03.200'),r('23','1:02.500')],all,'12',2000),{
 raceBest:'1:02.500',teamBest:'1:03.000',stintBest:'1:03.000',stintLast:'1:03.000',stintLaps:2
})
assert.equal(lapOverview([r('12','1:04.500')],all,'12',null).stintBest,null)
assert.equal(lapOverview([],[], '',null).raceBest,null)
console.log('OK: tempo de prova/equipa/stint e dados em falta')
