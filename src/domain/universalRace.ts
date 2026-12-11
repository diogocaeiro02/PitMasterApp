import type { RaceRules } from '../strategy'
import { EMPTY_RULES } from '../strategy.ts'
import type { TimingState } from '../timing/types'

export type SessionKind = 'unknown' | 'practice' | 'time-attack' | 'qualifying' | 'superqualifying' | 'sprint' | 'endurance' | 'custom'
export type SessionStatus = 'planned' | 'live' | 'finished'
export type UniversalSession = {
  id: string
  name: string
  kind: SessionKind | null // null = autodetect if available
  status: SessionStatus
  durationMinutes?: number | null // previsão opcional da duração desta sessão, nunca um relógio live
  kart?: string // kart atribuído a esta sessão, independente de outras qualificações
  order: number
  rules: RaceRules // every rule is optional; null means unknown, 0 is an explicit zero
  createdAt: number
  updatedAt: number
}
export type ConfigChange = {
  id: string; at: number; sessionId: string; type: 'create' | 'edit' | 'activate' | 'delete'
  description: string; before?: UniversalSession | null; after?: UniversalSession | null
}
export type UniversalRace = {
  schemaVersion: 2
  raceId: string
  sessions: UniversalSession[]
  activeSessionId: string | null
  changes: ConfigChange[]
}
export const UNIVERSAL_PREFIX = 'pitmaster-universal-v2-'
export const SESSION_KINDS: {value:SessionKind|null;label:string}[] = [
  {value:null,label:'Automático / por identificar'},
  {value:'practice',label:'Treinos livres'},
  {value:'time-attack',label:'Time Attack'},
  {value:'qualifying',label:'Qualificação'},
  {value:'superqualifying',label:'Superqualificação'},
  {value:'sprint',label:'Sprint'},
  {value:'endurance',label:'Endurance'},
  {value:'custom',label:'Personalizada'}
]
const isSessionKind = (k:unknown):k is SessionKind => typeof k==='string' && SESSION_KINDS.some(s=>s.value===k)
const keys = Object.keys(EMPTY_RULES) as (keyof RaceRules)[]
function cleanRules(value:unknown):RaceRules {
  const rules={...EMPTY_RULES}
  if(value && typeof value==='object'){
    const source=value as Record<string,unknown>
    for(const k of keys){
      const n=source[k]
      rules[k]=typeof n==='number' && Number.isFinite(n) && n>=0 ? n : null
    }
  }
  return rules
}
export function emptyUniversalRace(raceId:string):UniversalRace {
  return {schemaVersion:2,raceId,sessions:[],activeSessionId:null,changes:[]}
}
export function restoreUniversalRace(raw:string|null,raceId:string):UniversalRace {
  const empty=emptyUniversalRace(raceId)
  if(!raw) return empty
  try {
    const obj=JSON.parse(raw) as Partial<UniversalRace>
    if(obj?.schemaVersion!==2 || obj.raceId!==raceId || !Array.isArray(obj.sessions))return empty
    const seen=new Set<string>()
    const sessions=obj.sessions.slice(0,100).flatMap((s,order)=>{
      if(!s || typeof s.id!=='string' || seen.has(s.id) || s.id.length>120)return []
      seen.add(s.id)
      return [{id:s.id,name:typeof s.name==='string'?s.name.slice(0,100):'',
        kind:s.kind===null || isSessionKind(s.kind)?s.kind:null,
        status:s.status==='live'||s.status==='finished'?s.status:'planned' as SessionStatus,
        durationMinutes:typeof s.durationMinutes==='number' && Number.isFinite(s.durationMinutes) && s.durationMinutes>=1 && s.durationMinutes<=1440 ? s.durationMinutes : null,
        kart:typeof s.kart==='string'?s.kart.slice(0,12):'',
        order, rules:cleanRules(s.rules),createdAt:Number.isFinite(s.createdAt)?s.createdAt:0,
        updatedAt:Number.isFinite(s.updatedAt)?s.updatedAt:0}]
    })
    const activeSessionId=sessions.some(s=>s.id===obj.activeSessionId)?obj.activeSessionId!:null
    const changes=Array.isArray(obj.changes)?obj.changes.filter(c=>c&&typeof c.id==='string'&&typeof c.sessionId==='string'&&typeof c.description==='string'&&typeof c.at==='number'&&['create','edit','activate','delete'].includes(c.type)).slice(-200):[]
    return {...empty,sessions,activeSessionId,changes}
  }catch{return empty}
}
function change(data:UniversalRace, sessionId:string, type:ConfigChange['type'],description:string,now:number,before?:UniversalSession|null,after?:UniversalSession|null):ConfigChange[] {
  return [...data.changes,{id:`evt-${now}-${data.changes.length}`,at:now,sessionId,type,description, ...(before!==undefined?{before}:{}),...(after!==undefined?{after}:{})}].slice(-200)
}
export function addSession(data:UniversalRace,id:string,now=Date.now()):UniversalRace {
  if(data.sessions.some(s=>s.id===id) || data.sessions.length>=100)return data
  const session:UniversalSession={id,name:`Sessão ${data.sessions.length+1}`,kind:null,status:'planned',durationMinutes:null,kart:'',order:data.sessions.length,rules:{...EMPTY_RULES},createdAt:now,updatedAt:now}
  return {...data,sessions:[...data.sessions,session],activeSessionId:data.activeSessionId??id,changes:change(data,id,'create','Sessão criada sem configurações obrigatórias',now,null,session)}
}
const PHASE_ORDER:Partial<Record<SessionKind,number>>={practice:0,qualifying:1,superqualifying:2,'time-attack':2,sprint:3,endurance:3}
/** Insere uma fase antes de outra mais avançada, sem reordenar fases já existentes. */
export function phaseOrder(kind:SessionKind|null):number{return kind?PHASE_ORDER[kind]??99:99}
/** Planeia uma sessão sem alterar a sessão em acompanhamento nem desligar o feed. */
export function planSession(data:UniversalRace,id:string,kind:SessionKind|null,now=Date.now()):UniversalRace {
  const created=addSession(data,id,now)
  if(created===data)return data
  const base=SESSION_KINDS.find(item=>item.value===kind)?.label||'Sessão'
  const existing=new Set(data.sessions.map(item=>item.name.toLocaleLowerCase('pt-PT')))
  let suffix=data.sessions.filter(session=>session.kind===kind).length+1
  let name=suffix===1?base:`${base} ${suffix}`
  while(existing.has(name.toLocaleLowerCase('pt-PT'))){suffix+=1;name=`${base} ${suffix}`}
  const configured=created.sessions.map(session=>session.id===id?{...session,name,kind}:session)
  const latest=configured.find(session=>session.id===id)!
  const rest=configured.filter(session=>session.id!==id)
  const firstLater=rest.findIndex(session=>phaseOrder(session.kind)>phaseOrder(kind))
  const insertion=firstLater<0?rest.length:firstLater
  const sessions=[...rest.slice(0,insertion),latest,...rest.slice(insertion)].map((session,order)=>({...session,order}))
  return {...created,sessions,activeSessionId:data.activeSessionId,
    changes:created.changes.map(event=>event.sessionId===id&&event.type==='create'?{...event,description:`${name} adicionada à estrutura da prova`,after:sessions.find(s=>s.id===id)??null}:event)}
}

