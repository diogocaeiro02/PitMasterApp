import type { ActualTurn,PlannedStint,RaceRules } from '../strategy.ts'
import type { PitVisit } from '../pit.ts'
import type { RaceAddons } from '../raceAddons.ts'

export type SharedSnapshot={
  schema:1;selectedKart:string;driverNames:string[];driverAccounts?:Record<string,string>;turns:ActualTurn[];pits:PitVisit[];plan:PlannedStint[];
  rules:RaceRules;addons:Pick<RaceAddons,'classes'|'kartClasses'|'penalties'>
}
export function validSharedSnapshot(input:unknown):input is SharedSnapshot{
  if(!input||typeof input!=='object')return false
  const v=input as Partial<SharedSnapshot>
  if(v.schema!==1||typeof v.selectedKart!=='string'||v.selectedKart.length>16||!Array.isArray(v.driverNames)||!Array.isArray(v.turns)||!Array.isArray(v.pits)||!Array.isArray(v.plan))return false
  if(!v.rules||typeof v.rules!=='object'||!v.addons||!Array.isArray(v.addons.classes)||!Array.isArray(v.addons.penalties)||!v.addons.kartClasses || typeof v.addons.kartClasses!=='object' || Array.isArray(v.addons.kartClasses))return false
  if(v.driverNames.length>100||!v.driverNames.every(n=>typeof n==='string'&&n.length<=100)||v.turns.length>500||v.pits.length>500||v.plan.length>200||v.addons.penalties.length>200)return false
  if(v.addons.classes.length>20 || Object.keys(v.addons.kartClasses).length>300)return false
  if(v.driverAccounts!==undefined && (!v.driverAccounts||typeof v.driverAccounts!=='object'||Array.isArray(v.driverAccounts)||Object.entries(v.driverAccounts).length>100||!Object.entries(v.driverAccounts).every(([name,id])=>v.driverNames!.includes(name)&&typeof id==='string'&&/^[0-9a-f-]{36}$/i.test(id))))return false
  return v.turns.every(t=>typeof t.driver==='string'&&Number.isFinite(t.startedAt)) &&
    v.pits.every(p=>typeof p.id==='string'&&Number.isFinite(p.enteredAt)) &&
    v.plan.every(p=>typeof p.id==='string'&&Number.isFinite(p.minutes))&&
    v.addons.penalties.every(p=>typeof p.id==='string'&&typeof p.kart==='string'&&['pending','served','cancelled'].includes(p.status))
}
