import assert from 'node:assert/strict'
import fs from 'node:fs'
import {summarizeDriver,formatDrivingLap} from './src/driverIntelligence.ts'
import {driverTrackCareer} from './src/driverCareer.ts'
import {scopedDriverRaces,visibleDriverIds} from './src/driverSourceScope.ts'

const me='11111111-1111-4111-8111-111111111111'
const other='22222222-2222-4222-8222-222222222222'
const source={raceId:'race-fast',raceName:'Circuito rápido',track:'Pista 30 segundos · layout A',teamName:'EQUIPA',sessionId:'final',kart:'3',origin:'local',turns:[{driver:'A',accountId:me,startedAt:1_000_000,endedAt:2_000_000}],laps:[
 {id:'fast-30',kart:'3',durationMs:30_200,receivedAt:1_100_000},
 {id:'fast-31',kart:'3',durationMs:31_100,receivedAt:1_120_000},
 {id:'long-5m',kart:'3',durationMs:300_000,receivedAt:1_150_000},
 {id:'noise-9s',kart:'3',durationMs:9_000,receivedAt:1_200_000},
 {id:'bad-kart',kart:'7',durationMs:29_500,receivedAt:1_250_000},
 {id:'invalid',kart:'3',durationMs:Number.NaN,receivedAt:1_270_000}
]}
const result=summarizeDriver(me,[source])
assert.equal(result.completedStints,1)
assert.equal(result.verifiedLaps,3,'Track-agnostic limits must preserve real 30s and long laps')
assert.equal(result.bestLapMs,30_200)
assert.equal(formatDrivingLap(result.bestLapMs),'0:30.200')
assert.equal(driverTrackCareer(me,[source])[0].summary.bestLapMs,30_200)
const records=[{id:'private',team_id:null},{id:'a',team_id:'team-a'},{id:'b',team_id:'team-b'}]
assert.deepEqual(scopedDriverRaces(records,'personal').map(r=>r.id),['private'])
assert.deepEqual(scopedDriverRaces(records,'team-a').map(r=>r.id),['a'])
const memberships=[{user_id:me,team_id:'team-a'},{user_id:other,team_id:'team-a'},{user_id:other,team_id:'team-b'}]
assert.deepEqual([...visibleDriverIds(me,'personal',memberships)],[me],'Private pilot chooser must not include all teammates')
assert.deepEqual([...visibleDriverIds(me,'team-a',memberships)].sort(),[me,other].sort())
const app=fs.readFileSync('./src/main.tsx','utf8')
const panel=fs.readFileSync('./src/DriverIntelligencePanel.tsx','utf8')
const apex=fs.readFileSync('./src/apex.ts','utf8')
assert.ok(app.includes('BETA / 0.49'))
assert.ok(app.includes("import './pitmaster-v046.css'"))
assert.ok(panel.includes('scopedDriverRaces(shared,teamId)'))
assert.ok(panel.includes('visibleDriverIds(userId,selectedTeam,memberships)'))
assert.ok(apex.includes('const previousByKart=new Map'))
assert.ok(!apex.includes('this.state.passages=[]'),'A repeated grid must not clear passage history')
console.log('Pitmaster V0.46: 30s laps, per-team privacy, lifecycle consistency and release markers OK')
