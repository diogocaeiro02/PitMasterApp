/** Pace Intelligence — ranking of recent pace, not race classification or lap performance.
 * Each kart uses the median of its latest valid laps. Never invent ranks when the
 * comparison field is too sparse. An unknown rank is not a last place.
 */
import type { TimedLap } from './pace.ts'
import {median} from './pace.ts'
export type PaceRank = {rank:number|null;total:number;compared:number;sampleOwn:number;label:string}
export function calculatePaceRank(
  laps:TimedLap[], kart:string, participantKarts:string[], sampleSize=5
):PaceRank {
  const unique=[...new Set(participantKarts.filter(Boolean))]
  const total=unique.length
  const unknown={rank:null,total,compared:0,sampleOwn:0,label:`—/P${total||'—'}`}
  if(!kart||!unique.includes(kart)||total===0)return unknown
  const groups=new Map<string,number[]>()
  const allowed=new Set(unique)
  for(const lap of laps){
    if(!allowed.has(lap.kart)||!Number.isFinite(lap.durationMs)||lap.durationMs<10_000||lap.durationMs>600_000)continue
    const values=groups.get(lap.kart)??[]
    values.push(lap.durationMs)
    if(values.length>sampleSize)values.shift()
    groups.set(lap.kart,values)
  }
  // Drop obvious pit/traffic laps relative to the kart's own quickest
  // recent clean candidate, rather than assuming a fixed circuit lap length.
  const clean=[...groups].map(([id,values])=>{
    const fastest=Math.min(...values)
    const valid=values.filter(ms=>ms<=fastest*1.35)
    return {id,valid}
  })
  const sampleOwn=clean.find(v=>v.id===kart)?.valid.length??0
  const qualified=clean.filter(v=>v.valid.length>=2).map(v=>({id:v.id,ms:median(v.valid)!}))
  const compared=qualified.length
  // A rank of P10/P27 must be a comparison against ALL 27 karts. If a
  // competitor lacks valid recent laps, the position could be misleading.
  if(sampleOwn<2||compared!==total)return {...unknown,compared,sampleOwn}
  const ours=qualified.find(r=>r.id===kart)
  if(!ours)return {...unknown,compared,sampleOwn}
  const rank=1+qualified.filter(r=>r.ms<ours.ms).length
  return {rank,total,compared,sampleOwn,label:`P${rank}/P${total}`}
}
