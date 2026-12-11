import {summarizeDriver,type DriverIntelSource,type DriverIntelSummary} from './driverIntelligence.ts'

export type TrackCareer={key:string;label:string;summary:DriverIntelSummary;trend:{raceId:string;name:string;timeMs:number;date:number}[]}
export function trackKey(track:string):string{return track.trim().replace(/\s+/g,' ').toLocaleLowerCase('pt-PT')}
/** Absolute lap times are never aggregated across different tracks or layouts. */
export function driverTrackCareer(userId:string,sources:DriverIntelSource[]):TrackCareer[]{
 const groups=new Map<string,DriverIntelSource[]>()
 for(const source of sources){
  const key=trackKey(source.track||'')
  if(!key)continue // no reliable circuit attribution, no track-record claim
  groups.set(key,[...(groups.get(key)||[]),source])
 }
 return [...groups.entries()].map(([key,parts])=>{
  const summary=summarizeDriver(userId,parts)
  const label=parts.find(p=>p.track.trim())?.track.trim()||key
  const trend=summary.races.filter(r=>r.medianLapMs!==null&&r.lapCount>=3)
   .map(r=>({raceId:r.raceId,name:r.name,timeMs:r.medianLapMs!,date:r.lastAt}))
   .sort((a,b)=>a.date-b.date)
  return {key,label,summary,trend}
 }).filter(t=>t.summary.completedStints+t.summary.activeStints>0)
 .sort((a,b)=>b.summary.verifiedLaps-a.summary.verifiedLaps||b.summary.drivingMs-a.summary.drivingMs)
}
export type DriverComparison={track:string;sharedRaceCount:number;first:DriverIntelSummary;second:DriverIntelSummary;differenceMs:number|null;canCompare:boolean}
/** Compare only shared races on the same recorded track; require actual laps for both. */
export function compareDriversOnSharedRaces(firstId:string,secondId:string,sources:DriverIntelSource[]):DriverComparison[]{
 const first=driverTrackCareer(firstId,sources),second=driverTrackCareer(secondId,sources)
 const results:DriverComparison[]=[]
 for(const a of first){
  const b=second.find(t=>t.key===a.key)
  if(!b)continue
  const matched=new Set(a.summary.races.filter(r=>r.completed>0).map(r=>r.raceId).filter(id=>b.summary.races.some(r=>r.raceId===id&&r.completed>0)))
  if(!matched.size)continue
  const within=sources.filter(s=>trackKey(s.track||'')===a.key&&matched.has(s.raceId))
  const x=summarizeDriver(firstId,within),y=summarizeDriver(secondId,within)
  const canCompare=x.verifiedLaps>=5&&y.verifiedLaps>=5&&x.medianLapMs!==null&&y.medianLapMs!==null
  results.push({track:a.label,sharedRaceCount:matched.size,first:x,second:y,canCompare,differenceMs:canCompare?x.medianLapMs!-y.medianLapMs!:null})
 }
 return results.sort((a,b)=>b.sharedRaceCount-a.sharedRaceCount||b.first.verifiedLaps+b.second.verifiedLaps-a.first.verifiedLaps-a.second.verifiedLaps)
}
