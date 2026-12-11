import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {apexCommands} from './src/apexProtocol.ts'

const require=createRequire(import.meta.url)
const ts=require('typescript')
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
 if(id.includes('pace'))return {parseLapTime:val=>{if(!val)return null;const p=val.split(':');const n=p.length===2?Number(p[0])*60+Number(p[1]):Number(val);return Number.isFinite(n)?Math.round(n*1000):null},isPlausibleLapMs:ms=>ms>=10_000&&ms<=1_200_000}
 if(id.includes('timing/types'))return {emptyTiming:{racers:[],title:'',session:'',track:'',passages:[],lapHistory:[],counter:'',raceControl:[]}}
 return {passageNeighbors:()=>null}
}
new Function('require','exports','module',transpiled)(deps,mod.exports,mod)
const {ApexParser,apexMetaLapMs}=mod.exports
assert.equal(apexMetaLapMs('51387|'),51387)
assert.equal(apexMetaLapMs('81891|26659'),81891,'second parameter is not a second lap')
assert.equal(apexMetaLapMs('49807|'),49807)
assert.equal(apexMetaLapMs('00.'),null)
assert.equal(apexMetaLapMs('7|'),null)
assert.equal(apexMetaLapMs(''),null)
const sample=[
 'r4972c9|in|0:16',
 'r4971c1|sr|',
 'r4971c5|tn|52.452 r4971c6|ib|40.504 r4971c7|in|21.781 r4971|*|51387| r4976c1|sr| r4976c5|tn|52.305 r4976c6|ib|40.504 r4976c7|in|40.504 r4976|*|51118|',
 'r4970c9|to|00. r4970c10|in|2 r4970|*in|0',
 'r4972c5|tn|51.537',
 'r4972c6|in|Tour 46 r4974c1|in| r4971c1|in| r4970c6|ib|1 Tour r4973c1|in| r4973c6|ib|11.779 r4975c1|in| r4976c1|in| r4972|*|49807|',
 'r4970c9|to|01.',
 'r4970c9|to|02.',
 'r4970c9|to|03.',
 'r4970c9|to|04.',
 'r4970c9|to|05.',
 'r4970c9|to|06.',
 'r4970c9|to|07.',
 'r4970c9|to|08.',
 'r4970c9|to|09.',
]
assert.equal(apexCommands(sample[2]).length,9,'must retain nine partial commands in a frame')
assert.equal(apexCommands(sample[5]).find(c=>c.key==='r4972'&&c.style==='*')?.value,'49807|')
assert.equal(apexCommands(sample[3]).at(-1)?.style,'*in','an unknown marker must not be interpreted as META')
// A minimal mock grid maps row IDs to KART IDs; the screenshot cannot supply
// this mapping, so the test uses synthetic IDs while preserving the provided frames.
const cellTypes=['sta','rk','no','dr','llp','gap','int','tlp','']
const header='<tr data-id="r0" class="head">'+cellTypes.map((t,i)=>`<td data-id="c${i+1}" data-type="${t}">${t}</td>`).join('')+'</tr>'
const rows=['r4971','r4972','r4976'].map((id,i)=>`<tr data-id="${id}">`+['',String(i+1),String(i+11),'Piloto '+id,'52.999','','','8',''].map((t,j)=>`<td data-id="${id}c${j+1}">${t}</td>`).join('')+'</tr>').join('')
const initial=`init|r| title2||Sessie 88 grid||<tbody>${header}${rows}</tbody>`
const parser=new ApexParser()
assert.equal(parser.apply(initial,1000).racers.length,3)
parser.apply(sample[2],2000)
let state=parser.snapshot()
assert.equal(state.lapHistory.length,2,'two numeric META events must become two actual laps')
assert.equal(state.lapHistory.find(l=>l.kart==='11')?.durationMs,51387,'META must supersede stale 52.452 Last lap cell')
assert.equal(state.lapHistory.find(l=>l.kart==='13')?.durationMs,51118,'META for second kart is preserved')
assert.equal(state.racers.find(r=>r.id==='r4971')?.lastLap,'51.387','cockpit last-lap must use the finished event')
parser.apply(sample[4],3000)
parser.apply(sample[5],3500)
state=parser.snapshot()
assert.equal(state.lapHistory.find(l=>l.kart==='12')?.durationMs,49807,'49.807 must not be overwritten by 51.537')
assert.equal(state.passages.filter(p=>p.marker==='META').length,3)
assert.equal(state.racers.find(r=>r.id==='r4972')?.gap,'Tour 46','text gaps are kept as text, not parsed into time')
const before=state.lapHistory.length
parser.apply('r4972c8|in|9',3900)
state=parser.snapshot()
assert.equal(state.lapHistory.length,before,'delayed lap counter must not create a duplicate')
assert.equal(state.lapHistory.find(l=>l.kart==='12')?.lap,9,'count is attached to existing META record')
parser.apply('r4972c8|in|9',4000)
assert.equal(parser.snapshot().lapHistory.length,before,'repeated counter cell is idempotent')
parser.apply('r4971|*|51387|',4100)
assert.equal(parser.snapshot().lapHistory.length,before,'replayed META must not duplicate a lap')
assert.equal(parser.snapshot().passages.length,3,'replayed META must not duplicate the passage counter')
for(let i=6;i<sample.length;i++)parser.apply(sample[i],4500+i*900)
assert.equal(parser.snapshot().lapHistory.length,before,'timer/unknown style must not create phantom laps')
// A kart without lap counter still accumulates actual META times, including
// two identical durations at distinct passages more than three seconds apart.
const noCounter=new ApexParser()
const header2=header.replace('data-type="tlp"','data-type=""')
noCounter.apply(`init|p| grid||<tbody>${header2}${rows}</tbody>`,10000)
noCounter.apply('r4971|*|51387|',11000)
noCounter.apply('r4971|*|51387|',11001)
noCounter.apply('r4971|*|51387|',63000)
assert.equal(noCounter.snapshot().lapHistory.length,2,'identical laps separated by an entire lap are distinct without a counter')
console.log('Pitmaster V0.48: real partial frames, precise META duration, delayed lap counter, idempotency, fallback and time attack OK')
