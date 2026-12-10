import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {compareStrategyImpact, protectRecordedStints, applyStrategyQuickChange} from './src/strategyIntelligence.ts'
import {validateStrategy} from './src/strategy.ts'

const rules={raceMinutes:100,minStintMinutes:10,maxStintMinutes:55,minTeamStints:2,minDriverStints:1,minPitStops:1,minPitSeconds:60,maxDriverMinutes:80}
const B={rules,plan:[{id:'p1',driver:'Ana',minutes:45,pitSeconds:60},{id:'p2',driver:'Beto',minutes:54}]}
const now=1_000_000
const first={driver:'Ana',startedAt:now-50*60000,endedAt:now-10*60000}
const active={driver:'Beto',startedAt:now-9*60000}
const pits=[{id:'pit-1',enteredAt:first.endedAt,exitedAt:first.endedAt+60000,source:'manual'}]

// 1. a scenario cannot edit the real, confirmed first stint or the active driver / time.
const changed={...B,plan:[{id:'wrong',driver:'Outro',minutes:300,pitSeconds:15},{id:'other',driver:'Outro',minutes:300}, {id:'p3',driver:'Ana',minutes:15}]}
const protectedPlan=protectRecordedStints(B,changed,[first,active])
assert.equal(protectedPlan.plan[0].driver,'Ana')
assert.equal(protectedPlan.plan[0].minutes,40)
assert.equal(protectedPlan.plan[0].pitSeconds,60)
assert.equal(protectedPlan.plan[1].driver,'Beto')
assert.equal(protectedPlan.plan[1].minutes,54)
assert.equal(protectedPlan.plan[2].driver,'Ana')

// 2. unmodified proposals must never show an actionable delta.
const neutral=compareStrategyImpact({baseline:B,candidate:B,drivers:['Ana','Beto'],turns:[first,active],pits,now})
assert.equal(neutral.changed,false)
assert.equal(neutral.canApply,false)
assert.equal(neutral.completedPits,1)
assert.equal(neutral.protectedStints,2)
assert.equal(neutral.nextDriver,null)
assert.equal(neutral.pilotImpacts.find(x=>x.name==='Ana')?.beforeMinutes,40)

// 3. new, unprotected future stints may be previewed, never mutate the original plan.
const candidate={...B,plan:[...B.plan,{id:'p3',driver:'Ana',minutes:15}]}
const impact=compareStrategyImpact({baseline:B,candidate,drivers:['Ana','Beto'],turns:[first,active],pits,now})
assert.equal(impact.changed,true)
assert.equal(impact.nextDriver,'Ana')
assert.equal(impact.nextStintMinutes,15)
assert.equal(impact.afterPits,2)
assert.equal(impact.pitDelta,1)
assert.ok(impact.afterTotalMinutes>neutral.afterTotalMinutes)
assert.ok(impact.newViolations.length>0,'overrunning the race must require explicit correction')
assert.equal(impact.canApply,false,'a newly invalid scenario must not be applied')
assert.equal(B.plan.length,2,'preview must be immutable')

// 4. shortcuts modify draft only, and respect live protected stints.
const longB={...B,plan:[...B.plan,{id:'p3',driver:'Ana',minutes:20},{id:'p4',driver:'Beto',minutes:20}]}
const plus=applyStrategyQuickChange(longB,[first,active],['Ana','Beto'],'pit-plus-30')
assert.equal(plus?.strategy.plan[2].pitSeconds,90)
assert.equal(longB.plan[2].pitSeconds,undefined)
assert.equal(plus?.strategy.plan[0].pitSeconds,60)
const short=applyStrategyQuickChange(longB,[first,active],['Ana','Beto'],'stint-minus-5')
assert.equal(short?.strategy.plan[2].minutes,15)
assert.equal(short?.strategy.plan[1].minutes,54)
const swap=applyStrategyQuickChange(longB,[first,active],['Ana','Beto'],'next-driver')
assert.equal(swap?.strategy.plan[2].driver,'Beto')
assert.equal(swap?.strategy.plan[1].driver,'Beto')
assert.equal(applyStrategyQuickChange(B,[first,active],['Ana','Beto'],'pit-plus-30'),null)
assert.equal(applyStrategyQuickChange(longB,[first,active],['Ana'],'next-driver'),null)

// 4b. no edits can be committed once every stint is already confirmed.
const lastFinished={driver:'Beto',startedAt:now-9*60000,endedAt:now}
const afterFinish=compareStrategyImpact({baseline:B,candidate:{...B,rules:{...rules,maxDriverMinutes:100}},drivers:['Ana','Beto'],turns:[first,lastFinished],pits,now})
assert.equal(afterFinish.canApply,false,'the finished race must not be re-planned through a scenario')

// 5. rules omitted do not masquerade as confirmed regulation.
const emptyRules=Object.fromEntries(Object.keys(rules).map(k=>[k,null]))
const unknown=compareStrategyImpact({baseline:{...B,rules:emptyRules},candidate:{...candidate,rules:emptyRules},drivers:['Ana','Beto'],turns:[first,active],pits,now})
assert.ok(unknown.unknowns.includes('Duração total da prova não definida.'))
assert.equal(unknown.differenceToRaceMinutes,null)
assert.equal(validateStrategy(B,['Ana','Beto']).length,0)

// 6. evidence of new warnings is surfaced, not silently overridden.
const late={...B,plan:[{...B.plan[0]},{...B.plan[1],minutes:100}]}
const lateImpact=compareStrategyImpact({baseline:B,candidate:late,drivers:['Ana','Beto'],turns:[first],pits,now})
assert.ok(lateImpact.newViolations.some(t=>t.includes('máximo')||t.includes('cobre')))
assert.equal(lateImpact.canApply,false)

// 7. surface and CSS regression checks.
const main=readFileSync('src/main.tsx','utf8'),panel=readFileSync('src/StrategyPanel.tsx','utf8')
assert.ok(/BETA \/ 0\.(?:4[0-9]|[5-9][0-9])/.test(main))
assert.ok(main.includes("import './pitmaster-v040.css'"))
for(const needle of ['StrategyImpactPanel','compareStrategyImpact(','protectRecordedStints(','scenarioStale','Simular alterações','Aplicar cenário','Pit futura +30 s','Próximo stint −5 min','Trocar piloto seguinte']){
 assert.ok(panel.includes(needle),`Missing Strategy Intelligence integration: ${needle}`)
}
const ts=createRequire(import.meta.url)('/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript/lib/typescript.js')
for(const name of ['src/main.tsx','src/StrategyPanel.tsx','src/StrategyImpactPanel.tsx','src/strategyIntelligence.ts']){
 const code=readFileSync(name,'utf8')
 const file=ts.createSourceFile(name,code,ts.ScriptTarget.Latest,true,name.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS)
 assert.equal(file.parseDiagnostics.length,0,name+': '+file.parseDiagnostics.map(x=>ts.flattenDiagnosticMessageText(x.messageText,' ')).join(';'))
}
assert.ok(Number(JSON.parse(readFileSync('package.json','utf8')).version.split('.')[1])>=40)
console.log('V0.40: simulações, invariantes de histórico real, riscos, distribuição por piloto, UI e sintaxe TS OK')
