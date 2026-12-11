import {useEffect,useState} from 'react'
import {Activity,ArrowRight,ArrowUp,ArrowDown,CheckCircle2,Flag,FlagTriangleRight,Gauge,Radio,Timer,WifiOff,Clock3,Layers3} from 'lucide-react'
import type {Racer} from './timing/types'
import type {PaceRank} from './paceRank'
import type {LapOverview} from './lapOverview'
import type {RivalPace} from './rivalPace.ts'
import type {passageNeighbors} from './trackProximity.ts'
import {timingAgeLabel} from './timingHealth'
import {RACE_CONTROL_PREFS_KEY,readRaceControlPrefs} from './raceControlPrefs'
import type {CopilotAction,CopilotActionKind} from './copilot'
import {raceDecision,type DecisionAction} from './raceDecision'
import {OperationsInbox} from './OperationsInbox'

type Category={category:string;rank:number|null;total:number}|null

type Props={
 racers:Racer[];kart:string;logoUrl:string|null;pace:PaceRank;category:Category;lapSummary:LapOverview;lapRank:{rank:number;total:number}|null;
 action:CopilotAction;mode:'demo'|'live'|'sim'|'import'|'empty';liveFresh:boolean;feedAgeMs:number|null;
 pitActive:boolean;pitTime:string;pitCount:number;pitMinimum:number|null;
 stintDriver:string|null;stintElapsed:string|null;stintRemaining:string|null;
 penalties:number;warnings:number;proximity:ReturnType<typeof passageNeighbors>;paceAhead:RivalPace|null;paceBehind:RivalPace|null;notices:Array<{kart:string|null;type:string}>;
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
 const [inspectKart,setInspectKart]=useState<string|null>(null)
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
    <span>{labelMode(p.mode,p.liveFresh)}{p.mode==='live'&&<> · {timingAgeLabel(p.feedAgeMs)}</>}</span>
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
  <OperationsInbox input={{mode:p.mode,liveFresh:p.liveFresh,penalties:p.penalties,warnings:p.warnings,pitActive:p.pitActive,stintRemaining:p.stintRemaining}} onAction={action=>{
    if(action==='timing')p.onSetup()
    else if(action==='notices')p.onPenalties()
    else p.onStrategy()
  }}/>
  {hasFeed&&!ours&&<div className="pm34KartGate" role="status"><Flag size={19}/><div><strong>Identifica o teu kart</strong><span>Os indicadores de equipa só ficam disponíveis após selecionares o kart.</span></div><select id="pm34-kart-select" aria-label="Selecionar kart da equipa" value={p.kart&&ours?p.kart:''} onChange={event=>{p.onSelectKart(event.target.value);setKartSelectOpen(false)}} autoFocus={kartSelectOpen}><option value="">Escolher kart</option>{p.racers.map(r=><option key={r.id} value={r.kart}>#{r.kart} · {r.name}</option>)}</select></div>}
  <div className="pm34AtAGlance" aria-label="Indicadores essenciais da corrida">
   <div className="pm34RankMetric"><span>POSIÇÃO OFICIAL</span><strong>{p.mode==='live'&&!p.liveFresh?'—':ours?.position!=null?`P${ours.position}`:'—'}</strong><small>{p.mode==='live'&&!p.liveFresh?`Última leitura: ${ours?.position!=null?`P${ours.position}`:'—'} · não atualizada`:hasFeed?`de ${p.racers.length} karts`:'Sem classificação'}</small><button type="button" onClick={p.onRanking}>Ver classificação <ArrowRight size={14}/></button></div>
   <div className="pm34PaceMetric"><span>RITMO RECENTE</span><strong>{p.pace.label}</strong><small>{p.pace.compared?p.pace.compared+' karts comparados':'Aguarda voltas suficientes'}</small><button type="button" onClick={p.onPace}>Analisar ritmo <ArrowRight size={14}/></button></div>
   {p.category&&<div className="pm34CategoryMetric"><span>CATEGORIA {p.category.category}</span><strong>{p.category.rank!=null?`P${p.category.rank}`:'—'}</strong><small>{p.category.total} karts na categoria</small></div>}
   <div className="pm34HealthMetric"><span>RACE CONTROL</span><strong>{p.penalties>0?`${p.penalties} penal.`:p.warnings>0?`${p.warnings} aviso(s)`:'Sem alertas'}</strong><small>{p.mode==='live'&&p.liveFresh?'Comunicados no feed':'Informação não confirmada em direto'}</small><button type="button" onClick={p.onPenalties}>Ver ocorrências <ArrowRight size={14}/></button></div>
  </div>
  <section className="pm34LapSector" aria-label="Quatro tempos de volta essenciais"><div className="pm34SectorTitle"><span className="pm34ActionIndex">03 / DESEMPENHO</span><button type="button" onClick={p.onPace}>Abrir análise de voltas <ArrowRight size={15}/></button></div><div className="pm34LapGrid">{lapCells.map(item=><div key={item.label} className="pm34LapCell"><span>{item.label}</span><strong>{item.value||'—'}</strong><small>{item.note}</small></div>)}</div></section>
  <section className="pm34StandingsSector pm38Proximity" aria-label="Karts à frente e atrás em pista">
   <div className="pm34SectorTitle"><div><span className="pm34ActionIndex">04 / TRACK INTELLIGENCE</span><h3>Quem está à tua volta</h3></div><button type="button" onClick={p.onRanking}>Classificação oficial <ArrowRight size={15}/></button></div>
   <p className="pm38ProximityHint">Intervalos provisórios apenas entre passagens na <strong>mesma volta e no mesmo ponto</strong>. Não são GPS nem intervalos oficiais. {p.mode==='sim'?'Dados simulados.':p.mode==='live'&&p.liveFresh?'Feed em direto.':'Dados em arquivo, ausentes ou por confirmar.'}</p>
   <div className="pm38ProximityGrid">
    {(['ahead','mine','behind'] as const).map(slot=>{
      const peer=slot==='ahead'?p.proximity?.ahead:slot==='behind'?p.proximity?.behind:null
      const racer=peer?p.racers.find(r=>r.kart===peer.kart):slot==='mine'?ours:undefined
      const pace=slot==='ahead'?p.paceAhead:p.paceBehind
      const paceLabel=pace?pace.differenceMs>150?`Nós +${(pace.differenceMs/1000).toFixed(2)} s/volta mais rápidos`:pace.differenceMs < -150?`Rival +${(-pace.differenceMs/1000).toFixed(2)} s/volta mais rápido`:'Ritmo semelhante':'Ritmo por comparar'
      const noticeCount=peer?p.notices.filter(n=>n.kart===peer.kart&&['warning','penalty'].includes(n.type)).length:0
      if(slot==='mine')return <div className="pm38Neighbor pm38NeighborMine" key={slot}><span className="pm38NeighborTag">TU NA PISTA</span><strong className="pm38NeighborName">{ours?`#${ours.kart} · ${ours.name}`:p.kart?`Kart #${p.kart} · Ainda sem dados`:'Seleciona o teu kart'}</strong><div className="pm38NeighborMetrics"><span>{ours?.position?`P${ours.position}`:'Sem posição'} · {ours?.laps??'—'} voltas</span><span>Última: {ours?.lastLap||'—'}</span></div><small>{p.proximity?`Ponto ${p.proximity.mine.marker} · ${new Date(p.proximity.mine.receivedAt).toLocaleTimeString('pt-PT')}`:'À espera de passagem comparável'}</small></div>
      return <div className={`pm38Neighbor ${slot==='ahead'?'pm38NeighborAhead':'pm38NeighborBehind'}`} key={slot}><span className="pm38NeighborTag">{slot==='ahead'?<ArrowUp size={15}/>:<ArrowDown size={15}/>} {slot==='ahead'?'À TUA FRENTE':'ATRÁS DE TI'}</span>
       <div className="pm38NeighborPrimary"><strong className="pm38NeighborName">{peer?`#${peer.kart} · ${racer?.name||peer.name}`:'— · Sem passagem comparável'}</strong><div><strong className="pm38NeighborGap">{peer?`${peer.seconds.toFixed(3)} s`:'—'}</strong><small>Intervalo estimado</small></div></div>
       <div className="pm38NeighborMetrics"><span>{racer?.position?`Posição P${racer.position}`:'Posição não confirmada'}</span><span>Última: {racer?.lastLap||'—'}</span><span>Pits: {racer?.pitCount??(racer?.pits||'—')}</span></div>
       <div className={`pm38NeighborPace ${pace?.status==='faster'?'risk':pace?.status==='slower'?'gain':''}`}><Activity size={15}/><span>{paceLabel}</span>{noticeCount>0&&<strong>{noticeCount} aviso(s)</strong>}</div>
       {peer&&<button type="button" className="pm38NeighborInspect" aria-expanded={inspectKart===peer.kart} onClick={()=>setInspectKart(current=>current===peer.kart?null:peer.kart)}>{inspectKart===peer.kart?'Recolher detalhes':'Analisar rival'} <ArrowRight size={14}/></button>}
      </div>
    })}
   </div>
   {inspectKart&&(()=>{const peer=p.racers.find(r=>r.kart===inspectKart);const pace=p.proximity?.ahead?.kart===inspectKart?p.paceAhead:p.proximity?.behind?.kart===inspectKart?p.paceBehind:null;return peer?<div className="pm38NeighborDetail" role="region" aria-label={`Detalhes do kart ${inspectKart}`}><div><strong>#{peer.kart} · {peer.name}</strong><button type="button" onClick={()=>setInspectKart(null)}>Fechar</button></div><dl><div><dt>Posição oficial</dt><dd>{peer.position?`P${peer.position}`:'—'}</dd></div><div><dt>Última / melhor</dt><dd>{peer.lastLap||'—'} / {peer.bestLap||'—'}</dd></div><div><dt>Pits registados</dt><dd>{peer.pitCount??(peer.pits||'—')}</dd></div><div><dt>Ritmo recente (mediana)</dt><dd>{pace?`${(pace.rivalMedianMs/1000).toFixed(3)} s · ${pace.rivalSamples} voltas`:'Aguarda dados'}</dd></div><div><dt>Penalizações / avisos no feed</dt><dd>{p.notices.filter(n=>n.kart===inspectKart&&['warning','penalty'].includes(n.type)).length}</dd></div></dl><small>Os detalhes de passagem são estimativas. Pits e posições dependem do fornecedor de cronometragem.</small></div>:null})()}
   <div className="pm34SectorFoot"><span><CheckCircle2 size={15}/> À frente / atrás em pista. Rivais virtuais e classificação completa estão em Análise.</span><button type="button" onClick={p.onArchive}>Consultar histórico <ArrowRight size={15}/></button></div>
  </section>
  <div className="pm34ControlExit"><span><Gauge size={17}/> Precisas de preparar regras, pilotos ou trocar a fonte?</span><button type="button" onClick={p.onSetup}>Configurar esta prova <ArrowRight size={16}/></button><button type="button" onClick={p.onStrategy}>Estratégia <ArrowRight size={16}/></button></div>
 </section>
}
