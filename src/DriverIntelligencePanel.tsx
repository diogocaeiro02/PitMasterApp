import {useEffect,useMemo,useState,type ChangeEvent} from 'react'
import {Activity,ArrowLeft,BarChart3,Clock3,Flag,Info,RefreshCw,ShieldCheck,Timer,UserRound,MapPinned,TrendingUp,GitCompareArrows,History,Gauge} from 'lucide-react'
import {readTeamRace,listTeamRaces,type TeamMembership,type TeamPilot,type Team} from './cloud/team.ts'
import {signedPilotAvatarUrl} from './cloud/avatar.ts'
import {exportAllArchivedSessions} from './sessionArchive.ts'
import {restoreWorkspace} from './raceWorkspace.ts'
import {WORKSPACE_PREFIX,type RaceProfile} from './races.ts'
import {driverIntelSourcesFromTeamRace,formatDrivingLap,formatDrivingTime,summarizeDriver,type DriverIntelSource,type DriverIntelTurn} from './driverIntelligence.ts'
import {driverTrackCareer,compareDriversOnSharedRaces} from './driverCareer.ts'
import {scopedDriverRaces,visibleDriverIds} from './driverSourceScope.ts'

type Props={userId:string;initialPilotId:string;selectedTeam:string;teams:Team[];memberships:TeamMembership[];pilots:TeamPilot[];races:RaceProfile[];onBack:()=>void}
const MAX_CLOUD_RACES=25

