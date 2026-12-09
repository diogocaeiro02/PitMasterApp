import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pilotUsername} from './src/cloud/pilotUsername.ts'
import {createRace,removeRaceFromCollection} from './src/races.ts'
import {fetchAccount,savePilotProfile,inviteUserEmail} from './src/cloud/account.ts'
assert.equal(pilotUsername('Diogo','Caeiro'),'D.CAEIRO')
assert.equal(pilotUsername('Díogo','Cáeiro'),'D.CAEIRO')
assert.equal(pilotUsername('','Caeiro'),'')
assert.equal(pilotUsername('João','Silva Costa'),'J.SILVACOSTA')
const a=createRace('a'),b=createRace('b')
const untouched=removeRaceFromCollection({activeId:'a',races:[a,b]},'b','new')
assert.equal(untouched.activeId,'a');assert.deepEqual(untouched.races.map(r=>r.id),['a'])
const last=removeRaceFromCollection({activeId:'a',races:[a]},'a','new')
assert.equal(last.activeId,'new');assert.equal(last.races[0].name,'Nova prova')
const config={url:'https://test.supabase.co',key:'sb_publishable_test'},session={accessToken:'token',refreshToken:'refresh',expiresAt:Date.now()+1000}
const old=globalThis.fetch
const calls=[]
globalThis.fetch=async (url,options={})=>{
  const path=new URL(url).pathname,body=options.body?JSON.parse(options.body):null
  calls.push({path,body})
  if(path==='/auth/v1/user')return Response.json({id:'uid',email:'pessoa@example.org',user_metadata:{first_name:'Diogo',last_name:'Caeiro'}})
  if(path==='/rest/v1/pitmaster_profiles')return Response.json([{id:'uid',display_name:'Diogo Caeiro',first_name:'Diogo',last_name:'Caeiro',pilot_username:'D.CAEIRO'}])
  if(path==='/functions/v1/pitmaster-invite-user')return Response.json({ok:true})
  throw Error('Rota inesperada: '+path)
}
try{
  const user=await fetchAccount(config,session)
  assert.equal(user.firstName,'Diogo');assert.equal(user.lastName,'Caeiro')
  const profile=await savePilotProfile(config,session,'uid','Diogo','Caeiro')
  assert.equal(profile.pilot_username,'D.CAEIRO')
  assert.equal(calls.find(c=>c.path==='/rest/v1/pitmaster_profiles').body.first_name,'Diogo')
  await inviteUserEmail(config,session,'novo@example.org','Marta','Silva')
  assert.equal(calls.find(c=>c.path==='/functions/v1/pitmaster-invite-user').body.last_name,'Silva')
  await assert.rejects(inviteUserEmail(config,session,'novo@example.org','','Silva'),/nome e apelido/)
}finally{globalThis.fetch=old}
const library=readFileSync('src/RaceLibrary.tsx','utf8')
const setup=readFileSync('src/RaceSetup.tsx','utf8')
const main=readFileSync('src/main.tsx','utf8')
assert.match(library,/onDelete=|onDelete\(r.id\)/)
assert.match(main,/removeRaceFromCollection/)
assert.ok(!main.includes('collection.races.length < 2'))
assert.ok(!setup.includes('collection.races.length>1&&<button'))
const email=readFileSync('supabase/email-templates/invite.html','utf8')
assert.match(email,/\{\{ \.ConfirmationURL \}\}/);assert.match(email,/\{\{ \.Data.first_name \}\}/)
console.log('Pitmaster V0.31: usernames, perfis, convites e eliminação de provas OK')
