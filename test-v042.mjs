import loadTypeScript from './test-support/typescript.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {emptyUniversalRace,planSession,editSession,activateSession,moveSession,deleteSession,restoreUniversalRace} from './src/domain/universalRace.ts'

const seed=emptyUniversalRace('r42')
// Adding a planned session must never activate it implicitly.
const qual=planSession(seed,'q','qualifying',1000)
assert.equal(qual.sessions.length,1)
assert.equal(qual.sessions[0].name,'Qualificação')
assert.equal(qual.activeSessionId,null)
assert.equal(qual.sessions[0].kind,'qualifying')
// It may be configured without switching the race context.
const timed=editSession(qual,'q',{name:'Qualificação 10 min',durationMinutes:10},1100)
assert.equal(timed.sessions[0].durationMinutes,10)
const assigned=editSession(timed,'q',{kart:'23'})
assert.equal(assigned.sessions[0].kart,'23')
assert.equal(timed.sessions[0].kart,'')
assert.equal(timed.activeSessionId,null)
assert.equal(qual.sessions[0].durationMinutes,null)
const active=activateSession(timed,'q',1200)
assert.equal(active.activeSessionId,'q')
// Adding another phase does not change the active session.
const withRace=planSession(active,'r','endurance',1300)
assert.equal(withRace.activeSessionId,'q')
assert.equal(withRace.sessions[1].name,'Endurance')
const secondQual=planSession(withRace,'q2','qualifying',1400)
assert.equal(secondQual.sessions[1].name,'Qualificação 2')
assert.equal(secondQual.activeSessionId,'q')
// Reordering edits sequence but never changes the live session.
const reordered=moveSession(secondQual,'r',-1,1500)
assert.deepEqual(reordered.sessions.map(s=>s.id),['q','r','q2'])
assert.equal(reordered.activeSessionId,'q')
assert.equal(secondQual.sessions[0].id,'q')
assert.equal(moveSession(reordered,'q',-1),reordered)
// Roundtrip includes configured per-session duration; old JSON lacking the field remains valid.
const stored=restoreUniversalRace(JSON.stringify(reordered),'r42')
assert.equal(stored.sessions.find(s=>s.id==='q')?.durationMinutes,10)
assert.equal(stored.activeSessionId,'q')
const legacy=JSON.parse(JSON.stringify(stored));delete legacy.sessions[0].durationMinutes
assert.equal(restoreUniversalRace(JSON.stringify(legacy),'r42').sessions[0].durationMinutes,null)
// Durations outside sensible bounds are not stored.
assert.equal(editSession(timed,'q',{durationMinutes:3000}).sessions[0].durationMinutes,null)
assert.equal(editSession(timed,'q',{durationMinutes:null}).sessions[0].durationMinutes,null)
// Deletion preserves active session if it isn't the target.
assert.equal(deleteSession(reordered,'q2').activeSessionId,'q')

const main=readFileSync('src/main.tsx','utf8'),setup=readFileSync('src/RaceSetup.tsx','utf8'),sessions=readFileSync('src/UniversalSessions.tsx','utf8'),qualification=readFileSync('src/QualificationPanel.tsx','utf8')
assert.ok(main.includes('BETA / 0.48'))
assert.ok(main.includes('planSession(prev,id,kind)'))
assert.ok(main.includes('activateUniversalSession('))
assert.ok(main.includes('if((mode===\'live\'||connected||pitVisits.length>0||drivers.turns.length>0)'))
assert.ok(!main.includes('onSessionSelect={selectUniversalSession}'))
assert.equal((main.match(/!insideRace&&<button type="button" className=\{view==='drivers'/g)||[]).length,1,'desktop Pilotos must appear only once')
assert.ok(main.includes('onGoRules={()=>openSetup(\'rules\')}'))
assert.ok(sessions.includes('onUpdate(session.id,{kart:e.target.value})'))
assert.ok(!main.includes("if(selectedSession && ['practice','qualifying','superqualifying'].includes(next.current))"),'Changing qualification tab must not rewrite a session kind')
for(const needle of ["{id:'sessions',label:'Sessões'", "step==='sessions'&&<UniversalSessions",'pm42SetupShortcuts','onActivate={onSessionActivate}', 'onRemove={onSessionRemove}'])assert.ok(setup.includes(needle),needle)
assert.ok(sessions.includes('onActivate(session.id)'))
assert.ok(sessions.includes('onMove(session.id,-1)'))
assert.ok(sessions.includes('onRemove(session.id)'))
assert.ok(sessions.includes('onUpdate(session.id,{kart:e.target.value})'))
assert.ok(!qualification.includes('qualificationOptions'),'Qualification should not have a second settings form')
assert.ok(qualification.includes('onConfigureSessions'))
assert.ok(qualification.includes('onSelectSession(item.id)'))
const ts = loadTypeScript
for(const name of ['main.tsx','RaceSetup.tsx','UniversalSessions.tsx','QualificationPanel.tsx','domain/universalRace.ts']) {
  const pathname=`src/${name}`,source=readFileSync(pathname,'utf8')
  const file=ts.createSourceFile(pathname,source,ts.ScriptTarget.Latest,true,name.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS)
  assert.equal(file.parseDiagnostics.length,0,pathname+': '+file.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')).join(';'))
}
assert.equal(JSON.parse(readFileSync('package.json','utf8')).version,'0.48.0')
console.log('V0.42: sessão ativa preservada, templates, duração, organização, navegação, Qualificação e sintaxe TS — PASS')
