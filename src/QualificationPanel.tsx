import {FlagTriangleRight,Target,ArrowRight,Flag,Settings2,Info} from 'lucide-react'
import type {TimingState} from './timing/types'
import {parseLapTime} from './pace'
import type {PhaseConfig} from './racePhases'
import {PHASES} from './racePhases'
import type {UniversalSession} from './domain/universalRace'

type Props={
  config:PhaseConfig
  onChange:(next:PhaseConfig)=>void
  data:TimingState
  selectedKart:string
  onRace:()=>void
  activeSource:string
  sessions:UniversalSession[]
  activeSessionId:string|null
  onSelectSession:(id:string)=>void
  onConfigureSessions:()=>void
}
type QualStage = 'practice'|'qualifying'|'superqualifying'
const qualStages:QualStage[]=['practice','qualifying','superqualifying']
const stageFor=(session:UniversalSession):QualStage|null=>session.kind==='time-attack'?'practice':qualStages.includes(session.kind as QualStage)?session.kind as QualStage:null

export function QualificationPanel({config,onChange,data,selectedKart,onRace,activeSource,sessions,activeSessionId,onSelectSession,onConfigureSessions}:Props){
  const trackedSession=sessions.find(session=>session.id===activeSessionId)??null
  const available=sessions.filter(session=>stageFor(session)!==null)
  const stage=trackedSession&&stageFor(trackedSession)?stageFor(trackedSession)!:(qualStages.includes(config.current as QualStage)?config.current as QualStage:'qualifying')
  // When the race has explicit sessions, their identity is the source of truth.
  const legacyItems: {id:string|null;stage:QualStage;label:string}[] = [
    ...(config.practice?[{id:null,stage:'practice' as const,label:'Treinos'}]:[]),
    {id:null,stage:'qualifying',label:'Qualificação'},
    ...(config.superqualifying?[{id:null,stage:'superqualifying' as const,label:'Superqualificação'}]:[])
  ]
  const items=available.length?available.map(session=>({id:session.id,stage:stageFor(session)!,label:session.name})):legacyItems
  const noActiveQualification=available.length>0&&(!trackedSession||stageFor(trackedSession)===null)
  const rows=noActiveQualification?[]:[...data.racers].filter(r=>parseLapTime(r.bestLap)!==null).sort((a,b)=>(parseLapTime(a.bestLap)||Infinity)-(parseLapTime(b.bestLap)||Infinity))
  const myKart=trackedSession?.kart||config.karts[stage]||selectedKart
  const mine=rows.find(r=>r.kart===myKart)
  const myTime=parseLapTime(mine?.bestLap??'')
  const poleTime=parseLapTime(rows[0]?.bestLap??'')
  const rank=mine?rows.indexOf(mine)+1:null
  const minutesClock=(ms:number|null)=>ms===null?'—':(ms/1000).toFixed(3)+' s'
  const sourceValid=data.meta?.rankingKey==='by_time' || !data.meta
  const qualifyingMinutes=trackedSession?.kind==='qualifying'?trackedSession.durationMinutes??config.qualifyingMinutes:config.qualifyingMinutes
  return <div className="qualificationPage">
    <div className="raceHubIntro"><div><div className="overline">PITMASTER / SESSÃO DE TEMPOS</div><h1>Qualificação<span>.</span></h1><p>Aqui acompanhas voltas e posições. Adiciona e edita sessões apenas em Preparação.</p></div><div className="pm42QualPageActions"><button className="quietBtn" onClick={onConfigureSessions}><Settings2 size={17}/> Gerir sessões</button><button className="quietBtn" onClick={onRace}>Ir para cockpit <ArrowRight size={17}/></button></div></div>
    <div className="pm42SessionMonitor"><div><Flag size={17}/><span><strong>Fase em acompanhamento</strong><small>{trackedSession?.name||'Sem sessão explícita ativada'} · {activeSource}</small></span></div><button type="button" onClick={onConfigureSessions}>Configurar fases <ArrowRight size={15}/></button></div>
    <div className="qualTabs" aria-label="Sessões de treinos e qualificação">{items.map(item=><button type="button" key={item.id??item.stage} className={(item.id?item.id===activeSessionId:stage===item.stage)?'selected':''} onClick={()=>item.id?onSelectSession(item.id):onChange({...config,current:item.stage})}>{item.label}</button>)}</div>
    {noActiveQualification&&<div className="pm42QualNotice" role="status"><Info size={18}/><span>Esta não é a sessão em acompanhamento. Seleciona uma das fases acima para a ativar; mudar de sessão pode desligar a ligação ao Live Timing.</span></div>}
    <div className="qualGrid">
      <section className="card qualHero"><span className="overline"><Target size={14}/> NOSSA EQUIPA · {PHASES.find(p=>p.value===stage)?.label}</span>{qualifyingMinutes&&stage==='qualifying'&&<p className="qualPresetNote">Duração prevista: {qualifyingMinutes} min · o relógio é fornecido pelo Live Timing</p>}<div className="qualHeroTop"><div><small>POSIÇÃO POR MELHOR VOLTA</small><strong>{rank?`P${rank}`:'—'}</strong></div><div><small>SESSÃO</small><strong className="qualCountdown">{noActiveQualification?'—':data.counter||'—'}</strong></div></div><div className="qualMetrics"><div><span>MELHOR VOLTA</span><strong>{mine?.bestLap||'—'}</strong></div><div><span>ÚLTIMA VOLTA</span><strong>{mine?.lastLap||'—'}</strong></div><div><span>GAP PARA P1</span><strong>{myTime!==null&&poleTime!==null?`+${minutesClock(myTime-poleTime)}`:'—'}</strong></div></div><div className="qualSectorStrip">{(mine?.sectors||[]).filter((_,i)=>i<Math.max(1,data.meta?.numberOfSectors||3)).map((sector,i)=><div key={i}><span>SETOR {i+1}</span><strong>{sector&&sector!=='-'?sector:'—'}</strong></div>)}</div><div className="qualMap"><label>O NOSSO KART NESTA FASE</label><strong>#{myKart||'—'}</strong><p>O kart de cada fase é configurado em Preparação → Sessões. <button type="button" onClick={onConfigureSessions}>Alterar kart <ArrowRight size={13}/></button></p></div></section>
      <section className="card qualStandings"><div className="cardHeading"><div><div className="overline"><FlagTriangleRight size={14}/> CLASSIFICAÇÃO DA SESSÃO</div><h2>Melhores voltas</h2></div><span className="sectionTag">{activeSource}</span></div>{!sourceValid&&!noActiveQualification&&<p className="strategyIssue">O feed não está ordenado por melhor volta; os resultados são calculados a partir das melhores voltas recebidas.</p>}<div className="qualRows">{rows.slice(0,40).map((r,i)=><div key={r.id} className={`qualRow ${r.kart===myKart?'qualRowMine':''}`}><b>P{i+1}</b><span><strong>{r.name}</strong><small>Kart #{r.kart} · {r.laps??0} voltas</small></span><div><strong>{r.bestLap}</strong><small>{poleTime!==null&&parseLapTime(r.bestLap)!==null?`+${((parseLapTime(r.bestLap)!-poleTime)/1000).toFixed(3)}s`:'—'}</small></div></div>)}{rows.length===0&&<p className="hint">{noActiveQualification?'Ativa a sessão de qualificação para acompanhar as voltas correspondentes.':'A aguardar voltas válidas desta sessão.'}</p>}</div></section>
    </div>
  </div>
}
