import {useEffect,useMemo,useState,type ChangeEvent} from 'react'
import {Activity,ArrowLeft,BarChart3,Clock3,Flag,Info,RefreshCw,ShieldCheck,Timer,UserRound,Users} from 'lucide-react'
import {readTeamRace,listTeamRaces,type TeamMembership,type TeamPilot,type Team} from './cloud/team.ts'
import {signedPilotAvatarUrl} from './cloud/avatar.ts'
import {exportAllArchivedSessions} from './sessionArchive.ts'
import {restoreWorkspace} from './raceWorkspace.ts'
import {WORKSPACE_PREFIX,type RaceProfile} from './races.ts'
import {driverIntelSourcesFromTeamRace,formatDrivingLap,formatDrivingTime,summarizeDriver,type DriverIntelSource,type DriverIntelTurn} from './driverIntelligence.ts'

type Props={userId:string;initialPilotId:string;selectedTeam:string;teams:Team[];memberships:TeamMembership[];pilots:TeamPilot[];races:RaceProfile[];onBack:()=>void}
const MAX_CLOUD_RACES=25

async function getDriverSources(races:RaceProfile[],teamId:string,limit:number):Promise<{sources:DriverIntelSource[];partial:number;errors:number}> {
  let errors=0
  const shared=await listTeamRaces().catch(()=>{errors++;return []})
  const allowed=shared.filter(r=>teamId==='personal'||r.team_id===teamId)
  const sources:DriverIntelSource[]=[]
  // Pull the archived sessions first, so recorded laps win over metadata-only cloud snapshots.
  const permitted=new Set<string>([
    ...allowed.map(r=>r.id),
    ...(teamId==='personal'?races.filter(r=>!r.teamId).map(r=>r.id):[])
  ])
  try{
    const archives=await exportAllArchivedSessions()
    for(const entry of archives){
      if(!permitted.has(entry.raceId)||!Array.isArray(entry.turns))continue
      const profile=races.find(r=>r.id===entry.raceId)
      const workspace=restoreWorkspace(localStorage.getItem(WORKSPACE_PREFIX+entry.raceId),entry.raceId)
      sources.push({raceId:entry.raceId,raceName:entry.raceName||profile?.name||'Prova',track:entry.track||profile?.track||'',teamName:entry.teamName||profile?.teamName||'',sessionId:entry.sessionId,kart:entry.selectedKart||profile?.kart||'',turns:entry.turns as DriverIntelTurn[],links:workspace.drivers.accountLinks||{},laps:entry.source==='manual'?[]:entry.lapHistory,origin:'local',updatedAt:entry.updatedAt})
    }
  }catch{errors++}
  // Private race data remain local to the account and do not enter shared databases.
  if(teamId==='personal')for(const race of races.filter(r=>!r.teamId)){
    try{
      const workspace=restoreWorkspace(localStorage.getItem(WORKSPACE_PREFIX+race.id),race.id,race.kart)
      if(workspace.drivers.turns.length)sources.push({raceId:race.id,raceName:race.name,track:race.track,teamName:race.teamName||'',sessionId:'current',kart:workspace.selectedKart||race.kart,turns:workspace.drivers.turns,links:workspace.drivers.accountLinks,origin:'local'})
    }catch{errors++}
  }
  // Maximum 25 cloud snapshots at once. Four requests per batch to avoid overloading mobile.
  for(let i=0;i<Math.min(allowed.length,limit);i+=4){
    const part=await Promise.allSettled(allowed.slice(i,Math.min(i+4,limit)).map(r=>readTeamRace(r.id)))
    for(const result of part){
      if(result.status==='fulfilled'&&result.value)sources.push(...driverIntelSourcesFromTeamRace(result.value))
      else errors++
    }
  }
  return {sources,partial:Math.max(0,allowed.length-limit),errors}
}

