import {preparePicture} from './image.ts'
import {cloudConfig,refreshCloudSession,type CloudConfig,type CloudSession} from './room.ts'

/** Private per-pilot avatars. The browser never receives a service-role key. */
const BUCKET='pitmaster-pilot-avatars'
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export function pilotAvatarPath(id:string,extension:'webp'|'jpg'='webp'){
  if(!UUID.test(id))throw new Error('Identificador de utilizador inválido.')
  return `${id}/avatar.${extension}`
}
function validPath(path:string){
  const id=path.split('/')[0]
  return path===pilotAvatarPath(id,'webp')||path===pilotAvatarPath(id,'jpg')
}
async function authorized():Promise<{config:CloudConfig;session:CloudSession}>{
  const env=(import.meta as ImportMeta&{env?:Record<string,string|undefined>}).env??{}
  const config=cloudConfig(env)
  if(!config)throw new Error('O Supabase não está configurado.')
  const session=await refreshCloudSession(config,sessionStorage)
  if(!session)throw new Error('Inicia sessão novamente para editar a fotografia.')
  return {config,session}
}
async function updateAvatarPath(config:CloudConfig,session:CloudSession,id:string,path:string|null){
  const response=await fetch(`${config.url}/rest/v1/pitmaster_profiles?id=eq.${encodeURIComponent(id)}&select=id,avatar_path`,{
    method:'PATCH',headers:{apikey:config.key,Authorization:`Bearer ${session.accessToken}`,'Content-Type':'application/json',Prefer:'return=representation'},
    body:JSON.stringify({avatar_path:path})
  })
  const body=await response.json().catch(()=>null) as Array<{id?:string}>|{message?:string}|null
  if(!response.ok||!Array.isArray(body)||body.length!==1||body[0]?.id!==id)
    throw new Error(!Array.isArray(body)&&body?.message||'A fotografia não pôde ser associada ao perfil.')
}
export async function uploadPilotAvatar(id:string,file:File):Promise<void>{
  const prepared=await preparePicture(file,'avatar')
  const path=pilotAvatarPath(id,prepared.extension==='jpg'?'jpg':'webp')
  const blob=prepared.blob
  const {config,session}=await authorized()
  const result=await fetch(`${config.url}/storage/v1/object/${BUCKET}/${path}`,{
    method:'POST',headers:{apikey:config.key,Authorization:`Bearer ${session.accessToken}`,'Content-Type':prepared.mime,'x-upsert':'true','cache-control':'3600'},body:blob
  })
  if(!result.ok){const detail=await result.json().catch(()=>({})) as {message?:string;error?:string}
    throw new Error(detail.message||detail.error||`Falha ao carregar fotografia (${result.status}).`)}
  await updateAvatarPath(config,session,id,path)
}
export async function removePilotAvatar(id:string):Promise<void>{
  const {config,session}=await authorized()
  await updateAvatarPath(config,session,id,null)
  for(const path of [pilotAvatarPath(id,'webp'),pilotAvatarPath(id,'jpg')]){
  const response=await fetch(`${config.url}/storage/v1/object/${BUCKET}/${path}`,{
    method:'DELETE',headers:{apikey:config.key,Authorization:`Bearer ${session.accessToken}`}
  })
  if(!response.ok&&response.status!==404)
    throw new Error('A fotografia deixou de aparecer no perfil, mas o ficheiro antigo poderá continuar guardado.')
  }
}
export async function signedPilotAvatarUrl(path:string|null|undefined):Promise<string|null>{
  if(!path)return null
  try{if(!validPath(path))return null}catch{return null}
  const {config,session}=await authorized()
  const response=await fetch(`${config.url}/storage/v1/object/sign/${BUCKET}/${path}`,{
    method:'POST',headers:{apikey:config.key,Authorization:`Bearer ${session.accessToken}`,'Content-Type':'application/json'},
    body:JSON.stringify({expiresIn:1800})
  })
  if(!response.ok)return null
  const value=await response.json().catch(()=>null) as {signedURL?:string;signedUrl?:string}|null
  const signed=value?.signedURL||value?.signedUrl||''
  if(signed.startsWith('/object/sign/'))return config.url+'/storage/v1'+signed
  if(signed.startsWith('/storage/v1/object/sign/'))return config.url+signed
  if(signed.startsWith('https://')&&new URL(signed).origin===new URL(config.url).origin)return signed
  return null
}
