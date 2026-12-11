import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {paceSummary,isPlausibleLapMs,lastValidByKart,lapPerformance} from './src/pace.ts'
import {lapOverview} from './src/lapOverview.ts'
import {compareRivalPace} from './src/rivalPace.ts'
import {stintSummaries} from './src/stintAnalysis.ts'
import {classificationNeighbors} from './src/classificationNeighbors.ts'
import {buildPaceSeries} from './src/chartData.ts'
import {medianRaceLap} from './src/stintAlerts.ts'
import {apexCommands} from './src/apexProtocol.ts'

const mk=(kart,i,ms)=>({id:`${kart}-${i}`,kart,lap:i,durationMs:ms,receivedAt:1_000_000+i*30_000,
  sectors:[null,null,null]})
const laps=[...Array.from({length:5},(_,i)=>mk('7',i+1,30_000+i*120)),...Array.from({length:5},(_,i)=>mk('8',i+1,30_800+i*70))]
assert.equal(isPlausibleLapMs(30_000),true)
assert.equal(buildPaceSeries(laps,'7').length,5,'short laps must appear in charts')
assert.equal(medianRaceLap([30_000,30_200,300_000,30_400],null).ms,30_200,'exclude long pit outliers')
assert.equal(medianRaceLap([],30_000).ms,30_000,'stint warning fallback accepts fast circuit')
assert.equal(isPlausibleLapMs(9_000),false)
assert.equal(isPlausibleLapMs(1_200_001),false)
assert.equal(lastValidByKart(laps).get('7')?.length,5,'short track laps must count')
assert.ok(paceSummary(laps,'7',5)?.deltaMs<0,'30s laps count for pace')
assert.ok(compareRivalPace(laps,'7','8',1_170_000),'30s laps count for rival comparison')
assert.equal(lapPerformance(laps,'7',{sectors:['','',''],lastEvent:'META'})?.total,2)
const racers=[
 {id:'r1',kart:'8',name:'Rival à frente',position:3,bestLap:'0:30.800',lastLap:'0:30.870',laps:9,sectors:['','','']},
 {id:'r2',kart:'7',name:'Nossa equipa',position:4,bestLap:'0:30.000',lastLap:'0:30.120',laps:9,sectors:['','','']},
 {id:'r3',kart:'9',name:'Rival atrás',position:5,bestLap:'0:32.000',lastLap:'0:31.900',laps:8,sectors:['','','']},
].map(r=>({...r,gap:'',interval:'',onTrack:'',pits:''}))
assert.equal(classificationNeighbors(racers,'7').ahead?.kart,'8')
assert.equal(classificationNeighbors(racers,'7').behind?.kart,'9')
assert.deepEqual(classificationNeighbors(racers,'nonexistent'),{ahead:null,behind:null})
assert.deepEqual(classificationNeighbors(racers.map(r=>({...r,position:null})),'7'),{ahead:null,behind:null},'no confirmed rank means no classification fallback')
const overview=lapOverview(racers,laps,'7',1_030_000)
assert.equal(overview.raceBest,'0:30.000')
assert.equal(overview.teamBest,'0:30.000')
assert.equal(overview.stintLaps,5)
assert.equal(stintSummaries([{driver:'teste',startedAt:1_000_000}],laps,'7',1_170_000)[0].laps,5)