async function getDriverSources(races:RaceProfile[],teamId:string,limit:number):Promise<{sources:DriverIntelSource[];partial:number;errors:number}> {
  let errors=0
  const shared=await listTeamRaces().catch(()=>{errors++;return []})
  const allowed=scopedDriverRaces(shared,teamId)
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
 const [tab,setTab]=useState<'summary'|'evolution'|'tracks'|'history'|'compare'>('summary')
 const [trackFilter,setTrackFilter]=useState('')
 const [comparePilotId,setComparePilotId]=useState('')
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
 const permittedIds=useMemo(()=>visibleDriverIds(userId,selectedTeam,memberships),[userId,memberships,selectedTeam])
 const people=useMemo(()=>[
  ...pilots.filter(p=>permittedIds.has(p.id)),
  ...(!pilots.some(p=>p.id===userId)?[{id:userId,display_name:'O meu perfil',pilot_username:null,avatar_path:null}]:[])
 ].sort((a,b)=>a.id===userId?-1:b.id===userId?1:(a.pilot_username||a.display_name).localeCompare(b.pilot_username||b.display_name)),[pilots,permittedIds,userId])
 const subject=people.find(p=>p.id===pilotId)||people.find(p=>p.id===userId)
 const summary=useMemo(()=>summarizeDriver(subject?.id||userId,sources),[subject?.id,userId,sources])
 const careerTracks=useMemo(()=>driverTrackCareer(subject?.id||userId,sources),[subject?.id,userId,sources])
 const compareCandidates=people.filter(p=>p.id!==subject?.id)
 const comparison=useMemo(()=>comparePilotId?compareDriversOnSharedRaces(subject?.id||userId,comparePilotId,sources):[],[subject?.id,comparePilotId,userId,sources])
 const activeTrack=careerTracks.find(track=>track.key===trackFilter)||careerTracks[0]
 const selectedComparisonPilot=people.find(p=>p.id===comparePilotId)
 const chart=activeTrack?.trend||[]
 const chartMin=chart.length?Math.min(...chart.map(p=>p.timeMs)):0
 const chartMax=chart.length?Math.max(...chart.map(p=>p.timeMs)):0
 const chartSpan=Math.max(100,chartMax-chartMin)
 const trendPoints=chart.map((point,i)=>`${24+(i*(550/Math.max(1,chart.length-1)))} ${180-((point.timeMs-chartMin)/chartSpan)*130}`).join(' ')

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
 return <main className="pm41DriverPage pm45DriverPage" aria-label="Driver Intelligence — perfil de carreira">
  <div className="pm41Header">
   <div><button type="button" className="pm41Back" onClick={onBack}><ArrowLeft size={17}/> Voltar</button><div className="pm41Kicker"><Activity size={17}/> DRIVER INTELLIGENCE</div><h1>Perfil de carreira<span>.</span></h1><p>Competitividade, evolução e históricos verificáveis. Tempos absolutos só são comparados dentro da mesma pista e configuração.</p></div>
   <button type="button" className="pm41Refresh" onClick={()=>setReload(n=>n+1)} disabled={loading}><RefreshCw size={17}/> Atualizar</button>
  </div>
  <section className="pm41Hero">
   <div className="pm41PilotIdent"><span className="pm41Portrait">{avatarUrl?<img src={avatarUrl} alt=""/>:<UserRound size={32}/>}</span><div><span className="pm41Eyebrow">{subject?.id===userId?'O MEU PERFIL':'PILOTO DA EQUIPA'}</span><h2>{subject?.pilot_username||subject?.display_name||'Piloto'}</h2><p>{subject?.display_name||'Sem nome definido'} · {currentTeam?.name||'Equipas e provas acessíveis'}</p></div></div>
   <label className="pm41ChooseDriver"><span>Consultar piloto</span><select value={subject?.id||userId} onChange={(event:ChangeEvent<HTMLSelectElement>)=>{setPilotId(event.target.value);setComparePilotId('');setTrackFilter('')}}>{people.map(p=><option key={p.id} value={p.id}>{p.pilot_username||p.display_name}{p.id===userId?' (eu)':''}</option>)}</select></label>
  </section>
  {loading?<div className="pm41Notice" role="status"><RefreshCw size={18}/> A reunir os registos de corrida…</div>:error?<div className="pm41Notice pm41NoticeError" role="alert"><Info size={18}/>{error}</div>:<>
   <div className="pm41Metrics" aria-label="Resumo de carreira">
    <div><span><Flag size={17}/> PROVAS REGISTADAS</span><strong>{summary.raceCount}</strong><small>Com stints identificados</small></div>
    <div><span><Timer size={17}/> STINTS CONCLUÍDOS</span><strong>{summary.completedStints}</strong><small>Atribuídos a esta conta</small></div>
    <div><span><Clock3 size={17}/> CONDUÇÃO</span><strong>{formatDrivingTime(summary.drivingMs)}</strong><small>Tempo dos stints concluídos</small></div>
    <div><span><Gauge size={17}/> VOLTAS VERIFICADAS</span><strong>{summary.verifiedLaps}</strong><small>Recolhidas e atribuídas neste dispositivo</small></div>
   </div>
   {warnings&&<div className="pm41Notice" role="status"><Info size={17}/>{warnings}{warnings.includes('mais antiga')&&<button type="button" onClick={()=>setLimit(n=>n+25)}>Carregar mais</button>}</div>}
   {summary.legacyUnconfirmed>0&&<div className="pm41Notice pm41NoticePending"><Info size={19}/><span><strong>{summary.legacyUnconfirmed} stint(s) históricos por confirmar.</strong> Registos antigos sem ID de conta não são atribuídos automaticamente.</span></div>}
   <nav className="pm45CareerTabs" aria-label="Secções do perfil de carreira">
    {([{key:'summary',label:'Resumo',icon:BarChart3},{key:'evolution',label:'Evolução',icon:TrendingUp},{key:'tracks',label:'Pistas',icon:MapPinned},{key:'history',label:'Histórico',icon:History},{key:'compare',label:'Comparar',icon:GitCompareArrows}] as const).map(item=><button type="button" className={tab===item.key?'active':''} aria-current={tab===item.key?'page':undefined} key={item.key} onClick={()=>setTab(item.key)}><item.icon size={16}/>{item.label}</button>)}
   </nav>
   {tab==='summary'&&<section className="pm41RaceSection"><header><div><span className="pm41Eyebrow"><Activity size={15}/> PERSPECTIVA DE CARREIRA</span><h2>O percurso em números</h2><p>As voltas disponíveis não representam necessariamente todas as voltas efetuadas. A captura histórica de cada piloto continua dependente dos dados guardados.</p></div></header>
    <div className="pm45SummaryGrid">
     <div><span>PISTAS COM REGISTOS</span><strong>{careerTracks.length}</strong><small>Traçados identificados nas provas</small></div>
     <div><span>STINTS POR FECHAR</span><strong>{summary.activeStints}</strong><small>Não contam como concluídos</small></div>
     <div><span>COBERTURA DE VOLTAS</span><strong>{summary.verifiedLaps?'Parcial':'Sem dados'}</strong><small>Históricos disponíveis no navegador</small></div>
    </div>
    <h3 className="pm45SectionTitle">Últimas participações</h3>
    {summary.races.length?<div className="pm41RaceList">{summary.races.slice(0,4).map(r=><article key={r.raceId} className="pm41RaceItem"><div><strong>{r.name}</strong><small>{r.track||'Pista por identificar'} · {r.teamName||'Equipa não especificada'}</small></div><div className="pm41RaceNumbers"><span><b>{r.completed}</b> stints</span><span><b>{formatDrivingTime(r.drivingMs)}</b> condução</span><span><b>{r.lapCount}</b> voltas verificadas</span></div></article>)}</div>:<div className="pm41Empty"><UserRound size={28}/><strong>Ainda sem stints atribuídos</strong><p>Em Preparar prova → Pilotos, associa cada nome à respetiva conta antes de registar o stint. Os dados futuros ficarão associados sem reescrever o passado.</p></div>}
   </section>}
   {tab==='tracks'&&<section className="pm41RaceSection"><header><div><span className="pm41Eyebrow"><MapPinned size={15}/> HISTÓRICO DE CIRCUITOS</span><h2>Desempenho por pista</h2><p>Melhores voltas, ritmo mediano e dispersão são mostrados apenas dentro de cada pista registada — nunca existe uma melhor volta global.</p></div></header>
    {careerTracks.length?<div className="pm45TrackList">{careerTracks.map(track=><article key={track.key} className="pm45TrackCard"><div className="pm45TrackTitle"><MapPinned size={19}/><div><h3>{track.label}</h3><span>{track.summary.raceCount} provas · {track.summary.completedStints} stints · {track.summary.verifiedLaps} voltas verificadas</span></div></div><div className="pm45TrackMetrics"><span><small>MELHOR VOLTA</small><strong>{formatDrivingLap(track.summary.bestLapMs)}</strong></span><span><small>RITMO MEDIANO</small><strong>{formatDrivingLap(track.summary.medianLapMs)}</strong></span><span><small>DISPERSÃO*</small><strong>{track.summary.consistencyMs===null?'Amostra insuficiente':`±${(track.summary.consistencyMs/1000).toFixed(3)} s`}</strong></span></div></article>)}</div>:<div className="pm41Empty"><MapPinned size={27}/><strong>Sem voltas atribuídas por pista</strong><p>As pistas e os stints aparecerão quando existirem dados identificados para esta conta.</p></div>}
    <p className="pm45Note">* Desvio absoluto mediano, com pelo menos 5 voltas. Compara apenas a mesma pista, traçado, sentido e categoria; estas condições ainda não são verificadas automaticamente.</p>
   </section>}
   {tab==='evolution'&&<section className="pm41RaceSection"><header><div><span className="pm41Eyebrow"><TrendingUp size={15}/> PERFORMANCE TREND</span><h2>Evolução de ritmo</h2><p>Ritmo mediano por prova na pista selecionada; tempos mais baixos correspondem a voltas mais rápidas, sem ajustar diferenças de kart e condições.</p></div></header>
    {careerTracks.length?<><label className="pm45TrackFilter">Escolher pista<select value={activeTrack?.key||''} onChange={event=>setTrackFilter(event.target.value)}>{careerTracks.map(track=><option value={track.key} key={track.key}>{track.label}</option>)}</select></label>
     {chart.length>=2?<div className="pm45TrendChart"><svg viewBox="0 0 600 205" preserveAspectRatio="none" role="img" aria-label={`Evolução do ritmo mediano ao longo de ${chart.length} provas`}><line x1="24" y1="178" x2="574" y2="178" stroke="#415465"/><polyline points={trendPoints} stroke="#f7ad79" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" fill="none"/>{chart.map((point,i)=><circle key={point.raceId} cx={24+i*(550/Math.max(1,chart.length-1))} cy={180-((point.timeMs-chartMin)/chartSpan)*130} r="5" fill="#ffd2ae"/>)}</svg><div className="pm45TrendLabels">{chart.map(point=><div key={point.raceId}><strong>{point.name}</strong><span>{formatDrivingLap(point.timeMs)}</span></div>)}</div></div>:<div className="pm41Empty"><TrendingUp size={28}/><strong>São precisas pelo menos duas provas comparáveis</strong><p>Cada prova deve ter pelo menos 3 voltas válidas registadas para aparecer no gráfico. Não geramos pontos fictícios.</p></div>}
    </>:<div className="pm41Empty">Ainda não existem pistas com stints identificados.</div>}
   </section>}
   {tab==='history'&&<section className="pm41RaceSection"><header><div><span className="pm41Eyebrow"><History size={15}/> HISTÓRICO ATRIBUÍDO</span><h2>Corridas e stints</h2><p>Um registo por prova; o histórico não conta turnos previstos nem dados com identidade incerta.</p></div></header>
    {summary.races.length?<div className="pm41RaceList">{summary.races.map(r=><article key={r.raceId} className="pm41RaceItem"><div><strong>{r.name}</strong><small>{r.track||'Pista por definir'}{r.teamName?` · ${r.teamName}`:''}</small></div><div className="pm41RaceNumbers"><span><b>{r.completed}</b> stints</span><span><b>{formatDrivingTime(r.drivingMs)}</b> condução</span><span><b>{r.lapCount}</b> voltas observadas</span></div>{r.bestLapMs!==null&&<small className="pm45RaceBest">Melhor volta nesta prova: {formatDrivingLap(r.bestLapMs)}</small>}{r.legacyUnconfirmed>0&&<small className="pm41Legacy">{r.legacyUnconfirmed} stint(s) antigos por confirmar</small>}</article>)}</div>:<div className="pm41Empty"><UserRound size={28}/><strong>Sem histórico atribuído</strong><p>Os stints concluídos surgirão aqui quando forem confirmados com o ID da conta.</p></div>}
   </section>}
   {tab==='compare'&&<section className="pm41RaceSection"><header><div><span className="pm41Eyebrow"><GitCompareArrows size={15}/> COMPARAÇÃO CONDICIONAL</span><h2>Comparar pilotos da equipa</h2><p>Apenas sessões da mesma prova e pista com histórico identificado para ambos. Sem dados suficientes, não é atribuída uma classificação de desempenho.</p></div></header>
    <label className="pm45TrackFilter">Comparar com<select value={comparePilotId} onChange={event=>setComparePilotId(event.target.value)}><option value="">Selecionar outro piloto…</option>{compareCandidates.map(p=><option value={p.id} key={p.id}>{p.pilot_username||p.display_name}</option>)}</select></label>
    {comparePilotId&&comparison.length?<div className="pm45CompareResults">{comparison.map(r=><div key={r.track} className="pm45CompareCard"><h3>{r.track} · {r.sharedRaceCount} prova(s) em comum</h3><div className="pm45CompareSides"><div><strong>{subject?.pilot_username||subject?.display_name}</strong><span>{r.first.completedStints} stints</span><span>{r.first.verifiedLaps} voltas verificadas</span><b>{formatDrivingLap(r.first.medianLapMs)}</b></div><div><strong>{selectedComparisonPilot?.pilot_username||selectedComparisonPilot?.display_name}</strong><span>{r.second.completedStints} stints</span><span>{r.second.verifiedLaps} voltas verificadas</span><b>{formatDrivingLap(r.second.medianLapMs)}</b></div></div><p>{r.canCompare?`Diferença de ritmo mediano: ${r.differenceMs!>0?'+':''}${(r.differenceMs!/1000).toFixed(3)} s (primeiro piloto − segundo).`: 'Amostra insuficiente: é necessário registar pelo menos 5 voltas válidas de cada piloto na mesma prova.'}</p></div>)}</div>:<div className="pm41Empty"><GitCompareArrows size={28}/><strong>{comparePilotId?'Sem provas comparáveis para estes pilotos':'Escolhe um colega para comparar'}</strong><p>Não é possível comparar tempos de pistas diferentes nem atribuir pontuações com base em voltas não observadas.</p></div>}
   </section>}
  </>}
  <footer className="pm41Method"><ShieldCheck size={18}/><div><strong>Origem e limites das estatísticas</strong><p>Stints atribuídos apenas quando existe ID de conta no registo. O tempo de condução corresponde a stints fechados; as voltas só são contadas quando existe histórico local, kart correto e passagem dentro do stint. Nem todas as contas ou dispositivos sincronizam históricos completos. O desempenho por pista não é normalizado por categoria ou condições. Um índice de ritmo competitivo requer referência real de adversários e não é calculado quando essa referência falta.</p></div></footer>
 </main>
}
