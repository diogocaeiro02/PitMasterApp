import {cloudConfig,refreshCloudSession,type CloudSession,type CloudConfig} from './room.ts'
import type {RaceProfile} from '../races.ts'

export type TeamRole='owner'|'manager'|'pilot'|'viewer'
export type Team={id:string;name:string;created_by:string;created_at:string;logo_path:string|null}
export type TeamMembership={team_id:string;user_id:string;role:TeamRole}
export type TeamRace={id:string;team_id:string;created_by:string;meta:RaceProfile;snapshot:Record<string,unknown>;version:number;updated_at:string}
export type TeamPilot={id:string;display_name:string;pilot_username:string|null;avatar_path:string|null}
export const TEAM_SELECTED_PREFIX='pm32:team:'

const env=(import.meta as ImportMeta&{env?:Record<string,string|undefined>}).env??{}
const config=cloudConfig(env)

async function authorized():Promise<{config:CloudConfig;session:CloudSession}>{
 if(!config)throw new Error('Supabase não configurado.')
 const session=await refreshCloudSession(config,sessionStorage)
 if(!session)throw new Error('Inicia sessão novamente para usar as equipas.')
 return {config,session}
}
async function call<T>(path:string,init:RequestInit={}):Promise<T>{
 const {config,session}=await authorized()
 const response=await fetch(config.url+path,{...init,headers:{apikey:config.key,Authorization:'Bearer '+session.accessToken,'Content-Type':'application/json',...init.headers}})
 const body:unknown=response.status===204?null:await response.json().catch(()=>null)
 if(!response.ok){const err=body as {message?:string;error?:string;hint?:string}|null;throw new Error(err?.message||err?.error||`Erro na equipa (${response.status}).`)}
 return body as T
}
export async function listTeams():Promise<{teams:Team[];memberships:TeamMembership[];pilots:TeamPilot[]}>{
 const [teams,memberships,pilots]=await Promise.all([
  call<Team[]>('/rest/v1/pitmaster_teams?select=id,name,created_by,created_at,logo_path&order=created_at.asc&limit=100'),
  call<TeamMembership[]>('/rest/v1/pitmaster_team_members?select=team_id,user_id,role&limit=1000'),
  call<TeamPilot[]>('/rest/v1/pitmaster_profiles?select=id,display_name,pilot_username,avatar_path&limit=1000')
 ])
 return {teams,memberships,pilots}
}
export async function createTeam(name:string,userId:string):Promise<Team>{
 const value=name.trim().replace(/\s+/g,' ')
 if(value.length<3||value.length>80)throw new Error('O nome da equipa deve ter entre 3 e 80 caracteres.')
 const result=await call<Team[]>('/rest/v1/pitmaster_teams?select=id,name,created_by,created_at,logo_path',{
  method:'POST',headers:{Prefer:'return=representation'},body:JSON.stringify({name:value,created_by:userId})
 })
 if(!result[0])throw new Error('Não foi possível criar a equipa.')
 return result[0]
}
export async function addTeamMember(teamId:string,email:string,role:TeamRole):Promise<void>{
 if(role==='owner')throw new Error('Não é possível adicionar outro proprietário.')
 const clean=email.trim().toLowerCase()
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean))throw new Error('Introduz um email válido.')
 await call('/rest/v1/rpc/pitmaster_add_team_member',{method:'POST',body:JSON.stringify({p_team_id:teamId,p_email:clean,p_role:role})})
}
export async function listTeamRaces():Promise<TeamRace[]>{
 return call<TeamRace[]>('/rest/v1/pitmaster_team_races?select=id,team_id,created_by,meta,version,updated_at&order=created_at.desc&limit=200') as Promise<TeamRace[]>
}
export async function readTeamRace(id:string):Promise<TeamRace|null>{
 const values=await call<TeamRace[]>(`/rest/v1/pitmaster_team_races?id=eq.${encodeURIComponent(id)}&select=id,team_id,created_by,meta,snapshot,version,updated_at&limit=1`)
 return values[0]??null
}
export async function createTeamRace(teamId:string,profile:RaceProfile,userId:string):Promise<TeamRace>{
 const result=await call<TeamRace[]>('/rest/v1/pitmaster_team_races?select=id,team_id,created_by,meta,snapshot,version,updated_at',{
  method:'POST',headers:{Prefer:'return=representation'},body:JSON.stringify({id:profile.id,team_id:teamId,created_by:userId,meta:profile})
 })
 if(!result[0])throw new Error('Não foi possível criar a prova da equipa.')
 return result[0]
}
export async function removeTeamRace(id:string):Promise<void>{
 const result=await call<Array<{id:string}>>(`/rest/v1/pitmaster_team_races?id=eq.${encodeURIComponent(id)}&select=id`,{method:'DELETE',headers:{Prefer:'return=representation'}})
 if(result.length!==1||result[0].id!==id)throw new Error('A prova não foi apagada na cloud. Confirma as permissões e tenta novamente.')
}
export async function pushTeamRace(id:string,expectedVersion:number,profile:RaceProfile,snapshot:Record<string,unknown>):Promise<TeamRace|null>{
 const payload={meta:profile,snapshot,version:expectedVersion+1,updated_at:new Date().toISOString()}
 const values=await call<TeamRace[]>(`/rest/v1/pitmaster_team_races?id=eq.${encodeURIComponent(id)}&version=eq.${expectedVersion}&select=id,team_id,created_by,meta,snapshot,version,updated_at`,{
  method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify(payload)
 })
 return values[0]??null
}
export function canManageTeam(roles:TeamMembership[],teamId:string,userId:string):boolean{
 return roles.some(r=>r.team_id===teamId&&r.user_id===userId&&['owner','manager'].includes(r.role))
}


