import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {
  cloudConfig,inviteCode,parseInvite,makeSecret,readRoomLink,storeRoomLink,
  storeCloudSession,readCloudSession,authFromRedirect,createRoom,joinRoom,
  getRoomState,saveRoomState
} from './src/cloud/room.ts'

class MemoryStorage {
  values=new Map()
  getItem(key){return this.values.get(key)??null}
  setItem(key,value){this.values.set(key,String(value))}
  removeItem(key){this.values.delete(key)}
}
const store=new MemoryStorage()
const uuid='00000000-0000-4000-8000-000000000001'
const sessionId='session/qualificação 1'
const secret=makeSecret()
assert.match(secret,/^[a-f0-9]{64}$/)
const invite=inviteCode(uuid,secret,sessionId)
assert.deepEqual(parseInvite(invite),{roomId:uuid,secret,sessionId})
assert.equal(parseInvite(invite+'%' ),null)
assert.equal(parseInvite('00000000.bad.'+sessionId),null)
assert.equal(readRoomLink(store,'race1','s1'),null)
storeRoomLink(store,'race1','s1',{roomId:uuid,secret,sessionId})
assert.deepEqual(readRoomLink(store,'race1','s1'),{roomId:uuid,secret,sessionId})
assert.equal(readRoomLink(store,'race2','s1'),null)
storeRoomLink(store,'race1','s1',null)
assert.equal(readRoomLink(store,'race1','s1'),null)
const config=cloudConfig({VITE_SUPABASE_URL:'https://project.supabase.co/',VITE_SUPABASE_ANON_KEY:'sb_publishable_example'})
assert.deepEqual(config,{url:'https://project.supabase.co',key:'sb_publishable_example'})
assert.equal(cloudConfig({VITE_SUPABASE_URL:'http://project.supabase.co',VITE_SUPABASE_ANON_KEY:'abc'}),null)
assert.equal(cloudConfig({VITE_SUPABASE_URL:'https://project.supabase.co',VITE_SUPABASE_ANON_KEY:'sb_secret_example'}),null)
const serviceToken=['eyJhbGciOiJIUzI1NiJ9',Buffer.from(JSON.stringify({role:'service_role'})).toString('base64url'),'signature'].join('.')
assert.equal(cloudConfig({VITE_SUPABASE_URL:'https://project.supabase.co',VITE_SUPABASE_ANON_KEY:serviceToken}),null)
assert.equal(authFromRedirect('#anything=else',store),false)
assert.equal(authFromRedirect('#access_token=access&refresh_token=refresh&expires_in=3600',store),true)
const auth=readCloudSession(store)
assert.equal(auth.accessToken,'access')
storeCloudSession(store,null)
assert.equal(readCloudSession(store),null)

const session={accessToken:'access',refreshToken:'refresh',expiresAt:Date.now()+60_000}
let version=0,state=null
const originalFetch=globalThis.fetch
const calls=[]
globalThis.fetch=async (url,options={})=>{
  const pathname=new URL(url).pathname
  calls.push({pathname,options})
  assert.equal(options.headers.Authorization,'Bearer access')
  if(pathname.endsWith('/create_pitmaster_room'))return Response.json(uuid)
  if(pathname.endsWith('/join_pitmaster_room'))return Response.json(null)
  if(pathname.endsWith('/pitmaster_room_states'))return Response.json(state?[{version,payload:state,updated_at:'2026-12-09T12:00:00Z'}]:[])
  if(pathname.endsWith('/save_pitmaster_room_state')){
    const request=JSON.parse(options.body)
    if(request.p_expected_version!==version)return Response.json({status:'conflict',version,payload:state})
    state=request.p_payload;version+=1
    return Response.json({status:'ok',version})
  }
  throw new Error('Unexpected request '+pathname)
}
try {
  assert.equal(await createRoom(config,session,'my race',secret),uuid)
  await joinRoom(config,session,uuid,secret)
  assert.equal(await getRoomState(config,session,uuid,'s1'),null)
  const payload={schema:1,selectedKart:'',driverNames:[],turns:[],pits:[],plan:[],rules:{},addons:{classes:[],kartClasses:{},penalties:[]}}
  assert.deepEqual(await saveRoomState(config,session,uuid,'s1',0,crypto.randomUUID(),payload),{ok:true,conflict:false,version:1,state:null})
  assert.deepEqual((await getRoomState(config,session,uuid,'s1')).payload,payload)
  const conflict=await saveRoomState(config,session,uuid,'s1',0,crypto.randomUUID(),payload)
  assert.equal(conflict.conflict,true)
  assert.equal(conflict.version,1)
  assert.equal(calls.length,6)
} finally {globalThis.fetch=originalFetch}

const panel=readFileSync(new URL('./src/cloud/CloudPanel.tsx',import.meta.url),'utf8')
assert.match(panel,/pendingApply\.current/)
assert.match(panel,/readRoomLink\(sessionStorage/)
assert.match(panel,/Conflito entre dispositivos/)
const sql=readFileSync(new URL('./supabase/001_pitmaster_rooms.sql',import.meta.url),'utf8')
for(const x of ['enable row level security','p_expected_version','p_operation_id','auth.uid()','revoke all on public.pitmaster_rooms'])assert.ok(sql.includes(x))
console.log('Cloud V0.27: config, convites, recuperação, autenticação, REST, concorrência e RLS OK')
