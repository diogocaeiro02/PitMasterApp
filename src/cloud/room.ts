export type CloudConfig={url:string;key:string}
export type CloudSession={accessToken:string;refreshToken:string;expiresAt:number}
export type CloudRoomState={version:number;payload:Record<string,unknown>;updatedAt:string}
export type SaveResult={ok:boolean;conflict:boolean;version:number;state:Record<string,unknown>|null}

const SESSION_KEY='pitmaster-cloud-session-v1'
const ROOM_KEY='pitmaster-cloud-room-v2-'

export type CloudRoomLink={roomId:string;secret:string;sessionId:string}
export function readRoomLink(storage:Storage,raceId:string,localSessionId:string):CloudRoomLink|null{
  try{
    const raw=storage.getItem(ROOM_KEY+raceId+':'+localSessionId)
    if(!raw)return null
    const item=JSON.parse(raw) as CloudRoomLink
    return typeof item.roomId==='string'&&typeof item.secret==='string'&&typeof item.sessionId==='string'&&
      parseInvite(inviteCode(item.roomId,item.secret,item.sessionId))?item:null
  }catch{return null}
}
export function storeRoomLink(storage:Storage,raceId:string,localSessionId:string,link:CloudRoomLink|null):void{
  const key=ROOM_KEY+raceId+':'+localSessionId
  if(link)storage.setItem(key,JSON.stringify(link))
  else storage.removeItem(key)
}
function isPrivateKey(key:string):boolean{
  if(key.startsWith('sb_secret_'))return true
  const parts=key.split('.')
  if(parts.length!==3)return false
  try{
    const details=JSON.parse(atob(parts[1].replace(/-/g,'+').replace(/_/g,'/'))) as {role?:string}
    return details.role==='service_role'||details.role==='supabase_admin'
  }catch{return false}
}
export function cloudConfig(env:Record<string,string|undefined>):CloudConfig|null {
  const url=env.VITE_SUPABASE_URL?.trim().replace(/\/+$/,'')||''
  const key=env.VITE_SUPABASE_ANON_KEY?.trim()||''
  if(!url||!key||isPrivateKey(key))return null
  try{const parsed=new URL(url);if(parsed.protocol!=='https:'||parsed.username||parsed.password||parsed.search||parsed.hash)return null}
  catch{return null}
  return {url,key}
}
export function inviteCode(roomId:string,secret:string,sessionId:string):string{
  return [roomId,secret,encodeURIComponent(sessionId)].join('.')
}
export function parseInvite(raw:string):{roomId:string;secret:string;sessionId:string}|null{
  const match=/^([0-9a-f]{8}-[0-9a-f-]{27,28})\.([0-9a-f]{64})\.(.+)$/i.exec(raw.trim())
  if(!match)return null
  try{const sessionId=decodeURIComponent(match[3]);if(!sessionId||sessionId.length>100)return null;return {roomId:match[1],secret:match[2],sessionId}}
  catch{return null}
}
export function makeSecret():string{
  const bytes=new Uint8Array(32)
  crypto.getRandomValues(bytes)
  return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
}
export function readCloudSession(storage:Storage):CloudSession|null{
  try{const raw=storage.getItem(SESSION_KEY);if(!raw)return null;const item=JSON.parse(raw) as CloudSession
    return item&&typeof item.accessToken==='string'&&typeof item.refreshToken==='string'&&Number.isFinite(item.expiresAt)?item:null
  }catch{return null}
}
export function storeCloudSession(storage:Storage,session:CloudSession|null):void{
  if(!session){storage.removeItem(SESSION_KEY);return}
  storage.setItem(SESSION_KEY,JSON.stringify(session))
}
export function authFromRedirect(hash:string,storage:Storage):boolean {
  const values=new URLSearchParams(hash.replace(/^#/,''))
  const accessToken=values.get('access_token'),refreshToken=values.get('refresh_token')
  const expiresIn=Number(values.get('expires_in')||3600)
  if(!accessToken||!refreshToken||!Number.isFinite(expiresIn))return false
  storeCloudSession(storage,{accessToken,refreshToken,expiresAt:Date.now()+expiresIn*1000})
  return true
}

async function request(config:CloudConfig,path:string,init:RequestInit={},session?:CloudSession):Promise<unknown>{
  const response=await fetch(config.url+path,{...init,headers:{apikey:config.key,Authorization:`Bearer ${session?.accessToken||config.key}`,
    'Content-Type':'application/json',...init.headers}})
  const body:unknown=await response.json().catch(()=>null)
  if(!response.ok){const parsed=body as {message?:string;error?:string;hint?:string}|null
    throw new Error(parsed?.message||parsed?.error||`Servidor de sincronização: erro ${response.status}`)}
  return body
}
export async function sendLoginLink(config:CloudConfig,email:string,redirect:string):Promise<void>{
  if(!/^\S+@\S+\.\S+$/.test(email))throw new Error('Introduz um email válido.')
  const url=new URL(redirect)
  if(url.origin!==location.origin)throw new Error('O retorno tem de ser nesta aplicação.')
  await request(config,'/auth/v1/otp?redirect_to='+encodeURIComponent(redirect),{method:'POST',body:JSON.stringify({email,create_user:true})})
}
function requireCredentials(email:string,password:string):void{
  if(!/^\S+@\S+\.\S+$/.test(email.trim()))throw new Error('Introduz um email válido.')
  if(password.length<8)throw new Error('A palavra-passe deve ter pelo menos 8 caracteres.')
}
function sessionFromResponse(value:{access_token?:string;refresh_token?:string;expires_in?:number}):CloudSession|null{
  if(!value.access_token||!value.refresh_token||!Number.isFinite(value.expires_in)||!(value.expires_in!>0))return null
  return {accessToken:value.access_token,refreshToken:value.refresh_token,expiresAt:Date.now()+value.expires_in!*1000}
}
export async function signUpWithPassword(config:CloudConfig,email:string,password:string,redirect:string,storage:Storage):Promise<CloudSession|null>{
  requireCredentials(email,password)
  const url=new URL(redirect)
  if(url.origin!==location.origin)throw new Error('O retorno tem de ser nesta aplicação.')
  const result=await request(config,'/auth/v1/signup?redirect_to='+encodeURIComponent(redirect),{
    method:'POST',body:JSON.stringify({email:email.trim(),password})
  }) as {access_token?:string;refresh_token?:string;expires_in?:number}
  const next=sessionFromResponse(result)
  if(next)storeCloudSession(storage,next)
  return next
}
export async function signInWithPassword(config:CloudConfig,email:string,password:string,storage:Storage):Promise<CloudSession>{
  requireCredentials(email,password)
  const result=await request(config,'/auth/v1/token?grant_type=password',{
    method:'POST',body:JSON.stringify({email:email.trim(),password})
  }) as {access_token?:string;refresh_token?:string;expires_in?:number}
  const next=sessionFromResponse(result)
  if(!next)throw new Error('Não foi possível iniciar sessão.')
  storeCloudSession(storage,next)
  return next
}
export async function refreshCloudSession(config:CloudConfig,storage:Storage):Promise<CloudSession|null>{
  const session=readCloudSession(storage)
  if(!session)return null
  if(session.expiresAt-Date.now()>60_000)return session
  const value=await request(config,'/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:session.refreshToken})}) as
    {access_token:string;refresh_token:string;expires_in:number}
  const next={accessToken:value.access_token,refreshToken:value.refresh_token,expiresAt:Date.now()+value.expires_in*1000}
  storeCloudSession(storage,next)
  return next
}
export async function createRoom(config:CloudConfig,session:CloudSession,raceId:string,secret:string):Promise<string>{
  const value=await request(config,'/rest/v1/rpc/create_pitmaster_room',{method:'POST',body:JSON.stringify({p_race_label:raceId,p_secret:secret})},session)
  if(typeof value!=='string')throw new Error('A sala não foi criada.')
  return value
}
export async function joinRoom(config:CloudConfig,session:CloudSession,roomId:string,secret:string):Promise<void>{
  await request(config,'/rest/v1/rpc/join_pitmaster_room',{method:'POST',body:JSON.stringify({p_room_id:roomId,p_secret:secret})},session)
}
export async function getRoomState(config:CloudConfig,session:CloudSession,roomId:string,sessionId:string):Promise<CloudRoomState|null>{
  const path=`/rest/v1/pitmaster_room_states?select=version,payload,updated_at&room_id=eq.${encodeURIComponent(roomId)}&session_id=eq.${encodeURIComponent(sessionId)}&limit=1`
  const result=await request(config,path,{method:'GET'},session) as Array<{version:number;payload:Record<string,unknown>;updated_at:string}>
  const entry=result[0]
  return entry?{version:entry.version,payload:entry.payload,updatedAt:entry.updated_at}:null
}
export async function saveRoomState(config:CloudConfig,session:CloudSession,roomId:string,sessionId:string,expectedVersion:number,opId:string,payload:Record<string,unknown>):Promise<SaveResult>{
  const result=await request(config,'/rest/v1/rpc/save_pitmaster_room_state',{method:'POST',body:JSON.stringify({p_room_id:roomId,p_session_id:sessionId,
    p_expected_version:expectedVersion,p_operation_id:opId,p_payload:payload})},session) as
      {status:'ok'|'conflict'|'duplicate';version:number;payload?:Record<string,unknown>}
  return {ok:result.status==='ok'||result.status==='duplicate',conflict:result.status==='conflict',version:result.version,state:result.payload??null}
}

export async function verifyEmailCode(config:CloudConfig,email:string,code:string,storage:Storage):Promise<CloudSession>{
  if(!/^\d{6,8}$/.test(code.trim()))throw new Error('Introduz o código recebido por email.')
  const result=await request(config,'/auth/v1/verify',{method:'POST',body:JSON.stringify({email,token:code.trim(),type:'email'})}) as
    {access_token:string;refresh_token:string;expires_in:number}
  if(!result.access_token||!result.refresh_token)throw new Error('Não foi possível confirmar o código.')
  const session={accessToken:result.access_token,refreshToken:result.refresh_token,expiresAt:Date.now()+result.expires_in*1000}
  storeCloudSession(storage,session)
  return session
}