/* Identity of the team, shared securely with its members only. Raw SVG and user
   supplied links are deliberately not accepted as image URLs. */
const TEAM_LOGO_BUCKET='pitmaster-team-logos'
const TEAM_ID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
function teamPath(id:string){if(!TEAM_ID.test(id))throw new Error('Equipa inválida.');return `${id}/logo.webp`}
async function logoBlob(file:File):Promise<Blob>{
 if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw new Error('Escolhe um PNG, JPG ou WebP.')
 if(file.size>5*1024*1024)throw new Error('O ficheiro original não pode ultrapassar 5 MB.')
 const bitmap=await createImageBitmap(file).catch(()=>{throw new Error('Não foi possível ler esta imagem.')})
 try{
  const canvas=document.createElement('canvas')
  canvas.width=640;canvas.height=640
  const ctx=canvas.getContext('2d')
  if(!ctx)throw new Error('Este navegador não suporta o processamento da imagem.')
  const factor=Math.min(560/bitmap.width,560/bitmap.height)
  const width=bitmap.width*factor,height=bitmap.height*factor
  ctx.clearRect(0,0,640,640)
  ctx.drawImage(bitmap,(640-width)/2,(640-height)/2,width,height)
  const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(result=>result?resolve(result):reject(new Error('Não foi possível converter o logo.')),'image/webp',.88))
  if(blob.type!=='image/webp'||blob.size>1572864)throw new Error('Não foi possível otimizar o logo. Experimenta um ficheiro mais pequeno.')
  return blob
 }finally{bitmap.close()}
}
export async function uploadTeamLogo(teamId:string,file:File):Promise<void>{
 const path=teamPath(teamId)
 const blob=await logoBlob(file)
 const {config,session}=await authorized()
 const response=await fetch(`${config.url}/storage/v1/object/${TEAM_LOGO_BUCKET}/${path}`,{
  method:'POST',headers:{apikey:config.key,Authorization:`Bearer ${session.accessToken}`,'Content-Type':'image/webp','x-upsert':'true','cache-control':'3600'},body:blob
 })
 if(!response.ok){const detail=await response.json().catch(()=>({})) as {message?:string;error?:string}
  throw new Error(detail.message||detail.error||`O logo não foi carregado (${response.status}).`)}
 const changed=await call<Team[]>(`/rest/v1/pitmaster_teams?id=eq.${encodeURIComponent(teamId)}&select=id,logo_path`,{
  method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({logo_path:path})
 })
 if(!changed[0])throw new Error('Logo carregado, mas não associado à equipa. Verifica as permissões.')
}
export async function removeTeamLogo(teamId:string):Promise<void>{
 teamPath(teamId)
 const changed=await call<Team[]>(`/rest/v1/pitmaster_teams?id=eq.${encodeURIComponent(teamId)}&select=id,logo_path`,{
  method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({logo_path:null})
 })
 if(!changed[0])throw new Error('Não foi possível remover o logo das definições da equipa.')
 const {config,session}=await authorized()
 const response=await fetch(`${config.url}/storage/v1/object/${TEAM_LOGO_BUCKET}/${teamPath(teamId)}`,{
  method:'DELETE',headers:{apikey:config.key,Authorization:`Bearer ${session.accessToken}`}
 })
 if(!response.ok&&response.status!==404){
  // O logo deixa de ser mostrado aos membros mesmo que a remoção física falhe.
  throw new Error('O logo deixou de ser apresentado, mas a limpeza do ficheiro não ficou confirmada.')
 }
}
export async function signedTeamLogoUrl(path:string|null|undefined):Promise<string|null>{
 if(!path)return null
 const teamId=path.split('/')[0]
 if(path!==teamPath(teamId))return null
 const {config,session}=await authorized()
 const response=await fetch(`${config.url}/storage/v1/object/sign/${TEAM_LOGO_BUCKET}/${path}`,{
  method:'POST',headers:{apikey:config.key,Authorization:`Bearer ${session.accessToken}`,'Content-Type':'application/json'},
  body:JSON.stringify({expiresIn:3600})
 })
 if(!response.ok)return null
 const data=await response.json() as {signedURL?:string;signedUrl?:string}
 const signed=data.signedURL||data.signedUrl||''
 if(signed.startsWith('/object/sign/'))return config.url+'/storage/v1'+signed
 if(signed.startsWith('/storage/v1/object/sign/'))return config.url+signed
 if(signed.startsWith('https://'))return new URL(signed).origin===new URL(config.url).origin?signed:null
 return null
}
