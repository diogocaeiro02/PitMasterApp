import assert from 'node:assert/strict'
import {analyzeTraffic} from './src/traffic.ts'
const base=1_900_000_000_000
const lap=(kart,i,ms)=>({id:`${kart}-${i}`,kart,lap:i,durationMs:ms,receivedAt:base+i*50_000,sectors:[null,null,null]})
const own=[50_000,50_100,49_900,50_000,51_500,51_700,51_600].map((ms,i)=>lap('7',i+1,ms))
const peer=(kart)=>[50_200,50_100,50_100,50_200,50_150,50_200,50_200].map((ms,i)=>lap(kart,i+1,ms))
const slow=(kart)=>[51_800,51_900,52_000,52_000,52_000,51_900,52_100].map((ms,i)=>lap(kart,i+1,ms))
const passes=[{id:'a',kart:'7',name:'Our',marker:'META',lap:7,receivedAt:base+350_000},...['3','5'].map((kart,i)=>({id:kart,kart,name:kart,marker:'META',lap:7,receivedAt:base+348_000-i*1_000}))]
const laps=[...own,...peer('2'),...peer('4'),...peer('8'),...slow('3'),...slow('5')]
const t=analyzeTraffic({laps,passages:passes,kart:'7',now:base+351_000})
assert.equal(t.state,'suspected');assert.equal(t.confidence,'moderada');assert.ok(t.estimatedLossTwoLapsMs>0)
assert.equal(analyzeTraffic({laps:own,passages:[],kart:'7',now:base+350_000}).state,'clear')
assert.equal(analyzeTraffic({laps:[],passages:[],kart:'7',now:base+350_000}).state,'insufficient')
assert.equal(analyzeTraffic({laps,passages:[],kart:'7',now:base+351_000}).state,'clear')
const allSlow=laps.map(l=>({...l,durationMs:l.kart==='7'?l.durationMs:l.durationMs+(l.lap>=5?1600:0)}))
assert.equal(analyzeTraffic({laps:allSlow,passages:passes,kart:'7',now:base+351_000}).state,'approaching')
console.log('traffic tests passed')
