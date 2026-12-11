import {preparePicture} from './image.ts'
import {cloudConfig,refreshCloudSession,type CloudSession,type CloudConfig} from './room.ts'
import type {RaceProfile} from '../races.ts'

export type TeamRole='owner'|'manager'|'pilot'|'viewer'
export type Team={id:string;name:string;created_by:string;created_at:string;logo_path:string|null;description?:string;short_name?:string;primary_color?:string}
export type TeamMembership={team_id:string;user_id:string;role:TeamRole;nickname?:string;joined_at?:string}
export type TeamAuditEvent={id:number;team_id:string;actor_id:string|null;target_user_id:string|null;action:'member_added'|'member_removed'|'role_changed'|'nickname_changed'|'owner_transferred'|'identity_changed';details:Record<string,unknown>;created_at:string}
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
  call<Team[]>('/rest/v1/pitmaster_teams?select=id,name,created_by,created_at,logo_path,description,short_name,primary_color&order=created_at.asc&limit=100'),
  call<TeamMembership[]>('/rest/v1/pitmaster_team_members?select=team_id,user_id,role,nickname,joined_at&limit=1000'),
  call<TeamPilot[]>('/rest/v1/pitmaster_profiles?select=id,display_name,pilot_username,avatar_path&limit=1000')
 ])
 return {teams,memberships,pilots}
}
export async function createTeam(name:string,userId:string):Promise<Team>{
 const value=name.trim().replace(/\s+/g,' ')
 if(value.length<3||value.length>80)throw new Error('O nome da equipa deve ter entre 3 e 80 caracteres.')
 const result=await call<Team[]>('/rest/v1/pitmaster_teams?select=id,name,created_by,created_at,logo_path,description,short_name,primary_color',{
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
/** These checks guide the UI. The server independently rechecks permissions. */
export function canEditTeamMember(actor:TeamRole|undefined,target:TeamRole,change:'role'|'remove'|'nickname',isSelf=false):boolean{
 if(change==='nickname')return isSelf || actor==='owner' || actor==='manager'
 if(target==='owner')return false
 if(change==='remove' && isSelf)return true
 if(actor==='owner')return true
 return actor==='manager' && target!=='manager'
}
export function canGrantTeamRole(actor:TeamRole|undefined,role:TeamRole):boolean {
 if(role==='owner')return false
 return actor==='owner'||(actor==='manager'&&role!=='manager')
}
export async function updateTeamMember(teamId:string,userId:string,updates:{role?:TeamRole;nickname?:string;remove?:boolean}):Promise<void>{
 if(updates.role==='owner')throw new Error('A responsabilidade só pode ser transferida pelo responsável atual.')
 await call('/rest/v1/rpc/pitmaster_manage_member',{method:'POST',body:JSON.stringify({p_team_id:teamId,p_user_id:userId,p_role:updates.role??null,p_nickname:updates.nickname??null,p_remove:updates.remove===true})})
}
export async function transferTeamOwnership(teamId:string,targetId:string):Promise<void>{
 await call('/rest/v1/rpc/pitmaster_transfer_owner',{method:'POST',body:JSON.stringify({p_team_id:teamId,p_new_owner:targetId})})
}
export async function updateTeamIdentity(teamId:string,profile:{name:string;description:string;shortName:string;color:string}):Promise<void>{
 const clean=profile.name.trim().replace(/\s+/g,' ')
 if(clean.length<3||clean.length>80||profile.description.length>300||profile.shortName.length>12||!/^#[a-f0-9]{6}$/i.test(profile.color))throw new Error('Dados da equipa inválidos.')
 await call('/rest/v1/rpc/pitmaster_update_team_identity',{method:'POST',body:JSON.stringify({p_team_id:teamId,p_name:clean,p_description:profile.description,p_short_name:profile.shortName,p_color:profile.color})})
}
export async function listTeamAudit(teamId:string):Promise<TeamAuditEvent[]>{
 return call<TeamAuditEvent[]>(`/rest/v1/pitmaster_team_audit?team_id=eq.${encodeURIComponent(teamId)}&select=id,team_id,actor_id,target_user_id,action,details,created_at&order=created_at.desc&limit=60`)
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
function teamPath(id:string,extension:'webp'|'png'='webp'){if(!TEAM_ID.test(id))throw new Error('Equipa inválida.');return `${id}/logo.${extension}`}
export async function uploadTeamLogo(teamId:string,file:File):Promise<void>{
 const prepared=await preparePicture(file,'logo')
 const path=teamPath(teamId,prepared.extension==='png'?'png':'webp')
 const blob=prepared.blob
 const {config,session}=await authorized()
 const response=await fetch(`${config.url}/storage/v1/object/${TEAM_LOGO_BUCKET}/${path}`,{
  method:'POST',headers:{apikey:config.key,Authorization:`Bearer ${session.accessToken}`,'Content-Type':prepared.mime,'x-upsert':'true','cache-control':'3600'},body:blob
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
 for(const path of [teamPath(teamId,'webp'),teamPath(teamId,'png')]){
 const response=await fetch(`${config.url}/storage/v1/object/${TEAM_LOGO_BUCKET}/${path}`,{
  method:'DELETE',headers:{apikey:config.key,Authorization:`Bearer ${session.accessToken}`}
 })
 if(!response.ok&&response.status!==404){
  // O logo deixa de ser mostrado aos membros mesmo que a remoção física falhe.
  throw new Error('O logo deixou de ser apresentado, mas a limpeza do ficheiro não ficou confirmada.')
 }
 }
}
export async function signedTeamLogoUrl(path:string|null|undefined):Promise<string|null>{
 if(!path)return null
 const teamId=path.split('/')[0]
 if(path!==teamPath(teamId,'webp')&&path!==teamPath(teamId,'png'))return null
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
