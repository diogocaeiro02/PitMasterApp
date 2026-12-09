import {cloudConfig,refreshCloudSession,type CloudConfig,type CloudSession} from './room.ts'

/** Private per-pilot avatars. The browser never receives a service-role key. */
const BUCKET='pitmaster-pilot-avatars'
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export function pilotAvatarPath(id:string){
  if(!UUID.test(id))throw new Error('Identificador de utilizador inválido.')
  return `${id}/avatar.webp`
}
function validPath(path:string){
  const id=path.split('/')[0]
  return path===pilotAvatarPath(id)
}
async function authorized():Promise<{config:CloudConfig;session:CloudSession}>{
  const env=(import.meta as ImportMeta&{env?:Record<string,string|undefined>}).env??{}
  const config=cloudConfig(env)
  if(!config)throw new Error('O Supabase não está configurado.')
  const session=await refreshCloudSession(config,sessionStorage)
  if(!session)throw new Error('Inicia sessão novamente para editar a fotografia.')
  return {config,session}
}
async function processImage(file:File):Promise<Blob>{
  // SVG is intentionally excluded. Most modern iPhones decode JPEG/HEIC in the browser.
  const types=['image/jpeg','image/png','image/webp','image/heic','image/heif']
  if(!types.includes(file.type.toLowerCase()))throw new Error('Usa uma fotografia JPG, PNG, WebP ou HEIC.')
  if(file.size>8*1024*1024)throw new Error('Escolhe uma fotografia com menos de 8 MB.')
  const img=await new Promise<HTMLImageElement>((resolve,reject)=>{
    const url=URL.createObjectURL(file)
    const image=new Image()
    image.onload=()=>{URL.revokeObjectURL(url);resolve(image)}
    image.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('Não foi possível abrir esta fotografia no navegador. Experimenta JPG.'))}
    image.src=url
  })
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=512
  const ctx=canvas.getContext('2d')
  if(!ctx)throw new Error('Este dispositivo não consegue processar a fotografia.')
  const side=Math.min(img.naturalWidth,img.naturalHeight)
  if(side<32)throw new Error('A fotografia tem resolução insuficiente.')
  ctx.drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,0,0,512,512)
  const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Falha ao preparar a fotografia.')),'image/webp',.84))
  if(blob.type!=='image/webp'||blob.size>1048576)throw new Error('Não foi possível otimizar a fotografia. Escolhe outra imagem.')
  return blob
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
  const path=pilotAvatarPath(id)
  const blob=await processImage(file)
  const {config,session}=await authorized()
  const result=await fetch(`${config.url}/storage/v1/object/${BUCKET}/${path}`,{
    method:'POST',headers:{apikey:config.key,Authorization:`Bearer ${session.accessToken}`,'Content-Type':'image/webp','x-upsert':'true','cache-control':'3600'},body:blob
  })
  if(!result.ok){const detail=await result.json().catch(()=>({})) as {message?:string;error?:string}
    throw new Error(detail.message||detail.error||`Falha ao carregar fotografia (${result.status}).`)}
  await updateAvatarPath(config,session,id,path)
}
export async function removePilotAvatar(id:string):Promise<void>{
  const path=pilotAvatarPath(id)
  const {config,session}=await authorized()
  await updateAvatarPath(config,session,id,null)
  const response=await fetch(`${config.url}/storage/v1/object/${BUCKET}/${path}`,{
    method:'DELETE',headers:{apikey:config.key,Authorization:`Bearer ${session.accessToken}`}
  })
  if(!response.ok&&response.status!==404)
    throw new Error('A fotografia deixou de aparecer no perfil, mas o ficheiro antigo poderá continuar guardado.')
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
