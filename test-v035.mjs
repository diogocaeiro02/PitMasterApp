import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {createRequire} from 'node:module'
import {reconcileCompletedStints,replanRemainingAfterPit} from './src/strategyLive.ts'
import {generatePlan,EMPTY_RULES,budgetMinutes} from './src/strategy.ts'
const require=createRequire(import.meta.url)
const ts=require('/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript/lib/typescript.js')
const src=n=>readFileSync('src/'+n,'utf8')
const rules={...EMPTY_RULES,raceMinutes:90,minStintMinutes:20,maxStintMinutes:40,minPitStops:2,minPitSeconds:180}
const first=generatePlan(rules,['A','B'])
assert.equal(first.error,null)
const at=1_000_000
const real=[{driver:'A',startedAt:at,endedAt:at+22*60_000}]
const pits=[{id:'p1',enteredAt:real[0].endedAt,exitedAt:real[0].endedAt+3*60_000,source:'live'}]
const reconciled=reconcileCompletedStints({rules,plan:first.plan},real,pits)
assert.equal(reconciled.plan[0].minutes,22,'A pit não planeada fecha stint aos 22 minutos')
assert.equal(reconciled.plan[0].pitSeconds,180,'Pit real substitui duração prevista')
assert.equal(reconciled.plan[0].driver,'A')
const recomputed=replanRemainingAfterPit({rules,plan:first.plan},real,pits,['A','B'])
assert.equal(recomputed.warning,null)
assert.equal(recomputed.strategy.plan[0].minutes,22,'Replaneamento preserva o histórico')
assert.equal(recomputed.strategy.plan[0].pitSeconds,180)
assert.ok(Math.abs(budgetMinutes(recomputed.strategy)-90)<0.1,'Plano futuro cobre o tempo residual incluindo pits')
const altered=[...recomputed.strategy.plan]
altered[0]={...altered[0],driver:'Piloto errado',minutes:100}
const after=reconcileCompletedStints({...recomputed.strategy,plan:altered},real,pits)
assert.equal(after.plan[0].driver,'A','Ações futuras não podem modificar eventos reais')
assert.equal(after.plan[0].minutes,22)
const invalid=replanRemainingAfterPit({rules:{...rules,raceMinutes:15},plan:first.plan},real,pits,['A','B'])
assert.ok(invalid.warning, 'As regras inviáveis devem produzir aviso em vez de tempos inventados')
const main=src('main.tsx'),copilot=src('CopilotPanel.tsx'),team=src('cloud/TeamHub.tsx'),hud=src('PersistentStintBar.tsx'),style=src('pitmaster-v035.css'),mobile=src('MobilePitWall.tsx')
assert.match(copilot,/createPortal\(<div className="copilotOverlay"/)
assert.match(copilot,/,document\.body\)}/)
assert.match(style,/body>\.copilotOverlay\{[^}]*z-index:8000/)
assert.match(main,/setToolsOpen\(open=>!open\)/)
assert.match(style,/\.app>\.pm29ToolsOverlay\{position:fixed!important/)
assert.match(style,/bottom:calc\(66px \+ env\(safe-area-inset-bottom/)
assert.match(style,/app\.app--race:not\(\.mobile-details-open\)>\.stintHud\{display:grid!important\}/)
assert.match(src('PersistentStintBar.tsx'),/stintHudMobileManage/)
assert.match(main,/setMobileDetails\(true\)/)
assert.match(style,/\.app \.extrasSetupEntry\{max-width:100%/)
assert.match(team,/if \(!managementOnly\)/)
assert.match(team,/if \(!managementOnly\) return/)
assert.match(main,/managementOnly userId=\{userId\}/)
assert.match(main,/Calendário<\/span>/)
assert.match(main,/newCompletedPit/)
assert.match(main,/pendingManualPitStartAt/)
assert.match(mobile,/VOLTA MAIS RÁPIDA \(PROVA\)/)
assert.match(mobile,/MELHOR VOLTA \(STINT\)/)
assert.match(src('pitmaster-v035.css'),/overflow-x:clip/)
assert.match(readFileSync('index.html','utf8'),/maximum-scale=1,user-scalable=no/)
// TypeScript parser check for every .ts/.tsx file, including JSX edited in this release.
const dirs=['src','src/cloud','src/timing','src/domain']
for(const dir of dirs){for(const name of readdirSync(dir).filter(n=>/\.tsx?$/.test(n))){
 const filename=dir+'/'+name
 const transformed=ts.transpileModule(readFileSync(filename,'utf8'),{fileName:filename,reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.ESNext,allowImportingTsExtensions:true}})
 const errors=(transformed.diagnostics||[]).filter(d=>d.category===ts.DiagnosticCategory.Error)
 assert.equal(errors.length,0,filename+' '+errors.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')).join(';'))
 assert.ok(transformed.outputText.length>10)
}}
console.log('V0.35: pits não planeados, bloqueio, replaneamento, Copilot portal, menus, perfil, calendário, mobile e sintaxe TSX — OK')
