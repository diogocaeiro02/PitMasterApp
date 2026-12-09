// Arquivo local das sessões. Não sincroniza computadores.
import type { TimingState } from './timing/types'
import type { TimedLap } from './pace'
import type { RaceNotice } from './raceControl'
import type { ActualTurn } from './strategy'
import type { PitVisit } from './pit'
import type { RaceAddons } from './raceAddons'

export type SessionSample = {
  at: number
  selectedPosition: number|null
  laps: number|null
  racerCount: number
  remainingSeconds: number|null
}
export type ArchivedSession = {
  key: string; raceId: string; sessionId: string; sessionName: string
  raceName:string; track:string; source:'live'|'import'|'manual'
  startedAt:number; updatedAt:number; finishedAt:number|null
  selectedKart:string; teamName:string
  lapHistory:TimedLap[]; passages:TimingState['passages']; notices:RaceNotice[]; samples:SessionSample[]
  turns:ActualTurn[]; pits:PitVisit[]
  latestRacers:TimingState['racers'];addonSnapshot?:RaceAddons
}
export type ArchivePayload = {
  raceId:string; raceName:string; sessionId:string; sessionName:string; track:string
  source:'live'|'import'|'manual'; selectedKart:string; teamName:string
  at:number; isFinished:boolean; timing:TimingState; turns:ActualTurn[]; pits:PitVisit[];addonSnapshot?:RaceAddons
}

const ORIGINAL_DB='pitmaster-local-archives-v1'
let activeDb=ORIGINAL_DB
const STORE='sessions'
let dbPromise:Promise<IDBDatabase>|null=null
// As sessões de cada conta ficam numa base IndexedDB separada.
export function setArchiveAccount(userId:string|null):void {
  const next=userId?`${ORIGINAL_DB}-${userId}`:ORIGINAL_DB
  if(next===activeDb)return
  const pending=dbPromise
  dbPromise=null
  activeDb=next
  if(pending)void pending.then(db=>db.close()).catch(()=>{})
}
function getDB():Promise<IDBDatabase>{
  if(dbPromise)return dbPromise
  if(typeof indexedDB==='undefined')return Promise.reject(new Error('Este navegador não disponibiliza IndexedDB.'))
  dbPromise=new Promise<IDBDatabase>((resolve,reject)=>{
    const request=indexedDB.open(activeDb,1)
    request.onupgradeneeded=()=>{
      const db=request.result
      if(!db.objectStoreNames.contains(STORE)){
        const store=db.createObjectStore(STORE,{keyPath:'key'})
        store.createIndex('by-race','raceId',{unique:false})
      }
    }
    request.onsuccess=()=>resolve(request.result)
    request.onerror=()=>reject(request.error??new Error('Não foi possível abrir o arquivo local.'))
    request.onblocked=()=>reject(new Error('Arquivo bloqueado por outra versão da aplicação.'))
  }).catch((error)=>{dbPromise=null;throw error})
  return dbPromise
}
function transaction<T>(db:IDBDatabase,mode:IDBTransactionMode,run:(store:IDBObjectStore)=>IDBRequest<T>):Promise<T>{
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(STORE,mode)
    const request=run(tx.objectStore(STORE))
    let result:T|undefined
    request.onsuccess=()=>{result=request.result}
    request.onerror=()=>reject(request.error??new Error('Não foi possível guardar a sessão.'))
    tx.oncomplete=()=>resolve(result as T)
    tx.onerror=()=>reject(tx.error??new Error('A operação de arquivo falhou.'))
    tx.onabort=()=>reject(tx.error??new Error('Arquivo local interrompido.'))
  })
}
export function mergeArchivedSession(old:ArchivedSession|null,p:ArchivePayload):ArchivedSession {
  const key=`${p.raceId}:${p.sessionId}`
  if(!old){
    old={key,raceId:p.raceId,sessionId:p.sessionId,sessionName:p.sessionName,raceName:p.raceName,
      track:p.track,source:p.source,startedAt:p.at,updatedAt:p.at,finishedAt:null,
      selectedKart:p.selectedKart,teamName:p.teamName,lapHistory:[],passages:[],notices:[],samples:[],turns:[],pits:[],latestRacers:[]}
  }
  const laps=new Map(old.lapHistory.map(l=>[l.id,l] as const))
  for(const l of p.timing.lapHistory){if(!laps.has(l.id))laps.set(l.id,l)}
  const passages=new Map((old.passages??[]).map(p=>[p.id,p] as const))
  for(const pass of p.timing.passages??[]){if(!passages.has(pass.id))passages.set(pass.id,pass)}
  const notices=new Map(old.notices.map(n=>[n.id,n] as const))
  for(const n of p.timing.raceControl){if(!notices.has(n.id))notices.set(n.id,n)}
  const myKart=p.selectedKart||old.selectedKart
  const our=p.timing.racers.find(r=>r.kart===myKart)
  const lastSample=old.samples.at(-1)
  const changed= lastSample?.selectedPosition!== (our?.position??null) || lastSample?.laps!==(our?.laps??null)
  const addSample=!lastSample||p.at-lastSample.at>=15_000||changed
  const sample:SessionSample={at:p.at,selectedPosition:our?.position??null,laps:our?.laps??null,racerCount:p.timing.racers.length,remainingSeconds:p.timing.meta?.timeLeftSeconds??null}
  return {...old,sessionName:p.sessionName||old.sessionName,track:p.track||old.track,
    source:p.source,selectedKart:myKart,teamName:p.teamName||old.teamName,updatedAt:Math.max(old.updatedAt,p.at),
    finishedAt:old.finishedAt??(p.isFinished?p.at:null),
    lapHistory:[...laps.values()].sort((a,b)=>a.receivedAt-b.receivedAt).slice(-20000),
    passages:[...passages.values()].sort((a,b)=>a.receivedAt-b.receivedAt).slice(-20000),
    notices:[...notices.values()].slice(-1000),
    samples:(addSample?[...old.samples,sample]:old.samples).slice(-3000),
    turns:p.turns.length?p.turns:old.turns,pits:p.pits.length?p.pits:old.pits,
    latestRacers:p.timing.racers.length?p.timing.racers:old.latestRacers,addonSnapshot:p.addonSnapshot??old.addonSnapshot}
}
let writeQueue:Promise<unknown>=Promise.resolve()
export function archiveSession(p:ArchivePayload):Promise<void>{
  const write=async()=>{
    const db=await getDB()
    const key=`${p.raceId}:${p.sessionId}`
    const previous=await transaction<ArchivedSession|undefined>(db,'readonly',s=>s.get(key))
    const record=mergeArchivedSession(previous??null,p)
    await transaction<IDBValidKey>(db,'readwrite',s=>s.put(record))
  }
  const result=writeQueue.then(write,write)
  writeQueue=result.catch(()=>{})
  return result
}
export async function listArchivedSessions(raceId:string):Promise<ArchivedSession[]>{
  const db=await getDB()
  const records=await transaction<ArchivedSession[]>(db,'readonly',s=>s.index('by-race').getAll(raceId))
  return records.sort((a,b)=>b.updatedAt-a.updatedAt)
}
export async function removeArchivedSession(key:string):Promise<void>{
  const db=await getDB()
  await transaction<undefined>(db,'readwrite',s=>s.delete(key))
}
export async function removeArchivedRace(raceId:string):Promise<number>{
  await writeQueue
  const db=await getDB()
  const keys=await transaction<IDBValidKey[]>(db,'readonly',s=>s.index('by-race').getAllKeys(raceId))
  if(!keys.length)return 0
  await new Promise<void>((resolve,reject)=>{
    const tx=db.transaction(STORE,'readwrite')
    const store=tx.objectStore(STORE)
    for(const key of keys)store.delete(key)
    tx.oncomplete=()=>resolve()
    tx.onerror=()=>reject(tx.error??new Error('Não foi possível apagar os arquivos.'))
    tx.onabort=()=>reject(tx.error??new Error('Eliminação interrompida.'))
  })
  return keys.length
}

