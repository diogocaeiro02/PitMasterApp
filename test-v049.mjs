import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const ts=require('typescript')
import {projectRaceStints,proposedDriver,pitCountAdvanced,shouldAutoStartTurn,stopOpenTurnsAtFinish,finishStorageKey,parseFinishAt} from './src/autoStints.ts'
import {availableClasses,assignClassFromStandings,restoreAddons,addonsKey,categoryRank} from './src/raceAddons.ts'
import {apexCommands} from './src/apexProtocol.ts'

const rules={raceMinutes:120,minStintMinutes:15,maxStintMinutes:40,minTeamStints:3,minDriverStints:1,minPitStops:2,minPitSeconds:90,maxDriverMinutes:null}
const plan=[{id:'a',driver:'Ana',minutes:39,pitSeconds:90},{id:'b',driver:'Bruno',minutes:39,pitSeconds:90},{id:'c',driver:'Ana',minutes:39}]
const base={plan,rules,timeLeftSeconds:100*60,finished:false}
const timeline=projectRaceStints(base)
assert.equal(timeline.length,3)
assert.deepEqual(timeline.map(s=>s.status),['current-estimate','future','future'])
assert.equal(projectRaceStints({...base,finished:true,timeLeftSeconds:null}).at(-1)?.status,'completed-estimate','Final result must retain auto timeline after the feed hides its countdown')
assert.deepEqual(projectRaceStints({...base,timeLeftSeconds:null}).map(s=>s.status),['future','future','future'],'Do not claim active stint without time evidence')
assert.equal(projectRaceStints({...base,rules:{...rules,raceMinutes:null}}).length,0)
assert.equal(proposedDriver(plan,['Ana','Bruno'],1).name,'Bruno')
assert.equal(proposedDriver([],['Ana','Bruno'],1).source,'unconfirmed')
assert.equal(proposedDriver([],['Ana'],1).source,'sole-driver')
assert.equal(pitCountAdvanced(0,1),true)
assert.equal(pitCountAdvanced(0,2),false,'Do not reconstruct two unobserved pit crossings as one confirmed change')
assert.equal(pitCountAdvanced(null,1),false)
const active=[{driver:'Ana',startedAt:1700000000000},{driver:'Bruno',startedAt:1700000100000,endedAt:1700000250000}]
const stopped=stopOpenTurnsAtFinish(active,1700000200000)
assert.equal(stopped[0].endedAt,1700000200000)
assert.equal(stopped[1].endedAt,1700000250000)
assert.equal(active[0].endedAt,undefined,'Ending a race must not mutate historic references')
assert.equal(shouldAutoStartTurn({isLive:true,finished:false,fresh:true,racePhase:'race',hasKart:true,turns:[],pitActive:false}),true)
assert.equal(shouldAutoStartTurn({isLive:true,finished:true,fresh:true,racePhase:'race',hasKart:true,turns:[],pitActive:false}),false)
assert.notEqual(finishStorageKey('race1','sess1','apex36'),finishStorageKey('race1','sess2','apex36'))
assert.equal(parseFinishAt('1700000000000'),1700000000000)
assert.equal(parseFinishAt('hello'),null)
// The captured Apex sequence has an explicit light-finish signal followed by
// the chequered event. Countdown zero and network silence are not substitutes.
const compiledApex=ts.transpileModule(fs.readFileSync('src/apex.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
const mockMod={exports:{}}
const moduleDeps=id=>{
  if(id.includes('apexProtocol'))return {apexCommands}
  if(id.includes('raceControl'))return {parseRaceControl:()=>[]}
  if(id.includes('pace'))return {parseLapTime:()=>null,isPlausibleLapMs:()=>false}
  if(id.includes('timing/types'))return {emptyTiming:{racers:[],title:'',session:'',track:'',passages:[],lapHistory:[],counter:'',raceControl:[]}}
  return {passageNeighbors:()=>null}
}
new Function('require','exports','module',compiledApex)(moduleDeps,mockMod.exports,mockMod)
const apex=new mockMod.exports.ApexParser()
assert.equal(apex.apply('init|r| title2||Sessie 36 dyn1|countdown|0',1000).meta.isFinished,false)
assert.equal(apex.apply('light|lf|',2000).meta.isFinished,false,'Finish light alone should not close a racing session')
assert.equal(apex.apply('com||<p><span data-flag="chequered"></span>Finish</p>',2100).meta.isFinished,true,'Apex chequered after finish signal closes the stint')
assert.equal(apex.apply('init|r| title2||Sessie 37',2200).meta.isFinished,false,'New official session must reset finished status')

const addons=restoreAddons(null,'r1','s1')
assert.deepEqual(availableClasses(addons),['PRO','AM'])
assert.deepEqual(availableClasses({...addons,classes:['Pro','AM','MASTERS']}),['Pro','AM','MASTERS'],'Pre-existing category casing remains selectable')
let assigned=assignClassFromStandings(addons,'15','PRO')
assert.equal(assigned.kartClasses['15'],'PRO')
assert.ok(assigned.classes.includes('PRO'))
assigned=assignClassFromStandings(assigned,'27','AM')
assigned=assignClassFromStandings(assigned,'15','AM')
assert.equal(assigned.kartClasses['15'],'AM','Reassignment should replace previous category')
assert.deepEqual(categoryRank([{kart:'15',position:2},{kart:'27',position:3},{kart:'50',position:1}], '15', assigned.kartClasses),{category:'AM',rank:1,total:2})
const removed=assignClassFromStandings(assigned,'15','')
assert.equal(removed.kartClasses['15'],undefined,'Reset should unassign')
assert.equal(assignClassFromStandings(assigned,'50','MASTERS'),assigned,'Undeclared custom names should not be created silently')
assert.equal(restoreAddons(JSON.stringify(assigned),'r1','s1').kartClasses['27'],'AM')
assert.deepEqual(restoreAddons(JSON.stringify(assigned),'r1','s2').kartClasses,{},'Assignments isolated per session')
assert.notEqual(addonsKey('r1','s1'),addonsKey('r1','s2'))

const panel=fs.readFileSync('src/RankingPanel.tsx','utf8')
const app=fs.readFileSync('src/main.tsx','utf8')
const cockpit=fs.readFileSync('src/RaceControlDesktop.tsx','utf8')
const workspace=fs.readFileSync('src/raceWorkspace.ts','utf8')
// Regression: the UI must share the same DriverData/DriverTurn type as persistence.
// A duplicate Turn type without `source` caused Vercel TS2339 in V0.49.0.
assert.match(app,/import \{ restoreWorkspace, newWorkspace, type DriverData \} from '\.\/raceWorkspace'/)
assert.doesNotMatch(app,/type Turn =/)
assert.match(workspace,/source\?: 'manual'\|'live'\|'estimated'/)
assert.match(app,/shownTurn\?\.source==='estimated'/)
const css=fs.readFileSync('src/pitmaster-v049.css','utf8')
assert.match(panel,/className="rankingCategoryCell"/)
assert.match(panel,/Categoria do kart/)
assert.match(panel,/onAssignCategory\(kart,event\.target\.value\)/)
assert.match(panel,/<th>CATEGORIA<\/th>/)
assert.match(panel,/onManageCategories/)
assert.match(app,/assignClassFromStandings\(current,kart,category\)/)
assert.ok(!app.includes("typeof count!=='number'||typeof mine?.inPit!=='boolean'"),'Apex often has pit count but no boolean inPit; should not silently block estimated splits')
assert.match(app,/canEditActiveRace&&mode!=='sim'&&mode!=='demo'/)
assert.match(cockpit,/PROVA TERMINADA/)
assert.match(cockpit,/disabled=\{!p.canReopenRace\}/)
assert.match(cockpit,/p\.autoTimeline\.map\(/)
assert.match(css,/\.rankingCategorySelect\.isAssigned/)
for(const filename of ['src/main.tsx','src/RankingPanel.tsx','src/RaceControlDesktop.tsx','src/PersistentStintBar.tsx','src/autoStints.ts','src/raceAddons.ts']){
  const file=fs.readFileSync(filename,'utf8')
  const result=ts.transpileModule(file,{fileName:filename,reportDiagnostics:true,compilerOptions:{jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}})
  const errors=(result.diagnostics||[]).filter(d=>d.category===ts.DiagnosticCategory.Error)
  assert.deepEqual(errors.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],`TypeScript syntax: ${filename}`)
}
console.log('PITMASTER V0.49 — stint lifecycle, simulated timeline, category selector, persistence, permission and TS syntax OK')
