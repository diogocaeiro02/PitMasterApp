import {useEffect,useRef,useState} from 'react'
import {Cloud,RefreshCw,ShieldAlert} from 'lucide-react'
import {readTeamRace,pushTeamRace,type TeamRace} from './team.ts'
import type {RaceProfile} from '../races.ts'

export type TeamPayload={schema:1;universal:unknown;phases:unknown;drivers:unknown;strategy:unknown;
 pitVisits:unknown;raceAddons:unknown;selectedKart:string;followedRivals:string[];sessionStorageData:Record<string,string>}
function validPayload(value:unknown):value is TeamPayload{
 if(!value||typeof value!=='object')return false
 const v=value as Partial<TeamPayload>
 return v.schema===1&&typeof v.universal==='object'&&!!v.universal&&typeof v.phases==='object'&&!!v.phases&&
  typeof v.drivers==='object'&&!!v.drivers&&typeof v.strategy==='object'&&!!v.strategy&&Array.isArray(v.pitVisits)&&
  typeof v.raceAddons==='object'&&!!v.raceAddons&&typeof v.selectedKart==='string'&&Array.isArray(v.followedRivals)&&
  !!v.sessionStorageData&&typeof v.sessionStorageData==='object'&&!Array.isArray(v.sessionStorageData)&&Object.keys(v.sessionStorageData).length<120
}
export function TeamSync({profile,payload,canEdit,disabled,onApply,onSynced}: {
 profile:RaceProfile;payload:TeamPayload;canEdit:boolean;disabled:boolean;
 onApply:(profile:RaceProfile,payload:TeamPayload)=>void;onSynced?:(race:TeamRace)=>void
}){
 const [status,setStatus]=useState<'connecting'|'syncing'|'readonly'|'conflict'|'error'>('connecting')
 const [message,setMessage]=useState('A ligar à equipa…')
 const localRef=useRef({profile,payload})
 const applyRef=useRef(onApply)
 const savedRef=useRef<string|null>(null)
 const versionRef=useRef(0)
 const stopUntilRef=useRef(0)
 const busyRef=useRef(false)
 const pausedRef=useRef(false)
 const disabledRef=useRef(disabled)
 const canEditRef=useRef(canEdit)
 const syncRef=useRef(onSynced)
 useEffect(()=>{localRef.current={profile,payload}},[profile,payload])
 useEffect(()=>{applyRef.current=onApply},[onApply])
 useEffect(()=>{syncRef.current=onSynced},[onSynced])
 useEffect(()=>{disabledRef.current=disabled},[disabled])
 useEffect(()=>{canEditRef.current=canEdit},[canEdit])
 useEffect(()=>{
  let cancelled=false
  savedRef.current=null;versionRef.current=0;pausedRef.current=false;setStatus('connecting')
  const applyRemote=(race:TeamRace)=>{
    if(!validPayload(race.snapshot))return false
    const remoteProfile={...race.meta,teamId:race.team_id}
    const serialized=JSON.stringify({profile:remoteProfile,payload:race.snapshot})
    savedRef.current=serialized;versionRef.current=race.version
    stopUntilRef.current=Date.now()+2400
    applyRef.current(remoteProfile,race.snapshot)
    syncRef.current?.(race)
    setStatus(canEditRef.current?'syncing':'readonly')
    setMessage(canEditRef.current?'Dados da equipa sincronizados.':'Acesso de consulta · Atualizações automáticas.')
    return true
  }
  async function poll(){
   if(busyRef.current||cancelled||disabledRef.current)return
   busyRef.current=true
   try{
    const remote=await readTeamRace(profile.id)
    if(cancelled)return
    if(!remote){setStatus('error');setMessage('A prova já não está disponível nesta equipa.');pausedRef.current=true;return}
    const local=JSON.stringify(localRef.current)
    if(savedRef.current===null){
      versionRef.current=remote.version
      if(validPayload(remote.snapshot)){
        applyRemote(remote)
      }else if(canEditRef.current){
        const created=await pushTeamRace(profile.id,remote.version,localRef.current.profile,localRef.current.payload)
        if(created){savedRef.current=JSON.stringify(localRef.current);versionRef.current=created.version;setStatus('syncing');setMessage('Prova publicada para toda a equipa.');syncRef.current?.(created)}
        else{setStatus('conflict');pausedRef.current=true;setMessage('A prova foi alterada noutro dispositivo. Recarrega os dados.')} 
      }else{setStatus('readonly');setMessage('À espera da publicação inicial pelo gestor da equipa.')}
      return
    }
    if(pausedRef.current)return
    if(remote.version>versionRef.current){
      if(local!==savedRef.current&&Date.now()>stopUntilRef.current){pausedRef.current=true;setStatus('conflict');setMessage('Há alterações simultâneas. Não sobrescrevemos os dados da equipa.');return}
      applyRemote(remote);return
    }
    if(Date.now()<stopUntilRef.current)return
    if(local!==savedRef.current&&canEditRef.current){
      const changed=await pushTeamRace(profile.id,versionRef.current,localRef.current.profile,localRef.current.payload)
      if(!changed){pausedRef.current=true;setStatus('conflict');setMessage('Outra pessoa editou esta prova. Escolhe receber os dados antes de continuar.');return}
      savedRef.current=local;versionRef.current=changed.version;syncRef.current?.(changed);setStatus('syncing');setMessage('Estratégia guardada na equipa.')
    }else if(local!==savedRef.current&&!canEditRef.current){setStatus('readonly');setMessage('Só gestores podem publicar alterações. Estás em modo de consulta.')}
   }catch(error){if(!cancelled){setStatus('error');setMessage(error instanceof Error?error.message:'Não foi possível sincronizar com a equipa.')}}
   finally{busyRef.current=false}
  }
  void poll()
  const timer=window.setInterval(()=>{void poll()},3500)
  return ()=>{cancelled=true;window.clearInterval(timer)}
 },[profile.id])
 async function receive(){
  if(busyRef.current)return
  if(!window.confirm('Substituir os dados locais desta prova pela versão partilhada da equipa? Faz backup primeiro se tiveres alterações locais importantes.'))return
  busyRef.current=true
  try{
   const latest=await readTeamRace(profile.id)
   if(!latest||!validPayload(latest.snapshot))throw new Error('Sem dados partilhados para receber.')
   const remoteProfile={...latest.meta,teamId:latest.team_id}
   savedRef.current=JSON.stringify({profile:remoteProfile,payload:latest.snapshot})
   versionRef.current=latest.version;pausedRef.current=false;stopUntilRef.current=Date.now()+2400
   applyRef.current(remoteProfile,latest.snapshot);setStatus(canEdit?'syncing':'readonly');setMessage('Dados mais recentes recebidos.')
  }catch(error){setStatus('error');setMessage(error instanceof Error?error.message:'Erro ao receber dados.')}
  finally{busyRef.current=false}
 }
 return <div className={`pmTeamSync pmTeamSync--${status}`} role="status">
  <span><Cloud size={16}/> {status==='syncing'?'Equipa sincronizada':status==='readonly'?'Consulta da equipa':status==='conflict'?'Conflito de edições':status==='error'?'Sem ligação à equipa':'A ligar à equipa…'}</span>
  <small>{message}</small>
  {(status==='conflict'||status==='error')&&<button type="button" onClick={()=>void receive()}><RefreshCw size={15}/> Receber dados</button>}
  {!canEdit&&<ShieldAlert size={16} aria-label="Apenas leitura"/>}
 </div>
}
