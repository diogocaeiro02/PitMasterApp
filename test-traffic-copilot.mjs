import assert from 'node:assert/strict'
import {buildCopilot} from './src/copilot.ts'
import {EMPTY_RULES} from './src/strategy.ts'
const base={mode:'live',timingFresh:true,liveAgeMs:1000,hasKart:true,phase:'race',
 rules:{...EMPTY_RULES,raceMinutes:180,minStintMinutes:20,maxStintMinutes:45,minPitStops:3,minPitSeconds:181.104},
 activeDriver:'Ana',elapsedMs:30*60_000,lapMs:60_000,raceRemainingMs:45*60_000,
 completedPits:1,pitActive:false,pitElapsedMs:null,waitingForDriver:false,
 driverNames:['Ana','Bruno'],turns:[{driver:'Ana',startedAt:0}],plannedNextDriver:'Bruno',now:30*60_000,
 penalties:0,warnings:0,pace:null,projection:null,selectedKart:'7',traffic:{state:'suspected',confidence:'moderada',headline:'Possível pelotão',explanation:'Dois karts lentos à frente',aheadKarts:['12','13'],paceLossMs:1600,estimatedLossTwoLapsMs:3200,sampleOwn:8,samplePeers:4}}
assert.match(buildCopilot(base).action.title,/pelotão lento/)
assert.equal(buildCopilot({...base,timingFresh:false}).action.kind,'timing')
assert.doesNotMatch(buildCopilot({...base,rules:{...base.rules,minPitStops:null}}).action.title,/pelotão lento/)
assert.doesNotMatch(buildCopilot({...base,traffic:{...base.traffic,confidence:'baixa'}}).action.title,/pelotão lento/)
assert.doesNotMatch(buildCopilot({...base,elapsedMs:44.5*60_000}).action.title,/pelotão lento/)
assert.doesNotMatch(buildCopilot({...base,traffic:{...base.traffic,estimatedLossTwoLapsMs:900}}).action.title,/pelotão lento/)
assert.equal(buildCopilot({...base,phase:'qualifying'}).action.title,'Fase sem estratégia de pits')
console.log('traffic / Copilot safe decision tests passed')
