import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {emptyTiming} from './src/timing/types.ts'
import {passageNeighbors} from './src/trackProximity.ts'
import {pitTransition} from './src/pitAutomation.ts'
import {timingHealth,timingAgeLabel,FEED_STALE_AFTER_MS} from './src/timingHealth.ts'
import {raceReadiness} from './src/raceReadiness.ts'

const now=1_000_000
const pass=(kart,offset,lap=40,marker='META')=>({id:`${kart}-${offset}`,kart,name:`Kart #${kart}`,receivedAt:now+offset,lap,marker})
const base={...emptyTiming,passages:[pass('7',0),pass('19',-1200,38),pass('20',2500,41),pass('15',-3000,40),pass('16',2000,40),pass('21',-100,40,'S1')]}
const near=passageNeighbors(base,'7',now+3500)
assert.equal(near?.ahead?.kart,'15','lapped kart must NEVER be passed as direct ahead')
assert.equal(near?.behind?.kart,'16','car a lap ahead must NOT be treated as behind')
assert.equal(near?.comparableCount,2)
assert.equal(near?.ahead?.seconds,3)
assert.equal(near?.behind?.seconds,2)
assert.equal(passageNeighbors({...base,passages:[pass('7',0),pass('19',-1200,39)]},'7',now+1)?.ahead,null)
assert.equal(passageNeighbors({...base,passages:[pass('7',0,null),pass('19',-1200,null)]},'7',now+1)?.ahead,null)
assert.equal(passageNeighbors({...base,passages:[pass('7',0),pass('19',-1200,null)]},'7',now+1)?.ahead,null)
assert.equal(passageNeighbors({...base,passages:[pass('7',0)]},'7',now+181000),null)
assert.equal(passageNeighbors({...base,passages:[pass('7',0),pass('19',-1200,40),pass('19',-900,40)]},'7',now+1)?.ahead?.seconds,0.9)
assert.equal(passageNeighbors({...base,passages:[pass('7',0),pass('19',-1200,40,'S1')]},'7',now+1)?.ahead,null)
assert.equal(passageNeighbors({...base,passages:[pass('7',0),pass('19',-40000,40)]},'7',now+1)?.ahead,null)

assert.equal(timingHealth('live',true,now-30000,now,12).mayUseLivePosition,true)
assert.equal(timingHealth('live',true,now-FEED_STALE_AFTER_MS,now,12).fresh,true)
assert.equal(timingHealth('live',true,now-FEED_STALE_AFTER_MS-1,now,12).status,'stale')
assert.equal(timingHealth('live',true,null,now,12).status,'waiting')
assert.equal(timingHealth('live',false,now,now,12).status,'offline')
assert.equal(timingHealth('live',true,now,now,0).mayUseLivePosition,false)
assert.equal(timingHealth('sim',true,now,now,12).status,'simulation')
assert.equal(timingAgeLabel(null),'Sem pacote recebido')
assert.equal(timingAgeLabel(65000),'Último pacote há 1 min 05 s')

assert.equal(pitTransition({kart:'7',inPit:false,pitCount:2},{kart:'7',inPit:true,pitCount:2}),'enter')
assert.equal(pitTransition({kart:'7',inPit:true,pitCount:2},{kart:'7',inPit:false,pitCount:3}),'exit')
assert.equal(pitTransition({kart:'7',inPit:false,pitCount:3},{kart:'7',inPit:true,pitCount:1}),null,'reset counter cannot create false entry')
assert.equal(pitTransition({kart:'7',inPit:false,lastPassing:1234},{kart:'7',inPit:true,lastPassing:12}),null,'older snapshot cannot create pit')
assert.equal(pitTransition({kart:'7',inPit:false},{kart:'7',inPit:false}),null)
assert.equal(pitTransition({kart:'7',inPit:false},{kart:'8',inPit:true}),null)

const ready=raceReadiness({hasTrack:true,hasKart:true,hasDrivers:true,validRules:true,hasPlan:true,provider:'apex',hasTimingAddress:true,timingConnected:true,hasParticipants:true,hasKartInFeed:true})
assert.equal(ready.readyForLive,true)
assert.equal(ready.critical.length,0)
const incomplete=raceReadiness({hasTrack:true,hasKart:false,hasDrivers:false,validRules:false,hasPlan:false,provider:'manual',hasTimingAddress:false,timingConnected:false,hasParticipants:false,hasKartInFeed:false})
assert.equal(incomplete.readyForLive,false)
assert.ok(incomplete.critical.some(c=>c.id==='kart'))
assert.ok(incomplete.critical.some(c=>c.id==='timing-address'))
assert.ok(incomplete.critical.some(c=>c.id==='participants'))
assert.ok(incomplete.critical.some(c=>c.id==='our-kart'))
assert.ok(incomplete.missing.some(c=>c.id==='plan'&&!c.requiredForLive))

const source=name=>readFileSync('src/'+name,'utf8')
const main=source('main.tsx'), setup=source('RaceSetup.tsx'),mobile=source('MobilePitWall.tsx'),desktop=source('RaceControlDesktop.tsx')
for(const needle of ["mode==='live'&&!feedHealth.mayUseLivePosition?null",'if(!isOnline)lastPitObservation.current=null','if(mode!==\'live\'||!liveFresh','if(pits.active)return','pm39FeedAge','feedAgeMs={lastAge}','pitmaster-v039.css'])assert.ok(main.includes(needle),`Missing reliability guard: ${needle}`)
assert.ok(main.includes("if(openVisit.source==='manual')"),'A manual pit must require pilot confirmation on automatic exit')
assert.match(main,/BETA \/ 0\.(?:3[9]|[4-9][0-9])/)
assert.ok(setup.includes('raceReadiness('))
assert.ok(setup.includes('pm39Readiness'))
assert.ok(mobile.includes('pm39MobileFeedAge'))
assert.ok(desktop.includes('timingAgeLabel('))
assert.ok(desktop.includes("p.mode==='live'&&!p.liveFresh?'—'"))
assert.ok(source('StrategyPanel.tsx').includes('hora de receção'))
assert.match(source('pitmaster-v039.css'),/pm39FeedAge/)
const ts=createRequire(import.meta.url)('/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript/lib/typescript.js')
for(const name of ['main.tsx','RaceSetup.tsx','RaceControlDesktop.tsx','MobilePitWall.tsx','StrategyPanel.tsx','trackProximity.ts','pitAutomation.ts','timingHealth.ts','raceReadiness.ts']){
 const code=source(name),filename=`src/${name}`
 const file=ts.createSourceFile(filename,code,ts.ScriptTarget.Latest,true,name.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS)
 assert.equal(file.parseDiagnostics.length,0,filename+' parse error: '+file.parseDiagnostics.map(x=>ts.flattenDiagnosticMessageText(x.messageText,' ')).join(';'))
}
assert.ok(Number(JSON.parse(readFileSync('package.json','utf8')).version.split('.')[1])>=39)
console.log('V0.39: karts dobrados, leitura desatualizada, pit conservador, checklist, modos, interface e sintaxe TS OK')