// A real Apex ranking refresh is not a new session. Checkpoint events can be
// missing; a lap count advance must still record its reported last-lap duration.
const require=createRequire(import.meta.url)
const ts=require('typescript')
const frames=JSON.parse(fs.readFileSync(new URL('./tests/fixtures/apex-sessions36-37.json',import.meta.url),'utf8'))
function el(attrs,html='',children=[]){return {getAttribute:k=>attrs[k]??null,textContent:html.replace(/<[^>]*>/g,'').trim(),querySelectorAll:s=>s===':scope > td'?children:[]}}
function attrs(text){const out={};for(const m of text.matchAll(/([\w-]+)="([^"]*)"/g))out[m[1]]=m[2];return out}
class FakeDOMParser{parseFromString(html){
  if(!/^\s*<table(?:\s|>)/i.test(html))return {querySelector:()=>null,querySelectorAll:()=>[]}
  const rows=[];for(const m of html.matchAll(/<tr\b([^>]*)>([\s\S]*?)<\/tr>/g)){
    const cells=[...m[2].matchAll(/<td\b([^>]*)>([\s\S]*?)<\/td>/g)].map(t=>el(attrs(t[1]),t[2]));rows.push(el(attrs(m[1]),m[2],cells))
  }
  return {querySelector:()=>rows.find(r=>(r.getAttribute('class')||'').includes('head'))??null,querySelectorAll:()=>rows}
}}
globalThis.DOMParser=FakeDOMParser
const transpiled=ts.transpileModule(fs.readFileSync(new URL('./src/apex.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
const mod={exports:{}}
const deps=id=>{
 if(id.includes('apexProtocol'))return {apexCommands}
 if(id.includes('raceControl'))return {parseRaceControl:()=>[]}
 if(id.includes('pace'))return {parseLapTime:val=>{if(!val)return null;const p=val.split(':');const n=p.length===2?Number(p[0])*60+Number(p[1]):Number(val);return Number.isFinite(n)?Math.round(n*1000):null},isPlausibleLapMs}
 if(id.includes('timing/types'))return {emptyTiming:{racers:[],title:'',session:'',track:'',passages:[],lapHistory:[],counter:'',raceControl:[]}}
 return {passageNeighbors:()=>null}
}
new Function('require','exports','module',transpiled)(deps,mod.exports,mod)
const parser=new mod.exports.ApexParser()
const initial=parser.apply(frames[0],1000)
const kart=initial.racers.find(r=>r.laps!==null&&r.lastLap)
assert.ok(kart)
assert.equal(initial.lapHistory.length,0,'initial grid is not invented lap history')
// Use real grid-mapped column ID to simulate an update WITHOUT a META marker.
const header=apexCommands(frames[0]).find(c=>c.key==='grid').value
const typ=(id)=>{const m=header.match(new RegExp(`<td data-id="${id}" data-type="([^"]+)"`));return m?.[1]}
const rows=header.match(new RegExp(`<tr data-id="${kart.id}"[^>]*>([\\s\\S]*?)<\\/tr>`))?.[1]
assert.ok(rows)
const values=[...rows.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)]
let lapCell=-1,lastCell=-1
for(let i=1;i<=values.length;i++){
 if(typ('c'+i)==='tlp')lapCell=i
 if(typ('c'+i)==='llp')lastCell=i
}
assert.ok(lapCell>0&&lastCell>0)
const newLap=kart.laps+1
const raw=`${kart.id}c${lastCell}|tn|0:30.345 ${kart.id}c${lapCell}|in|${newLap}`
const received=parser.apply(raw,2000)
assert.equal(received.lapHistory.length,1,'lap-count delta creates history despite missing * event')
assert.equal(received.lapHistory[0].durationMs,30_345)
assert.equal(received.lapHistory[0].evidence,'lap-counter')
assert.equal(received.passages.length,0,'do not invent checkpoint passages or precision')
const duplicate=parser.apply(raw,2100)
assert.equal(duplicate.lapHistory.length,1,'repeat update does not duplicate lap')
const confirmed=parser.apply(`${kart.id}|*|2150|`,2200)
assert.equal(confirmed.lapHistory.length,1,'META confirmation replaces inferred lap')
assert.equal(confirmed.lapHistory[0].evidence,'passage')
assert.equal(confirmed.passages.length,1)
const refreshed=parser.apply(`grid||${header}`,3000)
assert.equal(refreshed.lapHistory.length,1,'grid refresh preserves lap history')
assert.equal(refreshed.passages.length,1,'grid refresh preserves passages')
const reset=parser.apply(frames[0],4000)
assert.equal(reset.lapHistory.length,0,'init resets lap history when a new session begins')
const cockpit=fs.readFileSync('./src/RaceControlDesktop.tsx','utf8')
const app=fs.readFileSync('./src/main.tsx','utf8')
assert.ok(cockpit.includes('À FRENTE NA CLASSIFICAÇÃO'))
assert.ok(cockpit.includes('Intervalo em pista não disponível'))
assert.ok(cockpit.includes('pm47FeedCoverage'))
assert.ok(app.includes('observedLaps={data.lapHistory.length}'))
assert.ok(app.includes('BETA / 0.48'))
console.log('Pitmaster V0.47: feed incompleto, 30s em todos os indicadores, passagem inferida sem gaps falsos, UI e sessões OK')
