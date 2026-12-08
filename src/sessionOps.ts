/** Session-scoped operator state. Keeps manual stints and pit visits from
 * leaking into the next timing session while retaining the pilot roster and
 * competition profile. Local-only; deliberately not a cross-device sync layer.
 */
import {EMPTY_RULES,type ActualTurn,type PlannedStint,type RaceRules} from './strategy.ts'
import type {PitVisit} from './pit'
export type SessionOps={raceId:string;sessionId:string;turns:ActualTurn[];pits:PitVisit[];plan:PlannedStint[];rules?:RaceRules}
export const SESSION_OPS_PREFIX='pitmaster-session-ops-v1-'
export function sessionOpsKey(raceId:string,sessionId:string|null){return SESSION_OPS_PREFIX+encodeURIComponent(raceId)+'--'+encodeURIComponent(sessionId||'unassigned')}
export function restoreSessionOps(raw:string|null,raceId:string,sessionId:string|null):SessionOps|null{
  if(!raw)return null
  try{
    const o=JSON.parse(raw) as SessionOps
    if(o.raceId!==raceId||o.sessionId!==(sessionId||'unassigned'))return null
    const turns=Array.isArray(o.turns)?o.turns.filter(t=>typeof t.driver==='string'&&Number.isFinite(t.startedAt)&&(t.endedAt===undefined||Number.isFinite(t.endedAt))).slice(-500):[]
    const pits=Array.isArray(o.pits)?o.pits.filter(p=>typeof p.id==='string'&&Number.isFinite(p.enteredAt)&&(p.exitedAt===undefined||Number.isFinite(p.exitedAt))).slice(-500):[]
    const plan=Array.isArray(o.plan)?o.plan.filter(p=>typeof p.id==='string'&&typeof p.driver==='string'&&Number.isFinite(p.minutes)&&p.minutes>0).slice(-200):[]
    const input=o.rules && typeof o.rules==='object'?o.rules:null
    const rules=input?{...EMPTY_RULES}:undefined
    if(rules)for(const key of Object.keys(EMPTY_RULES) as (keyof RaceRules)[]){
      const n=input![key]
      rules[key]=typeof n==='number'&&Number.isFinite(n)&&n>=0?n:null
    }
    return {raceId,sessionId:sessionId||'unassigned',turns,pits,plan,...(rules?{rules}:{})}
  }catch{return null}
}
export function makeSessionOps(raceId:string,sessionId:string|null,turns:ActualTurn[],pits:PitVisit[],plan:PlannedStint[],rules?:RaceRules):SessionOps{
  return {raceId,sessionId:sessionId||'unassigned',turns,pits,plan,...(rules?{rules}:{})}
}
