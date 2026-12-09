import {useEffect,useState} from 'react'
import {Activity,ArrowRight,CheckCircle2,Flag,FlagTriangleRight,Gauge,Radio,Timer,WifiOff,Clock3,Layers3} from 'lucide-react'
import type {Racer} from './timing/types'
import type {PaceRank} from './paceRank'
import type {LapOverview} from './lapOverview'
import {closestRacers} from './raceControlFocus'
import {RACE_CONTROL_PREFS_KEY,readRaceControlPrefs} from './raceControlPrefs'
import type {CopilotAction,CopilotActionKind} from './copilot'
import {raceDecision,type DecisionAction} from './raceDecision'

type Category={category:string;rank:number|null;total:number}|null

type Props={
 racers:Racer[];kart:string;logoUrl:string|null;pace:PaceRank;category:Category;lapSummary:LapOverview;lapRank:{rank:number;total:number}|null;
 action:CopilotAction;mode:'demo'|'live'|'sim'|'import'|'empty';liveFresh:boolean;
 pitActive:boolean;pitTime:string;pitCount:number;pitMinimum:number|null;
 stintDriver:string|null;stintElapsed:string|null;stintRemaining:string|null;
 penalties:number;warnings:number;
 onSelectKart:(kart:string)=>void;onPace:()=>void;onRanking:()=>void;onStrategy:()=>void;
 onPit:()=>void;onCopilot:(kind:CopilotActionKind)=>void;onPenalties:()=>void;onSetup:()=>void;onArchive:()=>void
}
const asTime=(value:string|null)=>value||'—'
const labelMode=(mode:Props['mode'],fresh:boolean)=>mode==='sim'?'SIMULAÇÃO':mode==='demo'?'ARQUIVO':mode==='import'?'IMPORTADO':mode==='empty'?'SEM TIMING':fresh?'AO VIVO':'LIGAÇÃO SEM DADOS'

