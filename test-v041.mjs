import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {summarizeDriver,driverIntelSourcesFromTeamRace,formatDrivingTime,formatDrivingLap} from './src/driverIntelligence.ts'
const u='c701fb07-1f9d-4f88-bc77-ab94033ea8fa', v='11111111-1111-4111-8111-111111111111'
const lap=(id,at,duration=65000)=>({id,kart:'7',durationMs:duration,receivedAt:at,sectors:[null,null,null]})
const base={raceId:'race1',raceName:'7H Palmela',track:'KIP Palmela',teamName:'VERTIS PRO',sessionId:'race',kart:'7',origin:'local',links:{Diogo:u}}
const first={...base,turns:[{driver:'Diogo',startedAt:100000,endedAt:400000,accountId:u},{driver:'Outro',startedAt:500000,endedAt:600000,accountId:v}],laps:[lap('1',120000,64000),lap('2',200000,62000),lap('3',250000,63000),lap('4',350000,61000),lap('5',380000,65000),lap('6',510000,60000)]}
const s=summarizeDriver(u,[first])
assert.equal(s.raceCount,1)
assert.equal(s.completedStints,1)
assert.equal(s.drivingMs,300000)
assert.equal(s.verifiedLaps,5)
assert.equal(s.bestLapMs,61000)
assert.equal(s.medianLapMs,63000)
assert.equal(s.consistencyMs,1000)
assert.equal(s.races[0].completed,1)
assert.equal(s.races[0].lapCount,5)
assert.equal(summarizeDriver(v,[first]).completedStints,1)
assert.equal(summarizeDriver(v,[first]).verifiedLaps,1)
// Cannot credit an account simply because its name is linked after the turn.
const old={...base,turns:[{driver:'Diogo',startedAt:800000,endedAt:900000}],laps:[]}
const oldSummary=summarizeDriver(u,[old]);assert.equal(oldSummary.completedStints,0);assert.equal(oldSummary.legacyUnconfirmed,1)
// Duplicate cloud copies must not inflate driving time or lap count.
const duplicate={...first,origin:'cloud',laps:[],sessionId:'current'}
assert.equal(summarizeDriver(u,[first,duplicate]).drivingMs,300000)
assert.equal(summarizeDriver(u,[duplicate,first]).verifiedLaps,5)
// Verified account ID outranks historical name-only snapshot.
assert.equal(summarizeDriver(u,[old,{...old,turns:[{driver:'Diogo',startedAt:800000,endedAt:900000,accountId:u}]}]).completedStints,1)
// Contradictory verified IDs are excluded instead of misattributed.
const conflict={...first,turns:[{driver:'Diogo',startedAt:100000,endedAt:400000,accountId:v}]}
assert.equal(summarizeDriver(u,[first,conflict]).completedStints,0)
// Unfinished turns do not count as completed time.
assert.equal(summarizeDriver(u,[{...base,turns:[{driver:'Diogo',startedAt:123000,accountId:u}],laps:[]}]).drivingMs,0)
// Multi-circuit metrics aren't mixed into a false overall fastest lap.
const second={...first,raceId:'race2',track:'Batalha',turns:[{driver:'Diogo',startedAt:600000,endedAt:800000,accountId:u}],laps:[lap('z',700000,43000)]}
const multi=summarizeDriver(u,[first,second]);assert.equal(multi.raceCount,2);assert.equal(multi.bestLapMs,null);assert.equal(multi.races.find(r=>r.raceId==='race2')?.bestLapMs,43000)
// Shared race sessions are read only as registered stints, never as planned strategy.
const team=driverIntelSourcesFromTeamRace({id:'team-123',meta:{name:'7H Alcanede',track:'Alcanede'},snapshot:{selectedKart:'7',drivers:{accountLinks:{Diogo:u},turns:[{driver:'Diogo',startedAt:100000,endedAt:200000,accountId:u}]},sessionStorageData:{'pitmaster-session-ops-v1-team-123--race':JSON.stringify({raceId:'team-123',sessionId:'race',turns:[{driver:'Diogo',startedAt:100000,endedAt:200000,accountId:u}]})}},updated_at:'2026-12-10T00:00:00Z'})
assert.equal(team.length,2)
assert.equal(summarizeDriver(u,team).completedStints,1)
assert.equal(formatDrivingTime(65000),'0h 01m')
assert.equal(formatDrivingLap(64987),'1:04.987')
const main=readFileSync('src/main.tsx','utf8')
for(const marker of ['BETA / 0.41','DriverIntelligencePanel','onOpenMember={openDriverIntelligence}','openDriverIntelligence(userId)','accountId:d.accountLinks[name]','src/pitmaster-v041.css'.replace('src/','')])assert.ok(main.includes(marker),marker)
// Verify TS and TSX parsing with installed TypeScript, even without npm dependencies.
const ts=createRequire(import.meta.url)('/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript/lib/typescript.js')
for(const path of ['src/main.tsx','src/DriverIntelligencePanel.tsx','src/cloud/TeamLineup.tsx','src/driverIntelligence.ts','src/strategy.ts','src/raceNavigation.ts']){
 const code=readFileSync(path,'utf8')
 const file=ts.createSourceFile(path,code,ts.ScriptTarget.Latest,true,path.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS)
 assert.equal(file.parseDiagnostics.length,0,`${path}: ${file.parseDiagnostics.map(d=>d.messageText).join('; ')}`)
}
assert.equal(JSON.parse(readFileSync('package.json','utf8')).version,'0.41.0')
console.log('Pitmaster V0.41 — 17 verificações de identidade, sessões, tempos, laps, cloud, interface e sintaxe passaram')
