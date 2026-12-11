import assert from 'node:assert/strict'
import fs from 'node:fs'
import {driverTrackCareer,compareDriversOnSharedRaces} from './src/driverCareer.ts'
import {summarizeDriver} from './src/driverIntelligence.ts'
import {canEditTeamMember,canGrantTeamRole} from './src/cloud/team.ts'
const u='11111111-1111-4111-8111-111111111111'
const v='22222222-2222-4222-8222-222222222222'
const lap=(id,t,time)=>({id,kart:'7',receivedAt:t,durationMs:time})
const race={raceId:'race-1',raceName:'Endurance Palmela',track:'Palmela · traçado A',teamName:'VERTIS PRO',sessionId:'race',kart:'7',origin:'local',turns:[
 {driver:'Diogo',accountId:u,startedAt:100000,endedAt:350000},
 {driver:'Sérgio',accountId:v,startedAt:350001,endedAt:640000}
],laps:[...Array.from({length:6},(_,i)=>lap('a-'+i,110000+i*30000,65000+i*50)),...Array.from({length:6},(_,i)=>lap('b-'+i,360000+i*40000,67000+i*60))]}
const other={raceId:'race-2',raceName:'Alcanede',track:'Alcanede · traçado principal',teamName:'VERTIS PRO',sessionId:'race',kart:'7',origin:'local',turns:[{driver:'Diogo',accountId:u,startedAt:700000,endedAt:950000}],laps:Array.from({length:6},(_,i)=>lap('c-'+i,710000+i*30000,48000+i*70))}
const noTrack={raceId:'race-3',raceName:'Prova sem pista',track:'',teamName:'',sessionId:'race',kart:'7',origin:'local',turns:[{driver:'Diogo',accountId:u,startedAt:1000000,endedAt:1200000}],laps:[lap('unknown',1040000,44000)]}
const sources=[race,other,noTrack]
const career=driverTrackCareer(u,sources)
assert.equal(career.length,2,'Only identified tracks receive per-track records')
assert.equal(career[0].summary.verifiedLaps,6)
assert.ok(career.some(t=>t.label.startsWith('Palmela')))
const totals=summarizeDriver(u,sources)
assert.equal(totals.bestLapMs,null,'Across different tracks, global best laps are meaningless')
assert.equal(totals.raceCount,3)
const compare=compareDriversOnSharedRaces(u,v,sources)
assert.equal(compare.length,1,'Only a shared race on the same recorded track can be compared')
assert.ok(compare[0].canCompare)
assert.ok(compare[0].differenceMs<0,'Faster first pilot has a negative median delta')
assert.equal(compareDriversOnSharedRaces(u,'99999999-9999-4999-8999-999999999999',sources).length,0)
assert.equal(canGrantTeamRole('manager','manager'),false)
assert.equal(canGrantTeamRole('manager','pilot'),true)
assert.equal(canEditTeamMember('manager','owner','role'),false)
assert.equal(canEditTeamMember('manager','manager','remove'),false)
assert.equal(canEditTeamMember('owner','manager','remove'),true)
assert.equal(canEditTeamMember('viewer','viewer','nickname',true),true)
assert.equal(canEditTeamMember('viewer','pilot','nickname',false),false)
const hub=fs.readFileSync('src/cloud/TeamHub.tsx','utf8')
const management=hub.split('return <section className="pm36TeamManager pm45TeamManager"')[1]
assert.ok(management,'Dedicated team management must exist')
assert.ok(!management.includes('pm45ScopeCreate'),'Creating teams must remain outside team management')
assert.ok(!management.includes('pm45ScopeTrigger'),'The team chooser must remain outside team management')
for(const marker of ['onTransferOwner','onUpdateMember','onUpdateIdentity','nickname','pm45TeamTabs','listTeamAudit','onOpenInvite'])assert.ok(hub.includes(marker),marker)
const driver=fs.readFileSync('src/DriverIntelligencePanel.tsx','utf8')
for(const marker of ['Perfil de carreira','Desempenho por pista','Evolução de ritmo','Comparar pilotos','VOLTAS VERIFICADAS'])assert.ok(driver.includes(marker),marker)
assert.ok(!driver.includes('MELHOR VOLTA</span><strong>{formatDrivingLap(summary.bestLapMs)}'),'No global best lap metric')
const sql=fs.readFileSync('supabase/008_pitmaster_team_operations.sql','utf8')
for(const marker of ['pitmaster_manage_member','pitmaster_transfer_owner','pitmaster_update_team_identity','pitmaster_team_audit','SECURITY DEFINER','pm_one_team_owner'])assert.ok(sql.includes(marker),marker)
const app=fs.readFileSync('src/main.tsx','utf8')
assert.ok(/BETA \/ 0\.(45|46|47|48|49)/.test(app))
assert.ok(app.includes('onUpdateMember={doUpdateTeamMember}'))
assert.ok(app.includes('pitmaster-v045.css'))
console.log('Pitmaster V0.45: career by track, conditional driver comparison, team permissions and UI contracts OK')
