import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {passageNeighbors} from './src/trackProximity.ts'
import {emptyTiming} from './src/timing/types.ts'
import {validateTrack} from './src/cloud/tracks.ts'
import {pilotAvatarPath} from './src/cloud/avatar.ts'

const source=name=>readFileSync('src/'+name,'utf8')
const ts=createRequire(import.meta.url)('/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript/lib/typescript.js')
const current=200000
const state={...emptyTiming,passages:[
 {id:'a',kart:'10',name:'Rival à frente',marker:'META',receivedAt:current-4000,lap:52},
 {id:'b',kart:'7',name:'Nossa equipa',marker:'META',receivedAt:current,lap:52},
 {id:'c',kart:'12',name:'Rival atrás',marker:'META',receivedAt:current+2400,lap:52},
 {id:'far',kart:'19',name:'De outra volta',marker:'META',receivedAt:current-60000,lap:51},
 {id:'wrong',kart:'15',name:'Outro sector',marker:'S1',receivedAt:current-200,lap:52},
 ]}
const result=passageNeighbors(state,'7',current+1000)
assert.equal(result?.ahead?.kart,'10')
assert.equal(result?.ahead?.seconds,4)
assert.equal(result?.behind?.kart,'12')
assert.equal(result?.behind?.seconds,2.4)
assert.equal(passageNeighbors(emptyTiming,'7',current),null)
assert.equal(passageNeighbors(state,'7',current+190000),null)
const track=validateTrack({name:'  Kartódromo   de Teste ',layout_name:'Principal',location:'Lisboa',provider:'apex',source_url:'wss://example.test/timing',notes:''})
assert.equal(track.name,'Kartódromo de Teste')
assert.throws(()=>validateTrack({...track,source_url:'http://example.test'}),/HTTPS\/WSS/)
assert.throws(()=>validateTrack({...track,source_url:'https://admin:secret@example.test'}),/HTTPS\/WSS/)
assert.equal(pilotAvatarPath('c701fb07-1f9d-4f88-bc77-ab94033ea8fa','jpg'),'c701fb07-1f9d-4f88-bc77-ab94033ea8fa/avatar.jpg')
const main=source('main.tsx'),desktop=source('RaceControlDesktop.tsx'),setup=source('RaceSetup.tsx'),shared=source('cloud/snapshot.ts'),hub=source('cloud/TeamHub.tsx'),image=source('cloud/image.ts')
for(const needle of ['pm38ProximityGrid','À TUA FRENTE','ATRÁS DE TI','Intervalo estimado','Ritmo recente','pm38NeighborDetail'])assert.ok(desktop.includes(needle),`Missing proximity ${needle}`)
assert.ok(!desktop.includes('Rivais na classificação'))
for(const needle of ['proximity={proximity}','paceAhead=','paceBehind=','isAdmin={isAdmin}','view === \'tracks\'','listTracks','driverAccounts:drivers.accountLinks','pitmaster-v038.css'])assert.ok(main.includes(needle),`Main: ${needle}`)
for(const needle of ['PISTA GUARDADA','tracks.map','Conta Pitmaster','onLinkDriver'])assert.ok(setup.includes(needle),`Race setup: ${needle}`)
assert.ok(shared.includes('driverAccounts?:Record<string,string>'))
assert.ok(hub.includes('pm38TeamHeader'))
assert.ok(source('MobilePitWall.tsx').includes('pm38MobileContext'),'Mobile track neighbors must be accessible')
assert.ok(image.includes("encode(canvas,'image/jpeg'"),'Safari JPEG fallback required')
assert.ok(image.includes("encode(canvas,'image/png'"),'Safari PNG fallback required')
for(const filename of ['src/main.tsx','src/TrackLibrary.tsx','src/cloud/tracks.ts','src/cloud/image.ts','src/RaceControlDesktop.tsx','src/RaceSetup.tsx','src/cloud/TeamHub.tsx','src/cloud/TeamLineup.tsx','src/cloud/avatar.ts','src/cloud/team.ts','src/cloud/AuthShell.tsx']){
 const code=readFileSync(filename,'utf8')
 const file=ts.createSourceFile(filename,code,ts.ScriptTarget.Latest,true,filename.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS)
 assert.equal(file.parseDiagnostics.length,0,filename+' contains invalid TS/TSX '+file.parseDiagnostics.map(x=>ts.flattenDiagnosticMessageText(x.messageText,' ')).join(';'))
}
assert.match(source('pitmaster-v038.css'),/pm38ProximityGrid/)
assert.match(source('pitmaster-v038.css'),/pm38TeamHeader/)
assert.ok(Number(JSON.parse(readFileSync('package.json','utf8')).version.split('.')[1])>=38,'v0.38 regression must remain available')
console.log('Pitmaster V0.38: proximidade por passagem, biblioteca de pistas, associação piloto-conta, uploads Safari, layout e TSX OK')
