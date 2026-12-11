import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {apexCommands,apexFeedLabel} from './src/apexProtocol.ts'

const require=createRequire(import.meta.url)
const ts=require('typescript')
// Regression fixture: WebSocket frames captured from Apex KIP Race 31.
const frames=JSON.parse(fs.readFileSync(new URL('./tests/fixtures/apex-race31.json',import.meta.url),'utf8'))
const commands=apexCommands(frames[0])
assert.ok(commands.length>=30,'The initial frame carries multiple protocol commands')
assert.ok(commands.some(c=>c.key==='grid'&&c.value.includes('<tbody>')))
assert.equal(commands.find(c=>c.key==='title2')?.value,'Race 31')
assert.equal(apexCommands('r5c6|ti|46.555 r5c7|ib|46.555 r5c8|in|4.220 r5c9|in|6 r5|*|46555|').length,5)
assert.equal(apexFeedLabel(true,true,0),'Ligado · classificação por identificar')
assert.equal(apexFeedLabel(true,true,12),'12 karts identificados')

// A small table-only DOMParser for the Node test environment: simulates the
// browser requiring a TABLE parent around the tbody fragment. This validates
// the actual ApexParser rather than merely inspecting a source string.
function element(attrs,html='',children=[]){return {
  getAttribute(key){return attrs[key]??null},
  textContent:html.replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').trim(),
  querySelectorAll(selector){assert.equal(selector,':scope > td');return children}
}}
function attrsFrom(text){const attrs={};for(const m of text.matchAll(/([\w-]+)="([^"]*)"/g))attrs[m[1]]=m[2];return attrs}
class FakeDOMParser{
  parseFromString(html){
    // In a browser the TR nodes of an isolated TBODY are discarded.
    if(!/^\s*<table(?:\s|>)/i.test(html))return {querySelector:()=>null,querySelectorAll:()=>[]}
    const rows=[]
    for(const tr of html.matchAll(/<tr\b([^>]*)>([\s\S]*?)<\/tr>/g)){
      const cells=[...tr[2].matchAll(/<td\b([^>]*)>([\s\S]*?)<\/td>/g)].map(td=>element(attrsFrom(td[1]),td[2]))
      rows.push(element(attrsFrom(tr[1]),tr[2],cells))
    }
    return {querySelector(selector){return selector==='tr.head'?rows.find(r=>(r.getAttribute('class')||'').split(' ').includes('head'))??null:null},querySelectorAll(selector){return selector==='tr[data-id]'?rows.filter(r=>r.getAttribute('data-id')):[]}}
  }
}
globalThis.DOMParser=FakeDOMParser
const {outputText}=ts.transpileModule(fs.readFileSync(new URL('./src/apex.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}})
const mod={exports:{}}
const deps=(id)=>{
 if(id.includes('apexProtocol'))return {apexCommands}
 if(id.includes('raceControl'))return {parseRaceControl:()=>[]}
 if(id.includes('pace'))return {isPlausibleLapMs:ms=>ms>=10_000&&ms<=1_200_000,parseLapTime:v=>{if(!v)return null;const p=v.split(':');const n=p.length===2?(Number(p[0])*60+Number(p[1])):Number(v);return Number.isFinite(n)?Math.round(n*1000):null}}
 if(id.includes('timing/types'))return {emptyTiming:{racers:[],title:'',session:'',track:'',passages:[],lapHistory:[],counter:'',raceControl:[]}}
 return {passageNeighbors:()=>null}
}
new Function('require','exports','module',outputText)(deps,mod.exports,mod)
const parser=new mod.exports.ApexParser()
const initial=parser.apply(frames[0],1000)
assert.equal(initial.racers.length,12,'Must identify all 12 karts in the first Apex grid')
const first=initial.racers.find(r=>r.kart==='78')
assert.equal(first?.name,'RAFAEL G.')
assert.equal(first?.position,1)
assert.equal(first?.lastLap,'1:16.546')
assert.equal(first?.bestLap,'1:15.593')
assert.equal(initial.session,'Race 31')
const second=initial.racers.find(r=>r.kart==='67')
assert.equal(second?.position,2)
assert.equal(initial.racers.find(r=>r.kart==='76')?.position,null,'A kart without an official rank must not inherit the visual row index')
for(let i=1;i<frames.length;i++)parser.apply(frames[i],1000+i*500)
const later=parser.snapshot()
assert.equal(later.racers.length,12,'Updates must not discard the initial grid')
assert.ok(later.passages.length>0,'Apex sector/finish markers should generate passages')
assert.equal(later.counter,'5:57','Count down should be human-readable rather than raw milliseconds')

assert.ok(later.lapHistory.length>0,'Captured Apex META passages must create real lap history')
const earlierLapCount=later.lapHistory.length
const earlierPassageCount=later.passages.length
// Apex can resend a whole grid during the same race. It must not wipe history.
const gridCommand=commands.find(c=>c.key==='grid')
assert.ok(gridCommand)
const refreshed=parser.apply(`grid||${gridCommand.value}`,19000)
assert.equal(refreshed.lapHistory.length,earlierLapCount,'Repeated grid preserves verified laps')
assert.equal(refreshed.passages.length,earlierPassageCount,'Repeated grid preserves passage events')

// Validate the observed sprint-style multi-command frame without assuming
// that c9 is always the lap count (column meaning comes from the grid).
assert.deepEqual(apexCommands('r6c2|su| r6c3||3 r6c6|ti|45.403 r6c7|ib|45.403 r6c8|in|3.068 r6c9|in|8 r5c1|gs| r5c3||4 r3c2|in| r5|#|4 r6|*|45403| r6|#|3').map(c=>c.key), ['r6c2','r6c3','r6c6','r6c7','r6c8','r6c9','r5c1','r5c3','r3c2','r5','r6','r6'])
const mainSource=fs.readFileSync(new URL('./src/main.tsx',import.meta.url),'utf8')
const kartSource=fs.readFileSync(new URL('./src/KartPicker.tsx',import.meta.url),'utf8')
const setupSource=fs.readFileSync(new URL('./src/RaceSetup.tsx',import.meta.url),'utf8')
const css=fs.readFileSync(new URL('./src/pitmaster-v044.css',import.meta.url),'utf8')
assert.ok(mainSource.includes('<KartPicker value={selectedKart}'))
assert.ok(mainSource.includes('pm44RaceFocus'))
assert.ok(!mainSource.includes('className={`navBtn ${focusMode'))
assert.ok(mainSource.includes("openSetup('timing')"))
assert.ok(kartSource.includes('Deixar kart por definir'))
assert.ok(kartSource.includes('Pesquisar kart ou piloto'))
assert.ok(setupSource.includes("{id:'review',label:'Revisão'"))
assert.ok(css.includes('grid-template-columns:repeat(6,minmax(0,1fr))'))
// V0.45 regression: live Apex session transition, chequered flag and out markers.
const otherFrames=JSON.parse(fs.readFileSync(new URL('./tests/fixtures/apex-sessions36-37.json',import.meta.url),'utf8'))
const sequential=new mod.exports.ApexParser()
let race36=sequential.apply(otherFrames[0],10000)
assert.equal(race36.racers.length,2,'Second Apex feed must parse its two runners')
assert.equal(race36.meta.sessionId,'Sessie 36')
assert.equal(race36.racers.find(r=>r.kart==='15')?.laps,14)
let beforeOutPassages=0
for(let i=1;i<otherFrames.length-1;i++) {
  race36=sequential.apply(otherFrames[i],10000+i*500)
  if(i===11)beforeOutPassages=race36.passages.length
}
assert.equal(race36.meta?.isFinished,true,'Chequered flag should finish that session')
assert.equal(race36.passages.length,beforeOutPassages,'Out markers must not generate extra laps')
const race37=sequential.apply(otherFrames.at(-1),20000)
assert.equal(race37.racers.length,10,'Session 37 has ten new karts')
assert.equal(race37.meta.sessionId,'Sessie 37')
assert.equal(race37.meta.isFinished,false,'New session must reset the finish state')
assert.equal(race37.lapHistory.length,0,'New session must not inherit previous laps')
assert.equal(race37.counter,'00:13:30','Alternative Apex dyn1 text clock')
console.log('Pitmaster V0.44: Apex initial grid (12 karts), compact frames, ranking, timing, navigation and kart picker OK')
