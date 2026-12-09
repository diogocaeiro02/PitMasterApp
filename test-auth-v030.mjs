import assert from 'node:assert/strict'
import {signInWithPassword,sendLoginLink,readCloudSession} from './src/cloud/room.ts'
import {fetchIsAdmin,inviteUserEmail,changeAccountPassword} from './src/cloud/account.ts'
class MemoryStorage{values=new Map();getItem(key){return this.values.get(key)??null}setItem(key,value){this.values.set(key,String(value))}removeItem(key){this.values.delete(key)}}
const config={url:'https://test.supabase.co',key:'sb_publishable_test'}
const store=new MemoryStorage()
const oldFetch=globalThis.fetch, oldLocation=globalThis.location
let calls=[]
globalThis.location={origin:'https://pitmaster.test'}
globalThis.fetch=async (url,options={})=>{
  const path=new URL(url).pathname
  const body=options.body?JSON.parse(options.body):null
  calls.push({path,body,headers:options.headers})
  if(path==='/auth/v1/token')return Response.json({access_token:'access',refresh_token:'refresh',expires_in:3600})
  if(path==='/auth/v1/otp')return Response.json({})
  if(path==='/rest/v1/pitmaster_admins')return Response.json([{user_id:'user-001'}])
  if(path==='/functions/v1/pitmaster-invite-user')return Response.json({ok:true})
  if(path==='/auth/v1/user')return Response.json({id:'user-001'})
  throw Error('Unexpected '+path)
}
try{
 const s=await signInWithPassword(config,'test@example.org','LongPass123!',store)
 assert.equal(s.accessToken,'access');assert.equal(readCloudSession(store).accessToken,'access')
 await sendLoginLink(config,'test@example.org','https://pitmaster.test/')
 const otp=calls.find(c=>c.path==='/auth/v1/otp')
 assert.equal(otp.body.create_user,false,'Magic link must never create a new user')
 assert.equal(await fetchIsAdmin(config,s,'user-001'),true)
 assert.equal(await fetchIsAdmin(config,s,'user-002'),false)
 await inviteUserEmail(config,s,'new@example.org','Diogo','Caeiro')
 assert.equal(calls.find(c=>c.path==='/functions/v1/pitmaster-invite-user').body.email,'new@example.org')
 assert.equal(calls.find(c=>c.path==='/functions/v1/pitmaster-invite-user').body.first_name,'Diogo')
 await assert.rejects(inviteUserEmail(config,s,'invalid-address','Diogo','Caeiro'),/email válido/)
 await changeAccountPassword(config,s,'A-Very-Secure-Password!')
 await assert.rejects(changeAccountPassword(config,s,'short'),/10 caracteres/)
 const {readFileSync}=await import('node:fs')
 const shell=readFileSync('./src/cloud/AuthShell.tsx','utf8')
 const panel=readFileSync('./src/cloud/CloudPanel.tsx','utf8')
 assert.ok(!shell.includes('Criar conta')&&!panel.includes('Criar conta'),'Public signup must be hidden in all UIs')
 assert.ok(!shell.includes('signUpWithPassword')&&!panel.includes('signUpWithPassword'),'No public signup calls')
 console.log('Auth V0.30: login, magic sem criar conta, convite admin e password OK')
}finally{globalThis.fetch=oldFetch;globalThis.location=oldLocation}
