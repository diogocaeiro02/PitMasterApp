import assert from 'node:assert/strict'
import {closestRacers} from './src/raceControlFocus.ts'
const racers=Array.from({length:27},(_,index)=>({kart:String(index+1)}))
assert.deepEqual(closestRacers(racers,'10').map(r=>r.kart),['8','9','10','11','12'])
assert.deepEqual(closestRacers(racers,'1').map(r=>r.kart),['1','2','3'])
assert.deepEqual(closestRacers(racers,'27').map(r=>r.kart),['25','26','27'])
assert.equal(closestRacers(racers,'missing').length,8)
assert.equal(closestRacers([],'' ).length,0)
console.log('race control table focus tests passed')
