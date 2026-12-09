import assert from 'node:assert/strict'
import {signInWithPassword,signUpWithPassword,readCloudSession} from './src/cloud/room.ts'
class MemoryStorage{values=new Map();getItem(key){return this.values.get(key)??null}setItem(key,value){this.values.set(key,String(value))}removeItem(key){this.values.delete(key)}}
const config={url:'https://test.supabase.co',key:'sb_publishable_test'}
const store=new MemoryStorage()
const oldFetch=globalThis.fetch
const oldLocation=globalThis.location
globalThis.location={origin:'https://pitmaster.test'}
let calls=[]
globalThis.fetch=async (url,options={})=>{
  const path=new URL(url).pathname
  calls.push({path,body:JSON.parse(options.body),headers:options.headers})
  if(path==='/auth/v1/signup')return Response.json({user:{id:'sample'},session:null})
  if(path==='/auth/v1/token')return Response.json({access_token:'access',refresh_token:'refresh',expires_in:3600})
  throw Error('Unexpected '+path)
}
try{
 assert.equal(await signUpWithPassword(config,'test@example.org','LongPass123!','https://pitmaster.test/',store),null)
 assert.equal(readCloudSession(store),null)
 assert.equal(calls[0].path,'/auth/v1/signup')
 assert.equal(calls[0].body.email,'test@example.org')
 assert.ok(calls[0].headers.apikey)
 const session=await signInWithPassword(config,'test@example.org','LongPass123!',store)
 assert.equal(session.accessToken,'access')
 assert.equal(readCloudSession(store).accessToken,'access')
 assert.equal(calls[1].path,'/auth/v1/token')
 await assert.rejects(signInWithPassword(config,'x','short',store),/email válido/)
 await assert.rejects(signUpWithPassword(config,'test@example.org','short','https://pitmaster.test/',store),/8 caracteres/)
 await assert.rejects(signUpWithPassword(config,'test@example.org','LongPass123!','https://evil.example/',store),/retorno/)
 console.log('Auth V0.28: registo com confirmação, login por palavra-passe, validação e sessão OK')
}finally{globalThis.fetch=oldFetch;globalThis.location=oldLocation}
