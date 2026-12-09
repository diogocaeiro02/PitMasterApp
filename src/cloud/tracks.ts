import {cloudConfig,refreshCloudSession,type CloudSession,type CloudConfig} from './room.ts'
import type {TimingProvider} from '../timing/types.ts'

export type TrackCatalogEntry={id:string;name:string;layout_name:string;location:string;provider:TimingProvider;source_url:string;notes:string;created_by:string;updated_at:string}
export type TrackDraft=Pick<TrackCatalogEntry,'name'|'layout_name'|'location'|'provider'|'source_url'|'notes'>
const env=(import.meta as ImportMeta&{env?:Record<string,string|undefined>}).env??{}
const config=cloudConfig(env)
async function session():Promise<{config:CloudConfig;session:CloudSession}>{
 if(!config)throw new Error('O Supabase não está configurado.')
 const active=await refreshCloudSession(config,sessionStorage)
 if(!active)throw new Error('Volta a iniciar sessão para aceder à biblioteca.')
 return {config,session:active}
}
async function request<T>(path:string,method='GET',body?:unknown):Promise<T>{
 const {config,session:active}=await session()
 const response=await fetch(config.url+path,{method,headers:{apikey:config.key,Authorization:'Bearer '+active.accessToken,'Content-Type':'application/json',Prefer:'return=representation'},body:body===undefined?undefined:JSON.stringify(body)})
 const data:unknown=await response.json().catch(()=>null)
 if(!response.ok){const error=data as {message?:string;error?:string}|null;throw new Error(error?.message||error?.error||`Erro da biblioteca de pistas (${response.status}).`)}
 return data as T
}
export async function listTracks():Promise<TrackCatalogEntry[]>{return request('/rest/v1/pitmaster_tracks?select=id,name,layout_name,location,provider,source_url,notes,created_by,updated_at&order=name.asc&limit=250')}
export function validateTrack(draft:TrackDraft):TrackDraft{
 const clean={name:draft.name.trim().replace(/\s+/g,' '),layout_name:draft.layout_name.trim()||'Principal',location:draft.location.trim(),provider:draft.provider,source_url:draft.source_url.trim(),notes:draft.notes.trim()}
 if(clean.name.length<3||clean.name.length>90)throw new Error('O nome da pista deve ter entre 3 e 90 caracteres.')
 if(clean.layout_name.length<2||clean.layout_name.length>70||clean.location.length>120||clean.notes.length>500)throw new Error('Um dos campos ultrapassa o tamanho permitido.')
 if(!['manual','apex','racefacer'].includes(clean.provider))throw new Error('Fornecedor de Live Timing inválido.')
 if(clean.source_url){let url:URL;try{url=new URL(clean.source_url)}catch{throw new Error('Insere um endereço de cronometragem válido.')}
  if(!['https:','wss:'].includes(url.protocol)||!!url.username||!!url.password||url.hash||clean.source_url.length>600)throw new Error('Utiliza apenas URL HTTPS/WSS, sem credenciais nem fragmentos.')}
 return clean
}
export async function saveTrack(draft:TrackDraft,userId:string,id?:string):Promise<TrackCatalogEntry>{
 const clean=validateTrack(draft)
 const data=await request<TrackCatalogEntry[]>(id?`/rest/v1/pitmaster_tracks?id=eq.${encodeURIComponent(id)}&select=*`:'/rest/v1/pitmaster_tracks?select=*',id?'PATCH':'POST',id?clean:{...clean,created_by:userId})
 if(!data[0])throw new Error('A pista não foi guardada. Confirma que tens permissões de administrador.')
 return data[0]
}
