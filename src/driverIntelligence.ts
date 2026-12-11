import {median} from './pace.ts'

/** A driver identity must be captured on the actual turn, not reconstructed from a name later. */
export type DriverIntelTurn={driver:string;startedAt:number;endedAt?:number;accountId?:string}
export type DriverIntelLap={id:string;kart:string;durationMs:number;receivedAt:number}
export type DriverIntelSource={
  raceId:string;raceName:string;track:string;teamName:string;sessionId:string;
  kart:string;turns:DriverIntelTurn[];links?:Record<string,string>;
  laps?:DriverIntelLap[];origin:'cloud'|'local';updatedAt?:number
}
export type DriverIntelRace={
 raceId:string;name:string;track:string;teamName:string;completed:number;active:number;
 drivingMs:number;lapCount:number;bestLapMs:number|null;medianLapMs:number|null;
 legacyUnconfirmed:number;lastAt:number
}
export type DriverIntelSummary={
 raceCount:number;completedStints:number;activeStints:number;drivingMs:number;
 verifiedLaps:number;bestLapMs:number|null;medianLapMs:number|null;consistencyMs:number|null;
 legacyUnconfirmed:number;latestAt:number|null;races:DriverIntelRace[]
}
const MAX_DURATION=1000*60*60*12
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
function validTurn(input:unknown):input is DriverIntelTurn {
 if(!input||typeof input!=='object')return false
 const t=input as DriverIntelTurn
 return typeof t.driver==='string' && t.driver.length<=120&&Number.isFinite(t.startedAt)&&t.startedAt>0&&
  (t.endedAt===undefined || Number.isFinite(t.endedAt)&&t.endedAt>=t.startedAt&&t.endedAt-t.startedAt<=MAX_DURATION)
}
function validLap(input:unknown):input is DriverIntelLap {
 if(!input||typeof input!=='object')return false
 const l=input as DriverIntelLap
 return typeof l.id==='string'&&l.id.length<=150&&typeof l.kart==='string'&&
   Number.isFinite(l.receivedAt)&&Number.isInteger(l.durationMs)&&
   // Indoor sprints can have ~30s laps and long circuits can exceed 4min.
   // Discard implausible telemetry, not legitimate track-dependent durations.
   l.durationMs>=10_000&&l.durationMs<=1_200_000
}
export function normalizedDriverTurn(input:unknown):DriverIntelTurn|null{
 if(!validTurn(input))return null
 const t=input as DriverIntelTurn
 return {driver:t.driver,startedAt:t.startedAt,
  ...(t.endedAt===undefined?{}:{endedAt:t.endedAt}),
  ...(typeof t.accountId==='string'&&UUID.test(t.accountId)?{accountId:t.accountId}:{})}
}
export function driverIntelSourcesFromTeamRace(record:{id:string;meta:unknown;snapshot:unknown;updated_at?:string}):DriverIntelSource[]{
 const info=record.meta&&typeof record.meta==='object'?record.meta as Record<string,unknown>:{}
 const data=record.snapshot&&typeof record.snapshot==='object'?record.snapshot as Record<string,unknown>:{}
 const drivers=data.drivers&&typeof data.drivers==='object'?data.drivers as Record<string,unknown>:{}
 const links=drivers.accountLinks&&typeof drivers.accountLinks==='object'&&!Array.isArray(drivers.accountLinks)?drivers.accountLinks as Record<string,string>:{}
 const selectedKart=typeof data.selectedKart==='string'?data.selectedKart:''
 const base={raceId:record.id,raceName:typeof info.name==='string'?info.name:'Prova',track:typeof info.track==='string'?info.track:'',teamName:typeof info.teamName==='string'?info.teamName:'',kart:selectedKart,links,origin:'cloud' as const,updatedAt:Date.parse(record.updated_at??'')||0}
 const results:DriverIntelSource[]=[]
 const items=data.sessionStorageData&&typeof data.sessionStorageData==='object'&&!Array.isArray(data.sessionStorageData)?data.sessionStorageData as Record<string,unknown>:{}
 const sessionOpsKeyPrefix='pitmaster-session-ops-v1-'+encodeURIComponent(record.id)+'--'
 for(const [key,value] of Object.entries(items).slice(0,120)){
  if(!key.startsWith(sessionOpsKeyPrefix)||typeof value!=='string'||value.length>170_000)continue
  try{
   const ops=JSON.parse(value) as {raceId?:unknown;sessionId?:unknown;turns?:unknown}
   if(ops.raceId!==record.id||!Array.isArray(ops.turns)||ops.turns.length>500)continue
   results.push({...base,sessionId:typeof ops.sessionId==='string'?ops.sessionId:key.slice(sessionOpsKeyPrefix.length),turns:ops.turns.map(normalizedDriverTurn).filter((t):t is DriverIntelTurn=>!!t)})
  }catch{ /* corrupt sessions are not treated as valid driving */ }
 }
 if(Array.isArray(drivers.turns)){
  results.push({...base,sessionId:'current',turns:drivers.turns.slice(0,500).map(normalizedDriverTurn).filter((t):t is DriverIntelTurn=>!!t)})
 }
 return results
}
export function summarizeDriver(userId:string,sources:DriverIntelSource[]):DriverIntelSummary{
 type Item={turn:DriverIntelTurn;links:Record<string,string>}
 type RaceData={row:DriverIntelRace;turns:Map<string,Item>;laps:Map<string,DriverIntelLap>}
 const byRace=new Map<string,RaceData>()
 for(const source of sources){
  if(!source.raceId||!Array.isArray(source.turns))continue
  let holder=byRace.get(source.raceId)
  if(!holder){
   holder={row:{raceId:source.raceId,name:source.raceName||'Prova sem nome',track:source.track||'',teamName:source.teamName||'',completed:0,active:0,drivingMs:0,lapCount:0,bestLapMs:null,medianLapMs:null,legacyUnconfirmed:0,lastAt:0},turns:new Map(),laps:new Map()}
   byRace.set(source.raceId,holder)
  }
  const {row,turns,laps}=holder
  if(!row.track&&source.track)row.track=source.track
  if(!row.teamName&&source.teamName)row.teamName=source.teamName
  if(!row.name&&source.raceName)row.name=source.raceName
  for(const entry of source.turns){
   const turn=normalizedDriverTurn(entry)
   if(!turn)continue
   const key=`${turn.startedAt}|${turn.driver}`
   const earlier=turns.get(key)
   if(!earlier){turns.set(key,{turn,links:source.links??{}});continue}
   // If two sources disagree about who actually drove, do not infer a third identity.
   if(earlier.turn.accountId&&turn.accountId&&earlier.turn.accountId!==turn.accountId){
    turns.set(key,{turn:{...turn,accountId:'CONFLICT'},links:{}})
    continue
   }
   if(earlier.turn.accountId==='CONFLICT')continue
   if(turn.accountId&&!earlier.turn.accountId || (turn.endedAt!==undefined&&earlier.turn.endedAt===undefined)){
    turns.set(key,{turn:{...turn,accountId:turn.accountId??earlier.turn.accountId},links:{...earlier.links,...source.links}})
   }else if(!earlier.links[turn.driver]&&source.links?.[turn.driver]){
    earlier.links[turn.driver]=source.links[turn.driver]
   }
  }
  // Only actual timing archives contain lap history; cloud race snapshots currently do not.
  for(const lap of source.laps??[]){
   if(!validLap(lap)||!source.kart||lap.kart!==source.kart)continue
   const key=`${source.sessionId}|${lap.id}`
   if(!laps.has(key))laps.set(key,lap)
  }
 }
 const included:DriverIntelRace[]=[]
 const allLaps:number[]=[]
 const lapTracks=new Set<string>()
 for(const {row,turns,laps} of byRace.values()){
  const raceLapValues:number[]=[]
  const claimed=new Set<string>()
  for(const {turn,links} of turns.values()){
   if(turn.accountId==='CONFLICT')continue
   if(!turn.accountId){
    if(links[turn.driver]===userId&&turn.endedAt!==undefined)row.legacyUnconfirmed++
    continue
   }
   if(turn.accountId!==userId)continue
   row.lastAt=Math.max(row.lastAt,turn.endedAt??turn.startedAt)
   if(turn.endedAt===undefined){row.active++;continue}
   row.completed++;row.drivingMs+=turn.endedAt-turn.startedAt
   for(const [key,lap] of laps){
    if(claimed.has(key)||lap.receivedAt<turn.startedAt||lap.receivedAt>turn.endedAt)continue
    claimed.add(key);raceLapValues.push(lap.durationMs);allLaps.push(lap.durationMs)
    lapTracks.add(row.track||'unknown')
   }
  }
  row.lapCount=raceLapValues.length
  row.bestLapMs=raceLapValues.length?Math.min(...raceLapValues):null
  row.medianLapMs=median(raceLapValues)
  if(row.completed+row.active+row.legacyUnconfirmed>0)included.push(row)
 }
 included.sort((a,b)=>b.lastAt-a.lastAt||a.name.localeCompare(b.name))
 const comparable=lapTracks.size<=1
 const globalMedian=comparable?median(allLaps):null
 return {
  raceCount:included.filter(r=>r.completed+r.active>0).length,
  completedStints:included.reduce((a,r)=>a+r.completed,0),
  activeStints:included.reduce((a,r)=>a+r.active,0),
  drivingMs:included.reduce((a,r)=>a+r.drivingMs,0),
  verifiedLaps:allLaps.length,
  // Across different tracks, absolute best time is not a comparable ranking.
  bestLapMs:comparable&&allLaps.length?Math.min(...allLaps):null,
  medianLapMs:globalMedian,
  consistencyMs:globalMedian!==null&&allLaps.length>=5?median(allLaps.map(ms=>Math.abs(ms-globalMedian))):null,
  legacyUnconfirmed:included.reduce((a,r)=>a+r.legacyUnconfirmed,0),
  latestAt:included.some(r=>r.lastAt>0)?Math.max(...included.map(r=>r.lastAt)):null,
  races:included
 }
}
export function formatDrivingTime(ms:number):string{
 const total=Math.floor(Math.max(0,ms)/60_000)
 return `${Math.floor(total/60)}h ${String(total%60).padStart(2,'0')}m`
}
export function formatDrivingLap(ms:number|null):string{
 if(ms===null||!Number.isFinite(ms))return '—'
 return `${Math.floor(ms/60000)}:${String(Math.floor(ms%60000/1000)).padStart(2,'0')}.${String(Math.round(ms%1000)).padStart(3,'0')}`
}
