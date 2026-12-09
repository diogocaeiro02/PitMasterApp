import {exportAllArchivedSessions,restoreArchivedSessions,type ArchivedSession} from './sessionArchive.ts'

export type LocalBackup={format:'pitmaster-local-backup';version:1;createdAt:string;storage:Record<string,string>;archives:ArchivedSession[]}

export function validateBackup(input:unknown):LocalBackup {
  if(!input || typeof input!=='object')throw new Error('O ficheiro não é um backup do Pitmaster.')
  const value=input as Partial<LocalBackup>
  if(value.format!=='pitmaster-local-backup'||value.version!==1 || !value.storage || typeof value.storage!=='object' || Array.isArray(value.storage) || !Array.isArray(value.archives)){
    throw new Error('Formato de backup não reconhecido.')
  }
  const entries=Object.entries(value.storage)
  if(entries.length>2000 || value.archives.length>1000 || entries.some(([key,raw])=>!key.startsWith('pitmaster-') || key.length>200 || typeof raw!=='string')){
    throw new Error('Este backup contém dados inválidos.')
  }
  for(const record of value.archives){
    if(!record || typeof record!=='object'||typeof record.raceId!=='string'||typeof record.sessionId!=='string'||record.key!==`${record.raceId}:${record.sessionId}` || !Array.isArray(record.lapHistory)||!Array.isArray(record.passages)||!Array.isArray(record.samples)){
      throw new Error('O arquivo inclui uma sessão inválida.')
    }
  }
  return value as LocalBackup
}

export async function makeLocalBackup(storage:Storage):Promise<LocalBackup>{
  const saved:Record<string,string>={}
  for(let index=0;index<storage.length;index++){
    const key=storage.key(index)
    if(key?.startsWith('pitmaster-'))saved[key]=storage.getItem(key)??''
  }
  return {format:'pitmaster-local-backup',version:1,createdAt:new Date().toISOString(),storage:saved,archives:await exportAllArchivedSessions()}
}

export async function restoreLocalBackup(input:unknown,storage:Storage):Promise<{keys:number;sessions:number}>{
  const backup=validateBackup(input)
  const old=new Map<string,string|null>()
  try {
    for(const [key,raw] of Object.entries(backup.storage)){
      old.set(key,storage.getItem(key))
      storage.setItem(key,raw)
    }
    await restoreArchivedSessions(backup.archives)
  }catch(error){
    for(const [key,prior] of old){
      if(prior===null)storage.removeItem(key)
      else storage.setItem(key,prior)
    }
    throw error
  }
  return {keys:Object.keys(backup.storage).length,sessions:backup.archives.length}
}

export function saveBackupFile(backup:LocalBackup):void {
  const url=URL.createObjectURL(new Blob([JSON.stringify(backup)],{type:'application/json'}))
  const element=document.createElement('a')
  element.href=url
  element.download=`pitmaster-backup-completo-${new Date().toISOString().slice(0,10)}.json`
  document.body.appendChild(element)
  element.click()
  element.remove()
  window.setTimeout(()=>URL.revokeObjectURL(url),1200)
}
