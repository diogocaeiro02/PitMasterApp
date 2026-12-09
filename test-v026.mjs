import assert from 'node:assert/strict'
import {buildProjection,categoryProjectedNeighbors} from './src/projection.ts'
import {activeRacePhase,qualifyingSnapshotPhase} from './src/sessionPhase.ts'
import {EMPTY_RULES} from './src/strategy.ts'
import {retryDelay} from './src/timing/retry.ts'
import {cloudConfig,inviteCode,parseInvite,authFromRedirect,readCloudSession} from './src/cloud/room.ts'
import {validSharedSnapshot} from './src/cloud/snapshot.ts'

const racers=[1,2,3].map(n=>({id:String(n),kart:String(n),name:`Equipa ${n}`,position:n,laps:100-n,pits:'2',lastLap:'1:02.000',bestLap:'1:01.000'}))
const lapHistory=racers.flatMap(r=>[1,2,3,4,5].map(i=>({id:`${r.kart}-${i}`,kart:r.kart,lap:i,durationMs:62000,receivedAt:i*62000,sectors:[null,null,null]})))
const data={racers,lapHistory,passages:[],raceControl:[],track:'',session:'',title:'',counter:''}
const options={remainingMinutes:45,pitLossSeconds:60}
const base=buildProjection(data,3,options)
assert.equal(base.reasons.length,0)
const status=(state,type,amount)=>({id:`pen-${type}`,kart:'1',type,amount,status:state,note:'',issuedAt:42,servedAt:null,history:[]})
const timePenalty=buildProjection(data,3,options,false,[status('pending','time',180)])
assert.equal(timePenalty.rows.find(r=>r.kart==='1').pendingTimePenaltySeconds,180)
assert.ok(timePenalty.rows.find(r=>r.kart==='1').projectedLapTotal<base.rows.find(r=>r.kart==='1').projectedLapTotal)
const served=buildProjection(data,3,options,false,[status('served','time',180)])
assert.equal(served.rows.find(r=>r.kart==='1').pendingTimePenaltySeconds,0)
const box=buildProjection(data,3,options,false,[status('pending','next-pit',30)])
assert.equal(box.rows.find(r=>r.kart==='1').pendingTimePenaltySeconds,0)
assert.equal(box.limitations.length,1)
const laps=buildProjection(data,3,options,false,[status('pending','laps',2)])
assert.equal(laps.rows.find(r=>r.kart==='1').pendingLapPenalty,2)
const cls=categoryProjectedNeighbors(base.rows,'1',{'1':'AM','2':'PRO','3':'AM'})
assert.equal(cls.category,'AM')
assert.equal(cls.total,2)
assert.equal(cls.ours.kart,'1')
assert.equal(categoryProjectedNeighbors(base.rows,'1',{}).rank,null)
const session={id:'s',name:'Sprint',kind:'sprint',status:'planned',order:0,rules:{...EMPTY_RULES},createdAt:0,updatedAt:0}
assert.equal(activeRacePhase(session,'qualifying'),'race')
assert.equal(qualifyingSnapshotPhase(session,'qualifying'),null)
assert.equal(activeRacePhase({...session,kind:'qualifying'},'race'),'qualifying')
assert.equal(activeRacePhase(null,'qualifying'),'qualifying')
assert.equal(retryDelay(0),2000)
assert.equal(retryDelay(1),4000)
assert.equal(retryDelay(10),30000)
assert.equal(cloudConfig({VITE_SUPABASE_URL:'http://invalid.local',VITE_SUPABASE_ANON_KEY:'test'}),null)
assert.ok(cloudConfig({VITE_SUPABASE_URL:'https://example.supabase.co/',VITE_SUPABASE_ANON_KEY:'public'}))
const secret='b'.repeat(64),uuid='9f9e3cb0-a751-481b-800e-3c10218ddc72'
const invite=inviteCode(uuid,secret,'sessão 1')
assert.deepEqual(parseInvite(invite),{roomId:uuid,secret,sessionId:'sessão 1'})
assert.equal(parseInvite('123'),null)
const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}
assert.equal(authFromRedirect('#access_token=abc&refresh_token=xyz&expires_in=3600',storage),true)
assert.equal(readCloudSession(storage).refreshToken,'xyz')
assert.equal(validSharedSnapshot({schema:1,selectedKart:'',driverNames:[],turns:[],pits:[],plan:[],rules:EMPTY_RULES,addons:{classes:[],kartClasses:{},penalties:[]}}),true)
assert.equal(validSharedSnapshot({schema:1,selectedKart:'',turns:[],pits:[]}),false)
console.log('✓ V0.26: penalizações, categorias, fases, reconexão e contratos cloud')