export function DriverIntelligencePanel({userId,initialPilotId,selectedTeam,teams,memberships,pilots,races,onBack}:Props){
 const [pilotId,setPilotId]=useState(initialPilotId||userId)
 const [sources,setSources]=useState<DriverIntelSource[]>([])
 const [loading,setLoading]=useState(true)
 const [error,setError]=useState('')
 const [warnings,setWarnings]=useState('')
 const [limit,setLimit]=useState(MAX_CLOUD_RACES)
 const [reload,setReload]=useState(0)
 const [avatarUrl,setAvatarUrl]=useState<string|null>(null)
 useEffect(()=>{setPilotId(initialPilotId||userId)},[initialPilotId,userId])
 useEffect(()=>{setLimit(MAX_CLOUD_RACES)},[selectedTeam])
 useEffect(()=>{
  let mounted=true
  setLoading(true);setError('');setWarnings('')
  void getDriverSources(races,selectedTeam,limit).then(result=>{
   if(!mounted)return
   setSources(result.sources)
   setWarnings([result.partial?`${result.partial} prova(s) mais antiga(s) ainda por consultar.`:'',result.errors?`${result.errors} fonte(s) indisponível(is). Os totais podem estar incompletos.`:''].filter(Boolean).join(' '))
  }).catch((e:unknown)=>{if(mounted)setError(e instanceof Error?e.message:'Não foi possível consultar os registos de corrida.')})
   .finally(()=>{if(mounted)setLoading(false)})
  return ()=>{mounted=false}
 },[selectedTeam,limit,reload])
 const permittedIds=useMemo(()=>new Set([
  userId,...memberships.filter(m=>selectedTeam==='personal'?memberships.some(my=>my.user_id===userId&&my.team_id===m.team_id):m.team_id===selectedTeam).map(m=>m.user_id)
 ]),[userId,memberships,selectedTeam])
 const people=useMemo(()=>[
  ...pilots.filter(p=>permittedIds.has(p.id)),
  ...(!pilots.some(p=>p.id===userId)?[{id:userId,display_name:'O meu perfil',pilot_username:null,avatar_path:null}]:[])
 ].sort((a,b)=>a.id===userId?-1:b.id===userId?1:(a.pilot_username||a.display_name).localeCompare(b.pilot_username||b.display_name)),[pilots,permittedIds,userId])
 const subject=people.find(p=>p.id===pilotId)||people.find(p=>p.id===userId)
 const summary=useMemo(()=>summarizeDriver(subject?.id||userId,sources),[subject?.id,userId,sources])
 useEffect(()=>{
   let active=true
   setAvatarUrl(null)
   if(!subject?.avatar_path)return
   const refresh=()=>{void signedPilotAvatarUrl(subject.avatar_path).then(url=>{if(active)setAvatarUrl(url)}).catch(()=>{})}
   refresh()
   const refreshId=window.setInterval(refresh,30*60*1000)
   return ()=>{active=false;window.clearInterval(refreshId)}
 },[subject?.avatar_path])
 const currentTeam=teams.find(t=>t.id===selectedTeam)
 return <main className="pm41DriverPage" aria-label="Estatísticas de piloto">
  <div className="pm41Header">
   <div><button type="button" className="pm41Back" onClick={onBack}><ArrowLeft size={17}/> Voltar</button><div className="pm41Kicker"><Activity size={17}/> DRIVER INTELLIGENCE</div><h1>Estatísticas de piloto<span>.</span></h1><p>Histórico baseado nos stints realmente registados, não nos tempos planeados.</p></div>
   <button type="button" className="pm41Refresh" onClick={()=>setReload(n=>n+1)} disabled={loading}><RefreshCw size={17}/> Atualizar</button>
  </div>
  <section className="pm41Hero">
   <div className="pm41PilotIdent"><span className="pm41Portrait">{avatarUrl?<img src={avatarUrl} alt=""/>:<UserRound size={32}/>}</span><div><span className="pm41Eyebrow">{subject?.id===userId?'O MEU PERFIL':'PILOTO DA EQUIPA'}</span><h2>{subject?.pilot_username||subject?.display_name||'Piloto'}</h2><p>{subject?.display_name||'Sem nome definido'} · {currentTeam?.name||'Equipas e provas acessíveis'}</p></div></div>
   <label className="pm41ChooseDriver"><span>Consultar piloto</span><select value={subject?.id||userId} onChange={(event:ChangeEvent<HTMLSelectElement>)=>setPilotId(event.target.value)}>{people.map(p=><option key={p.id} value={p.id}>{p.pilot_username||p.display_name}{p.id===userId?' (eu)':''}</option>)}</select></label>
  </section>
  {loading?<div className="pm41Notice" role="status"><RefreshCw size={18}/> A reunir os registos de corrida…</div>:error?<div className="pm41Notice pm41NoticeError" role="alert"><Info size={18}/>{error}</div>:<>
   <div className="pm41Metrics" aria-label="Resumo do piloto">
    <div><span><Flag size={17}/> PROVAS</span><strong>{summary.raceCount}</strong><small>Com stints identificados</small></div>
    <div><span><Timer size={17}/> STINTS</span><strong>{summary.completedStints}</strong><small>Concluídos e identificados</small></div>
    <div><span><Clock3 size={17}/> CONDUÇÃO</span><strong>{formatDrivingTime(summary.drivingMs)}</strong><small>Tempo dos stints concluídos</small></div>
    <div><span><BarChart3 size={17}/> MELHOR VOLTA</span><strong>{formatDrivingLap(summary.bestLapMs)}</strong><small>{summary.verifiedLaps} voltas observadas neste dispositivo</small></div>
   </div>
   <div className="pm41SubMetrics">
    <span><strong>Ritmo mediano</strong> {formatDrivingLap(summary.medianLapMs)}</span>
    <span><strong>Consistência*</strong> {summary.consistencyMs===null?'—':`±${(summary.consistencyMs/1000).toFixed(3)} s`}</span>
    {summary.activeStints>0&&<span><strong>Stints sem fecho registado</strong> {summary.activeStints}</span>}
   </div>
   {warnings&&<div className="pm41Notice" role="status"><Info size={17}/>{warnings}{warnings.includes('mais antiga')&&<button type="button" onClick={()=>setLimit(n=>n+25)}>Carregar mais</button>}</div>}
   {summary.legacyUnconfirmed>0&&<div className="pm41Notice pm41NoticePending"><Info size={19}/><span><strong>{summary.legacyUnconfirmed} stint(s) históricos por confirmar.</strong> Foram associados pelo nome na prova, mas não contêm o ID da conta no registo original. Não entram nos totais confirmados.</span></div>}
   <section className="pm41RaceSection"><header><div><span className="pm41Eyebrow"><Users size={15}/> HISTÓRICO ATRIBUÍDO</span><h2>Corridas e stints</h2><p>Uma prova pode incluir vários stints e sessões. Os registos repetidos são contados uma só vez.</p></div></header>
    {summary.races.length? <div className="pm41RaceList">{summary.races.map(r=><article key={r.raceId} className="pm41RaceItem"><div><strong>{r.name}</strong><small>{r.track||'Pista por definir'}{r.teamName?` · ${r.teamName}`:''}</small></div><div className="pm41RaceNumbers"><span><b>{r.completed}</b> stints</span><span><b>{formatDrivingTime(r.drivingMs)}</b> condução</span><span><b>{formatDrivingLap(r.bestLapMs)}</b> melhor volta</span></div>{r.legacyUnconfirmed>0&&<small className="pm41Legacy">{r.legacyUnconfirmed} stint(s) antigos por confirmar</small>}</article>)}</div>
     :<div className="pm41Empty"><UserRound size={28}/><strong>Ainda sem stints atribuídos</strong><p>Em Preparar prova → Pilotos, associa cada nome à respetiva conta antes de registar o stint. Os turnos concluídos passam a fazer parte do perfil sem ação adicional.</p></div>}
   </section>
  </>}
  <footer className="pm41Method"><ShieldCheck size={18}/><div><strong>Como são calculadas estas estatísticas</strong><p>Os stints com ID de conta são atribuídos ao piloto. O tempo de condução corresponde apenas aos stints concluídos; as voltas são contabilizadas apenas quando existe histórico local, kart identificado e hora de receção dentro do stint. Não é uma classificação oficial nem uma verificação de quem conduziu. *A consistência é o desvio absoluto mediano e só é mostrada quando há uma amostra suficiente. Dados de outras contas e dispositivos podem não estar disponíveis.</p></div></footer>
 </main>
}