/** Reordena uma etapa planeada; nunca muda qual a sessão ativa. */
export function moveSession(data:UniversalRace,id:string,direction:-1|1,now=Date.now()):UniversalRace {
  const index=data.sessions.findIndex(s=>s.id===id), next=index+direction
  if(index<0||next<0||next>=data.sessions.length)return data
  const sessions=[...data.sessions]
  ;[sessions[index],sessions[next]]=[sessions[next],sessions[index]]
  const reordered=sessions.map((s,order)=>({...s,order}))
  return {...data,sessions:reordered,changes:change(data,id,'edit','Ordem das sessões alterada',now)}
}

export function editSession(data:UniversalRace,id:string,patch:Partial<Pick<UniversalSession,'name'|'kind'|'status'|'rules'|'durationMinutes'|'kart'>>,now=Date.now()):UniversalRace {
  if(!data.sessions.some(s=>s.id===id))return data
  const sessions=data.sessions.map(s=>s.id!==id?s:{...s,
    ...(patch.name!==undefined?{name:String(patch.name).slice(0,100)}:{}),
    ...(patch.kind!==undefined?{kind:patch.kind===null||isSessionKind(patch.kind)?patch.kind:null}:{}),
    ...(patch.status!==undefined?{status:patch.status}:{}),
    ...(patch.kart!==undefined?{kart:String(patch.kart).slice(0,12)}:{}),
    ...(patch.durationMinutes!==undefined?{durationMinutes:patch.durationMinutes===null?null:Number.isFinite(patch.durationMinutes)&&patch.durationMinutes>=1&&patch.durationMinutes<=1440?patch.durationMinutes:null}:{}),
    ...(patch.rules!==undefined?{rules:cleanRules(patch.rules)}:{}),updatedAt:now})
  return {...data,sessions,changes:change(data,id,'edit','Configuração da sessão alterada',now,data.sessions.find(s=>s.id===id)??null,sessions.find(s=>s.id===id)??null)}
}
export function activateSession(data:UniversalRace,id:string,now=Date.now()):UniversalRace {
  if(!data.sessions.some(s=>s.id===id)||data.activeSessionId===id)return data
  return {...data,activeSessionId:id,changes:change(data,id,'activate','Sessão selecionada',now)}
}
export function deleteSession(data:UniversalRace,id:string,now=Date.now()):UniversalRace {
  if(!data.sessions.some(s=>s.id===id))return data
  const sessions=data.sessions.filter(s=>s.id!==id).map((s,order)=>({...s,order}))
  return {...data,sessions,activeSessionId:data.activeSessionId===id?sessions[0]?.id??null:data.activeSessionId,
    changes:change(data,id,'delete','Sessão retirada da configuração (histórico mantido)',now,data.sessions.find(s=>s.id===id)??null,null)}
}
export function detectSessionKind(meta:TimingState['meta']):SessionKind {
  if(!meta)return 'unknown'
  if(meta.isEndurance)return 'endurance'
  // Ranking por tempo não identifica, por si só, a sessão.
  if(meta.rankingKey==='by_time')return 'time-attack'
  if(meta.rankingKey==='by_laps' || meta.rankingKey==='by_position')return 'sprint'
  return 'unknown'
}
export function effectiveSessionKind(session:UniversalSession|null,meta:TimingState['meta']):SessionKind {
  return session?.kind && session.kind!=='unknown'?session.kind:detectSessionKind(meta)
}
export function availableCapabilities(session:UniversalSession|null,meta:TimingState['meta']) {
  const r=session?.rules
  return {
    lapTiming:meta!==undefined,
    qualifyingByTime:meta?.rankingKey==='by_time',
    hasRaceDuration: r?.raceMinutes != null || meta?.timeLeftSeconds != null,
    pitTracking:meta?.hasPits===true,
    pitRequirements:r?.minPitStops != null,
    stintLimits:r?.minStintMinutes != null || r?.maxStintMinutes != null,
    stintAlerts:r?.maxStintMinutes != null,
    projection:r?.minPitStops != null && (r?.raceMinutes != null || meta?.timeLeftSeconds != null),
  }
}
