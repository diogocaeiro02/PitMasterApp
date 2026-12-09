import {parseLapTime, type TimedLap} from './pace.ts'
import type {Racer} from './timing/types.ts'

export type LapOverview={
  raceBest:string|null
  teamBest:string|null
  stintBest:string|null
  stintLast:string|null
  stintLaps:number
}

const VALID_MIN=40_000
const VALID_MAX=240_000
function valid(ms:number){return Number.isFinite(ms)&&ms>=VALID_MIN&&ms<=VALID_MAX}
function show(ms:number|null):string|null{
  if(ms===null)return null
  const total=Math.floor(ms/60000)
  const seconds=Math.floor(ms%60000/1000)
  return `${total}:${String(seconds).padStart(2,'0')}.${String(ms%1000).padStart(3,'0')}`
}
function minimum(values:number[]):number|null{return values.length?Math.min(...values):null}

// A volta da corrida é a melhor volta válida do feed, independentemente do kart.
// A volta de stint exige um início registado; nunca assume que a última volta é desse stint.
export function lapOverview(racers:Racer[],history:TimedLap[],kart:string,stintStart:number|null):LapOverview{
  const validFeed=racers.map(r=>parseLapTime(r.bestLap)).filter((v):v is number=>v!==null&&valid(v))
  const validLaps=history.filter(l=>valid(l.durationMs))
  const raceBest=minimum([...validFeed,...validLaps.map(l=>l.durationMs)])
  const team=racers.find(r=>r.kart===kart)
  const teamFeed=team?parseLapTime(team.bestLap):null
  const teamBest=minimum([...(teamFeed!==null&&valid(teamFeed)?[teamFeed]:[]),...validLaps.filter(l=>l.kart===kart).map(l=>l.durationMs)])
  const stint=stintStart===null||!kart?[]:validLaps.filter(l=>l.kart===kart && l.receivedAt>=stintStart).sort((a,b)=>a.receivedAt-b.receivedAt)
  return {raceBest:show(raceBest),teamBest:show(teamBest),stintBest:show(minimum(stint.map(l=>l.durationMs))),stintLast:show(stint.length?stint[stint.length-1].durationMs:null),stintLaps:stint.length}
}
