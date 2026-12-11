import type {PlannedStint, RaceRules, ActualTurn} from './strategy.ts'

/** Projected race timeline is deliberately separate from recorded stints.
 * It must NEVER be persisted as real pit/driver activity. */
export type StintProjection = {
  number:number; driver:string; startMs:number; endMs:number;
  status:'completed-estimate'|'current-estimate'|'future'; elapsedMs:number
}
export function projectRaceStints(input:{plan:PlannedStint[];rules:RaceRules;timeLeftSeconds:number|null;finished:boolean}):StintProjection[]{
  const {plan,rules,timeLeftSeconds,finished}=input
  if(!plan.length||rules.raceMinutes===null||rules.raceMinutes<=0)return []
  const raceMs=rules.raceMinutes*60_000
  const raceElapsedMs=finished?raceMs:timeLeftSeconds!==null&&Number.isFinite(timeLeftSeconds)?Math.max(0,Math.min(raceMs,raceMs-Math.max(0,timeLeftSeconds)*1000)):null
  let cursor=0
  return plan.map((stint,i)=>{
    const startMs=cursor
    const endMs=Math.min(raceMs,startMs+Math.max(0,stint.minutes)*60_000)
    cursor=endMs+(i===plan.length-1?0:Math.max(0,stint.pitSeconds??rules.minPitSeconds??0)*1000)
    const status=raceElapsedMs===null?'future':raceElapsedMs>=endMs?'completed-estimate':raceElapsedMs>startMs?'current-estimate':'future'
    return {number:i+1,driver:stint.driver,startMs,endMs,status,elapsedMs:raceElapsedMs===null?0:Math.max(0,Math.min(endMs,raceElapsedMs)-startMs)}
  })
}
export function proposedDriver(plan:PlannedStint[],drivers:string[],index:number):{name:string;source:'planned'|'sole-driver'|'unconfirmed'}{
  const proposed=plan[index]?.driver
  if(proposed&&drivers.includes(proposed))return {name:proposed,source:'planned'}
  if(drivers.length===1)return {name:drivers[0],source:'sole-driver'}
  return {name:'Piloto por confirmar',source:'unconfirmed'}
}
export function shouldAutoStartTurn(input:{isLive:boolean;finished:boolean;fresh:boolean;racePhase:string;hasKart:boolean;turns:ActualTurn[];pitActive:boolean}):boolean{
  return input.isLive&&!input.finished&&input.fresh&&input.racePhase==='race'&&input.hasKart&&!input.pitActive&&input.turns.length===0
}
/** An official pit-count INCREMENT is only an approximate split, never a measured box duration. */
export function pitCountAdvanced(previous:number|null,current:number|null):boolean {
  return previous!==null&&current!==null&&Number.isSafeInteger(previous)&&Number.isSafeInteger(current)&&previous>=0&&current===previous+1
}
export function stopOpenTurnsAtFinish<T extends ActualTurn>(turns:T[],at:number):T[] {
  return turns.map(t=>t.endedAt===undefined?{...t,endedAt:Math.max(t.startedAt,at)}:t)
}
export function finishStorageKey(raceId:string,sessionId:string|null,providerSession:string|null):string{
  return `pitmaster-session-finish-v1-${encodeURIComponent(raceId)}--${encodeURIComponent(sessionId||'unassigned')}--${encodeURIComponent(providerSession||'manual')}`
}
export function parseFinishAt(value:string|null):number|null {
  if(!value||!/^[0-9]{12,15}$/.test(value))return null
  const timestamp=Number(value)
  return Number.isSafeInteger(timestamp)&&timestamp>946684800000?timestamp:null
}
