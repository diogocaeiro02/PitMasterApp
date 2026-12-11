export type PenaltyType='time'|'stop-go'|'drive-through'|'next-pit'|'laps'|'other'
export type PenaltyStatus='pending'|'served'|'cancelled'
export type Penalty={id:string;kart:string;type:PenaltyType;amount:number|null;note:string;
  status:PenaltyStatus;issuedAt:number;servedAt:number|null;history:{at:number;status:PenaltyStatus}[]}
export type RaceAddons={schemaVersion:1;raceId:string;sessionId:string;
  classes:string[];kartClasses:Record<string,string>;penalties:Penalty[]}
export const ADDONS_PREFIX='pitmaster-session-addons-v1-'
export function addonsKey(raceId:string,sessionId:string|null){return ADDONS_PREFIX+encodeURIComponent(raceId)+'--'+encodeURIComponent(sessionId||'unassigned')}
export function freshAddons(raceId:string,sessionId:string|null):RaceAddons{
  return {schemaVersion:1,raceId,sessionId:sessionId||'unassigned',classes:[],kartClasses:{},penalties:[]}
}
export function restoreAddons(raw:string|null,raceId:string,sessionId:string|null):RaceAddons{
  const base=freshAddons(raceId,sessionId)
  if(!raw)return base
  try{
    const o=JSON.parse(raw) as RaceAddons
    if(o.schemaVersion!==1||o.raceId!==raceId||o.sessionId!==base.sessionId)return base
    const classes=Array.isArray(o.classes)?[...new Set(o.classes.filter((c):c is string=>typeof c==='string').map(c=>c.trim().slice(0,32)).filter(Boolean))].slice(0,20):[]
    const mapped=Object.fromEntries(Object.entries(o.kartClasses||{}).filter(([kart,c])=>/^[\w-]{1,16}$/.test(kart)&&typeof c==='string'&&classes.includes(c)))
    const types:PenaltyType[]=['time','stop-go','drive-through','next-pit','laps','other']
    const statuses:PenaltyStatus[]=['pending','served','cancelled']
    const penalties=Array.isArray(o.penalties)?o.penalties.filter(p=>p&&typeof p.id==='string'&&typeof p.kart==='string'&&types.includes(p.type)&&statuses.includes(p.status))
      .slice(-200).map(p=>({...p,id:p.id.slice(0,100),kart:p.kart.slice(0,16),amount:typeof p.amount==='number'&&Number.isFinite(p.amount)&&p.amount>=0?p.amount:null,
        note:typeof p.note==='string'?p.note.slice(0,250):'',issuedAt:Number.isFinite(p.issuedAt)?p.issuedAt:0,
        servedAt:Number.isFinite(p.servedAt)?p.servedAt:null,history:Array.isArray(p.history)?p.history.filter((h:{at:number;status:PenaltyStatus})=>Number.isFinite(h.at)&&statuses.includes(h.status)).slice(-30):[]})):[]
    return {...base,classes,kartClasses:mapped,penalties}
  }catch{return base}
}
export function addClass(data:RaceAddons,name:string):RaceAddons{
  const trimmed=name.trim().slice(0,32)
  return !trimmed||data.classes.some(c=>c.toLocaleLowerCase()===trimmed.toLocaleLowerCase())||data.classes.length>=20?data:
    {...data,classes:[...data.classes,trimmed]}
}
export function removeClass(data:RaceAddons,name:string):RaceAddons{
  return {...data,classes:data.classes.filter(c=>c!==name),kartClasses:Object.fromEntries(Object.entries(data.kartClasses).filter(([,c])=>c!==name))}
}
export function assignClass(data:RaceAddons,kart:string,name:string):RaceAddons{
  if(!/^[\w-]{1,16}$/.test(kart)||name&&!data.classes.includes(name))return data
  const kartClasses={...data.kartClasses}
  if(name)kartClasses[kart]=name;else delete kartClasses[kart]
  return {...data,kartClasses}
}
/** The most common classes can be assigned directly from standings without
 * forcing race setup. Any custom category must already be defined in Extras. */
export const QUICK_CATEGORIES=['PRO','AM'] as const
export function availableClasses(data:Pick<RaceAddons,'classes'>):string[]{
  const values=[...QUICK_CATEGORIES.map(preset=>data.classes.find(name=>name.toLocaleLowerCase('pt-PT')===preset.toLocaleLowerCase('pt-PT'))||preset),...data.classes]
  return values.filter((name,index)=>values.findIndex(other=>other.toLocaleLowerCase('pt-PT')===name.toLocaleLowerCase('pt-PT'))===index)
}
export function assignClassFromStandings(data:RaceAddons,kart:string,name:string):RaceAddons{
  if(!name)return assignClass(data,kart,'')
  const existing=data.classes.find(c=>c.toLocaleLowerCase('pt-PT')===name.toLocaleLowerCase('pt-PT'))
  if(existing)return assignClass(data,kart,existing)
  if(!QUICK_CATEGORIES.some(value=>value===name))return data
  return assignClass(addClass(data,name),kart,name)
}
export function categoryRank(racers:ReadonlyArray<{kart:string;position:number|null}>,kart:string,assignments:Record<string,string>){
  const category=assignments[kart]
  if(!category)return null
  const group=racers.filter(r=>assignments[r.kart]===category)
  const ours=group.find(r=>r.kart===kart)
  if(!ours||ours.position===null)return {category,rank:null,total:group.length}
  const rank=1+group.filter(r=>r.position!==null&&r.position<ours.position!).length
  return {category,rank,total:group.length}
}
export function addPenalty(data:RaceAddons,penalty:Omit<Penalty,'status'|'servedAt'|'history'>):RaceAddons{
  if(!penalty.kart.trim()||data.penalties.some(p=>p.id===penalty.id))return data
  return {...data,penalties:[...data.penalties,{...penalty,kart:penalty.kart.trim(),status:'pending' as PenaltyStatus,servedAt:null,history:[{at:penalty.issuedAt,status:'pending' as PenaltyStatus}]}].slice(-200)}
}
export function setPenaltyStatus(data:RaceAddons,id:string,status:PenaltyStatus,at:number):RaceAddons{
  if(!Number.isFinite(at))return data
  return {...data,penalties:data.penalties.map(p=>p.id===id&&p.status!==status?{
    ...p,status,servedAt:status==='served'?at:null,history:[...p.history,{at,status}]
  }:p)}
}