export function downloadArchive(record:ArchivedSession):void{
  const text=JSON.stringify({...record,exportedAt:new Date().toISOString(),exportVersion:1},null,2)
  const url=URL.createObjectURL(new Blob([text],{type:'application/json'}))
  const a=document.createElement('a');a.href=url;a.download=`pitmaster-sessao-${record.raceId}-${record.sessionId.replace(/[^\w-]/g,'-')}.json`
  document.body.appendChild(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1200)
}

export async function exportAllArchivedSessions():Promise<ArchivedSession[]> {
  const db=await getDB()
  return transaction<ArchivedSession[]>(db,'readonly',s=>s.getAll())
}

export async function restoreArchivedSessions(records:ArchivedSession[]):Promise<void> {
  const db=await getDB()
  for(const record of records){
    if(!record || typeof record.raceId!=='string' || typeof record.sessionId!=='string' ||
      record.key!==`${record.raceId}:${record.sessionId}` || !Array.isArray(record.lapHistory) ||
      !Array.isArray(record.passages) || !Array.isArray(record.samples)){
      throw new Error('Uma sessão do arquivo tem um formato inválido.')
    }
  }
  await new Promise<void>((resolve,reject)=>{
    const tx=db.transaction(STORE,'readwrite')
    const store=tx.objectStore(STORE)
    for(const record of records)store.put(record)
    tx.oncomplete=()=>resolve()
    tx.onerror=()=>reject(tx.error??new Error('Falha ao restaurar o arquivo.'))
    tx.onabort=()=>reject(tx.error??new Error('Restauro interrompido.'))
  })
}