export function RaceControlDesktop(p:Props){
 const [prefs,setPrefs]=useState(()=>readRaceControlPrefs(localStorage.getItem(RACE_CONTROL_PREFS_KEY)))
 useEffect(()=>{
  const refresh=()=>setPrefs(readRaceControlPrefs(localStorage.getItem(RACE_CONTROL_PREFS_KEY)))
  window.addEventListener('storage',refresh)
  window.addEventListener('pitmaster:race-control-prefs',refresh)
  return ()=>{window.removeEventListener('storage',refresh);window.removeEventListener('pitmaster:race-control-prefs',refresh)}
 },[])
 const ours=p.racers.find(r=>r.kart===p.kart)
 const hasFeed=p.racers.length>0
 const decision=raceDecision({mode:p.mode,liveFresh:p.liveFresh,hasFeed,selectedKart:!!ours,penaltyCount:p.penalties,pitActive:p.pitActive,action:p.action})
 const [kartSelectOpen,setKartSelectOpen]=useState(false)
 function act(kind:DecisionAction){
  if(kind==='setup')p.onSetup()
  else if(kind==='select-kart'){setKartSelectOpen(true);document.getElementById('pm34-kart-select')?.focus()}
  else if(kind==='penalties')p.onPenalties()
  else if(kind==='ranking')p.onRanking()
  else if(kind==='strategy')p.onStrategy()
  else if(kind==='pit')p.onPit()
  else if(kind==='copilot')p.onCopilot(decision.copilotKind||p.action.kind)
 }
 const pitsLeft=p.pitMinimum===null?null:Math.max(0,p.pitMinimum-p.pitCount)
 const lapCells=[
  {label:'VOLTA MAIS RÁPIDA (PROVA)',value:p.lapSummary.raceBest,note:'Todos os karts'},
  {label:'VOLTA MAIS RÁPIDA (EQUIPA)',value:p.lapSummary.teamBest,note:'Kart selecionado'},
  {label:'MELHOR VOLTA (STINT)',value:p.lapSummary.stintBest,note:'Desde o início registado'},
  {label:'ÚLTIMA VOLTA (STINT)',value:p.lapSummary.stintLast,note:`${p.lapSummary.stintLaps} voltas no stint`},
 ]
 const statusOkay=p.mode==='live'&&p.liveFresh
 return <section className="pm34Control" aria-label="Cockpit da corrida">
  <div className="pm34ControlHeading">
   <div className="pm34HeadIdentity">{p.logoUrl&&<img className="pm34HeadLogo" src={p.logoUrl} alt="Emblema da equipa"/>}<div><span className="pm34Kicker"><Activity size={15}/> PIT WALL · CENTRO DE DECISÃO</span><h2>O que importa. Agora.</h2><p>Próxima decisão, estado do stint e informação confirmada — num único olhar.</p></div></div>
   <div className={`pm34DataState ${statusOkay?'live':p.mode==='sim'?'sim':p.mode==='empty'?'empty':'stale'}`} role="status">
    {statusOkay?<Radio size={16}/>:p.mode==='empty'||p.mode==='live'&&!p.liveFresh?<WifiOff size={16}/>:<Layers3 size={16}/>}
    <span>{labelMode(p.mode,p.liveFresh)}</span>
   </div>
  </div>
  <div className={`pm34CommandGrid ${prefs.reverseColumns?'isReversed':''}`}>
   <section className={`pm34Decision pm34Tone--${decision.tone}`} aria-label="Ação prioritária">
    <div className="pm34DecisionHeader"><span className="pm34ActionIndex">01 / DECIDIR</span><span className="pm34DecisionSource">{decision.source}</span></div>
    <div className="pm34DecisionBody"><span className="pm34Kicker">{decision.eyebrow}</span><h3>{decision.title}</h3><p>{decision.description}</p></div>
    <div className="pm34DecisionFooter"><button type="button" className="pm34PrimaryAction" onClick={()=>act(decision.action)}>{decision.button}<ArrowRight size={19}/></button><span>{p.mode==='sim'?'SIMULAÇÃO · NÃO É UMA CORRIDA REAL':'Confirma sempre as instruções do regulamento'}</span></div>
   </section>
   <section className="pm34StintCard" aria-label="Estado operacional do piloto">
    <div className="pm34StintHead"><span className="pm34ActionIndex">02 / OPERAR</span><span className="pm34PitsLabel">{p.pitActive?'NA BOX':p.stintDriver?'EM PISTA':'POR INICIAR'}</span></div>
    <div className="pm34DriverBox"><span>PILOTO ATUAL</span><strong title={p.stintDriver||'Sem piloto registado'}>{p.stintDriver||'Por definir'}</strong></div>
    <div className="pm34TimeRow"><div><span><Clock3 size={13}/> TEMPO DE STINT</span><strong>{asTime(p.stintElapsed)}</strong></div><div><span><Timer size={13}/> {p.pitActive?'EM BOX':'ATÉ AO LIMITE'}</span><strong className={p.stintRemaining?.startsWith('00:')?'pm34ClockAttention':''}>{p.pitActive?p.pitTime:asTime(p.stintRemaining)}</strong></div></div>
    <div className="pm34OperationalFoot">{prefs.showPits&&<div><span>PARAGENS</span><strong>{p.pitCount}{p.pitMinimum!==null?` / ${p.pitMinimum}`:''}</strong><small>{pitsLeft===null?'Mínimo não definido':pitsLeft===0?'Mínimo registado':`${pitsLeft} por realizar`}</small></div>}<button type="button" className="pm34PitButton" onClick={p.onPit}><FlagTriangleRight size={17}/>{p.pitActive?'Registar saída':'Registar entrada'}</button></div>
   </section>
  </div>
  {hasFeed&&!ours&&<div className="pm34KartGate" role="status"><Flag size={19}/><div><strong>Identifica o teu kart</strong><span>Os indicadores de equipa só ficam disponíveis após selecionares o kart.</span></div><select id="pm34-kart-select" aria-label="Selecionar kart da equipa" value={p.kart&&ours?p.kart:''} onChange={event=>{p.onSelectKart(event.target.value);setKartSelectOpen(false)}} autoFocus={kartSelectOpen}><option value="">Escolher kart</option>{p.racers.map(r=><option key={r.id} value={r.kart}>#{r.kart} · {r.name}</option>)}</select></div>}
  <div className="pm34AtAGlance" aria-label="Indicadores essenciais da corrida">
   <div className="pm34RankMetric"><span>POSIÇÃO OFICIAL</span><strong>{ours?.position!=null?`P${ours.position}`:'—'}</strong><small>{hasFeed?`de ${p.racers.length} karts`:'Sem classificação'}</small><button type="button" onClick={p.onRanking}>Ver classificação <ArrowRight size={14}/></button></div>
   <div className="pm34PaceMetric"><span>RITMO RECENTE</span><strong>{p.pace.label}</strong><small>{p.pace.compared?p.pace.compared+' karts comparados':'Aguarda voltas suficientes'}</small><button type="button" onClick={p.onPace}>Analisar ritmo <ArrowRight size={14}/></button></div>
   {p.category&&<div className="pm34CategoryMetric"><span>CATEGORIA {p.category.category}</span><strong>{p.category.rank!=null?`P${p.category.rank}`:'—'}</strong><small>{p.category.total} karts na categoria</small></div>}
   <div className="pm34HealthMetric"><span>RACE CONTROL</span><strong>{p.penalties>0?`${p.penalties} penal.`:p.warnings>0?`${p.warnings} aviso(s)`:'Sem alertas'}</strong><small>{p.mode==='live'&&p.liveFresh?'Comunicados no feed':'Informação não confirmada em direto'}</small><button type="button" onClick={p.onPenalties}>Ver ocorrências <ArrowRight size={14}/></button></div>
  </div>
  <section className="pm34LapSector" aria-label="Quatro tempos de volta essenciais"><div className="pm34SectorTitle"><span className="pm34ActionIndex">03 / DESEMPENHO</span><button type="button" onClick={p.onPace}>Abrir análise de voltas <ArrowRight size={15}/></button></div><div className="pm34LapGrid">{lapCells.map(item=><div key={item.label} className="pm34LapCell"><span>{item.label}</span><strong>{item.value||'—'}</strong><small>{item.note}</small></div>)}</div></section>
  <section className="pm34StandingsSector" aria-label="Rivais na classificação"><div className="pm34SectorTitle"><div><span className="pm34ActionIndex">04 / CONTEXTO</span><h3>Rivais na classificação</h3></div><button type="button" onClick={p.onRanking}>Tabela completa <ArrowRight size={15}/></button></div>
   {prefs.showTable?<div className="pm34StandingsTable"><table><thead><tr><th>POS.</th><th>EQUIPA · KART</th><th>GAP OFICIAL</th><th>ÚLTIMA VOLTA</th></tr></thead><tbody>{hasFeed?closestRacers(p.racers,p.kart).map(r=><tr key={r.id} className={r.kart===p.kart?'ours':''}><td>{r.position!=null?`P${r.position}`:'—'}</td><td><button type="button" onClick={()=>p.onSelectKart(r.kart)} title="Acompanhar este kart"><strong>{r.name||'Equipa por definir'}</strong><span>Kart #{r.kart}</span></button></td><td>{r.gap||'—'}</td><td>{r.lastLap||'—'}</td></tr>):<tr><td colSpan={4} className="pm34NoData">A classificação aparecerá quando o Live Timing enviar participantes.</td></tr>}</tbody></table></div>:<p className="pm34HideNote">Tabela ocultada nas definições do perfil.</p>}
   <div className="pm34SectorFoot"><span><CheckCircle2 size={15}/> Posições oficiais do feed; as projeções são apresentadas separadamente.</span><button type="button" onClick={p.onArchive}>Consultar histórico <ArrowRight size={15}/></button></div>
  </section>
  <div className="pm34ControlExit"><span><Gauge size={17}/> Precisas de preparar regras, pilotos ou trocar a fonte?</span><button type="button" onClick={p.onSetup}>Configurar esta prova <ArrowRight size={16}/></button><button type="button" onClick={p.onStrategy}>Estratégia <ArrowRight size={16}/></button></div>
 </section>
}
