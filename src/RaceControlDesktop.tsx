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
import {KartPicker} from './KartPicker'
import {classificationNeighbors} from './classificationNeighbors'
import type {StintProjection} from './autoStints'

type Category={category:string;rank:number|null;total:number}|null

type Props={
 racers:Racer[];kart:string;logoUrl:string|null;pace:PaceRank;category:Category;lapSummary:LapOverview;lapRank:{rank:number;total:number}|null;
 action:CopilotAction;mode:'demo'|'live'|'sim'|'import'|'empty';liveFresh:boolean;feedAgeMs:number|null;observedLaps:number;observedPassages:number;
 pitActive:boolean;pitTime:string;pitCount:number;pitMinimum:number|null;
 stintDriver:string|null;stintElapsed:string|null;stintRemaining:string|null;
 raceFinished:boolean;canReopenRace:boolean;stintAutomatic:boolean;autoTimeline:StintProjection[];recordedStints:number;onFinishRace:()=>void;onReopenRace:()=>void;onStints:()=>void;
 penalties:number;warnings:number;proximity:ReturnType<typeof passageNeighbors>;paceAhead:RivalPace|null;paceBehind:RivalPace|null;notices:Array<{kart:string|null;type:string}>;
 onSelectKart:(kart:string)=>void;onPace:()=>void;onRanking:()=>void;onStrategy:()=>void;
 onPit:()=>void;onCopilot:(kind:CopilotActionKind)=>void;onPenalties:()=>void;onSetup:()=>void;onArchive:()=>void
}
const asTime=(value:string|null)=>value||'—'
const labelMode=(mode:Props['mode'],fresh:boolean,participants:number)=>mode==='sim'?'SIMULAÇÃO':mode==='demo'?'ARQUIVO':mode==='import'?'IMPORTADO':mode==='empty'?'SEM TIMING':fresh&&participants>0?'CLASSIFICAÇÃO EM DIRETO':fresh?'LIGADO · SEM CLASSIFICAÇÃO':'LIGAÇÃO SEM DADOS'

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
 const officialNeighbors=classificationNeighbors(p.racers,p.kart)
 const anyOfficialFallback=(!p.proximity?.ahead&&!!officialNeighbors.ahead)||(!p.proximity?.behind&&!!officialNeighbors.behind)
 const decision=raceDecision({mode:p.mode,liveFresh:p.liveFresh,hasFeed,selectedKart:!!ours,penaltyCount:p.penalties,pitActive:p.pitActive,action:p.action})
 const [inspectKart,setInspectKart]=useState<string|null>(null)
 function act(kind:DecisionAction){
  if(kind==='setup')p.onSetup()
  else if(kind==='select-kart'){document.querySelector<HTMLButtonElement>('.pm34KartGate .pm44KartButton')?.click()}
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
  {label:p.lapSummary.stintLast?'ÚLTIMA VOLTA (STINT)':'ÚLTIMA VOLTA (FEED)',value:p.lapSummary.stintLast||ours?.lastLap||null,note:p.lapSummary.stintLaps?`${p.lapSummary.stintLaps} voltas neste stint`:ours?.lastLap?'Ainda sem volta registada neste stint':'Sem volta disponível no feed'},
 ]
 const statusOkay=p.mode==='live'&&p.liveFresh&&!p.raceFinished
 return <section className="pm34Control" aria-label="Cockpit da corrida">
  <div className="pm34ControlHeading">
   <div className="pm34HeadIdentity">{p.logoUrl&&<img className="pm34HeadLogo" src={p.logoUrl} alt="Emblema da equipa"/>}<div><span className="pm34Kicker"><Activity size={15}/> PIT WALL · CENTRO DE DECISÃO</span><h2>O que importa. Agora.</h2><p>Próxima decisão, estado do stint e informação confirmada — num único olhar.</p></div></div>
   <div className={`pm34DataState ${statusOkay?'live':p.mode==='sim'?'sim':p.mode==='empty'?'empty':'stale'}`} role="status">
    {statusOkay?<Radio size={16}/>:p.mode==='empty'||p.mode==='live'&&!p.liveFresh?<WifiOff size={16}/>:<Layers3 size={16}/>}
    <span>{p.raceFinished?'PROVA TERMINADA':labelMode(p.mode,p.liveFresh,p.racers.length)}{p.mode==='live'&&!p.raceFinished&&<> · {timingAgeLabel(p.feedAgeMs)}</>}</span>
   </div>
  </div>
  <div className={`pm34CommandGrid ${prefs.reverseColumns?'isReversed':''}`}>
   <section className={`pm34Decision pm34Tone--${decision.tone}`} aria-label="Ação prioritária">
    <div className="pm34DecisionHeader"><span className="pm34ActionIndex">01 / DECIDIR</span><span className="pm34DecisionSource">{p.raceFinished?'Resultado final':decision.source}</span></div>
    <div className="pm34DecisionBody"><span className="pm34Kicker">{p.raceFinished?'SESSÃO CONCLUÍDA':decision.eyebrow}</span><h3>{p.raceFinished?'Corrida terminada':decision.title}</h3><p>{p.raceFinished?'Cronómetro congelado. Consulta os stints registados, a classificação e as estimativas da estratégia.':decision.description}</p></div>
    <div className="pm34DecisionFooter"><button type="button" className="pm34PrimaryAction" onClick={()=>p.raceFinished?p.onStints():act(decision.action)}>{p.raceFinished?'Ver stints':decision.button}<ArrowRight size={19}/></button><span>{p.mode==='sim'?'SIMULAÇÃO · NÃO É UMA CORRIDA REAL':'Confirma sempre as instruções do regulamento'}</span></div>
   </section>
   <section className="pm34StintCard" aria-label="Estado operacional do piloto">
    <div className="pm34StintHead"><span className="pm34ActionIndex">02 / OPERAR</span><span className="pm34PitsLabel">{p.raceFinished?'TERMINADA':p.pitActive?'NA BOX':p.stintDriver?'EM PISTA':'POR INICIAR'}</span></div>
    <div className="pm34DriverBox"><span>{p.raceFinished?'ÚLTIMO PILOTO':'PILOTO ATUAL'}{p.stintAutomatic?' · INFERIDO':''}</span><strong title={p.stintDriver||'Sem piloto registado'}>{p.stintDriver||'Por definir'}</strong></div>
    <div className="pm34TimeRow"><div><span><Clock3 size={13}/> {p.raceFinished?'DURAÇÃO FINAL':'TEMPO DE STINT'}</span><strong>{asTime(p.stintElapsed)}</strong></div><div><span><Timer size={13}/> {p.raceFinished?'ESTADO':p.pitActive?'EM BOX':'ATÉ AO LIMITE'}</span><strong className={p.stintRemaining?.startsWith('00:')?'pm34ClockAttention':''}>{p.raceFinished?'FIM':p.pitActive?p.pitTime:asTime(p.stintRemaining)}</strong></div></div>
    <div className="pm34OperationalFoot">{prefs.showPits&&<div><span>PARAGENS</span><strong>{p.pitCount}{p.pitMinimum!==null?` / ${p.pitMinimum}`:''}</strong><small>{pitsLeft===null?'Mínimo não definido':pitsLeft===0?'Mínimo registado':`${pitsLeft} por realizar`}</small></div>}<button type="button" className="pm34PitButton" onClick={p.raceFinished?p.onStints:p.onPit}><FlagTriangleRight size={17}/>{p.raceFinished?'Ver stints':p.pitActive?'Registar saída':'Registar entrada'}</button></div>
   </section>
  </div>
  {p.mode==='live'&&<section className="pm49AutoStints" aria-label="Simulação automática dos stints">
    <div className="pm49AutoStintsHeading"><div><span className="pm34ActionIndex">STINTS · ACOMPANHAMENTO AUTOMÁTICO</span><h3>{p.raceFinished?'Resumo dos stints':'Stints previstos durante a prova'}</h3><p>{p.recordedStints} stint(s) registado(s) desde que começaste a acompanhar · Previsões não são passagens oficiais.</p></div>
      <div className="pm49AutoActions"><button type="button" className="quietBtn" onClick={p.onStints}>Ver histórico</button>{p.raceFinished?<button type="button" className="quietBtn" onClick={p.onReopenRace} disabled={!p.canReopenRace} title={!p.canReopenRace?'O Live Timing ainda assinala fim de prova. Não é possível reabrir sem nova sessão.':'Reabrir sessão terminada manualmente'}>Reabrir sessão</button>:<button type="button" className="quietBtn" onClick={p.onFinishRace}>Terminar sessão</button>}</div>
    </div>
    {p.autoTimeline.length&&p.mode==='live'&&!p.raceFinished&&p.autoTimeline.every(item=>item.status==='future')?<p className="pm49AutoMissing">Plano estimado disponível. A aguardar o tempo restante para identificar automaticamente o stint atual.</p>:null}
    {p.autoTimeline.length? <div className="pm49StintRail">{p.autoTimeline.map(item=><div key={item.number} className={`pm49StintSegment ${item.status==='current-estimate'?'isCurrent':item.status==='completed-estimate'?'isPast':'isFuture'}`}><span>STINT {item.number} · {item.status==='completed-estimate'?'ESTIMADO CONCLUÍDO':item.status==='current-estimate'?'ESTIMADO EM CURSO':'PREVISTO'}</span><strong>{item.driver}</strong><small>{Math.floor(item.startMs/60000)}–{Math.floor(item.endMs/60000)} min de prova</small></div>)}</div>
      :<p className="pm49AutoMissing">Sem simulação do calendário completo: configura a duração da prova, os pilotos e um plano (ou limites que permitam gerar o plano automaticamente).</p>}
    <p className="pm49AutoDisclaimer">O tempo e o piloto do stint observado são inferidos até confirmação. O histórico real apenas incorpora dados observados/registados; o plano automático não cria pits fictícios.</p>
  </section>}
  <OperationsInbox input={{mode:p.mode,liveFresh:p.liveFresh,penalties:p.penalties,warnings:p.warnings,pitActive:p.pitActive,stintRemaining:p.stintRemaining}} onAction={action=>{
    if(action==='timing')p.onSetup()
    else if(action==='notices')p.onPenalties()
    else p.onStrategy()
  }}/>
  {p.mode==='live'&&<div className="pm47FeedCoverage" aria-label="Cobertura da cronometragem" role="status"><span><Radio size={13}/> {p.racers.length} karts na grelha</span><span>{p.observedLaps} voltas recebidas desde a ligação</span><span>{p.observedPassages} passagens registadas</span><small>{p.observedLaps===0?'A grelha pode conter melhores/últimos tempos, mas ainda não há histórico de voltas para calcular ritmo.':p.observedPassages===0?'Histórico de voltas disponível; sem passagens confirmadas para calcular intervalos em pista.':'Histórico e passagens a atualizar em direto.'}</small></div>}
  {hasFeed&&!ours&&<div className="pm34KartGate" role="status"><Flag size={19}/><div><strong>Identifica o teu kart</strong><span>Os indicadores de equipa só ficam disponíveis após selecionares o kart.</span></div><KartPicker value={p.kart&&ours?p.kart:''} options={p.racers.map(r=>({kart:r.kart,name:r.name,position:r.position}))} onChange={p.onSelectKart}/></div>}
  <div className="pm34AtAGlance" aria-label="Indicadores essenciais da corrida">
   <div className="pm34RankMetric"><span>POSIÇÃO OFICIAL</span><strong>{p.mode==='live'&&!p.liveFresh?'—':ours?.position!=null?`P${ours.position}`:'—'}</strong><small>{p.mode==='live'&&!p.liveFresh?`Última leitura: ${ours?.position!=null?`P${ours.position}`:'—'} · não atualizada`:hasFeed?`de ${p.racers.length} karts`:'Sem classificação'}</small><button type="button" onClick={p.onRanking}>Ver classificação <ArrowRight size={14}/></button></div>
   <div className="pm34PaceMetric"><span>RITMO RECENTE</span><strong>{p.pace.rank!==null?p.pace.label:'—'}</strong><small>{p.pace.rank!==null?`${p.pace.compared} de ${p.pace.total} karts com ritmo comparável`:p.pace.sampleOwn?`${p.pace.sampleOwn} volta(s) registada(s) · aguarda comparações`:ours?.lastLap?`Feed: ${ours.lastLap} na última volta · aguarda histórico`:'Aguarda voltas completas no feed'}</small><button type="button" onClick={p.onPace}>Analisar ritmo <ArrowRight size={14}/></button></div>
   {p.category&&<div className="pm34CategoryMetric"><span>CATEGORIA {p.category.category}</span><strong>{p.category.rank!=null?`P${p.category.rank}`:'—'}</strong><small>{p.category.total} karts na categoria</small></div>}
   <div className="pm34HealthMetric"><span>RACE CONTROL</span><strong>{p.penalties>0?`${p.penalties} penal.`:p.warnings>0?`${p.warnings} aviso(s)`:'Sem alertas'}</strong><small>{p.mode==='live'&&p.liveFresh?'Comunicados no feed':'Informação não confirmada em direto'}</small><button type="button" onClick={p.onPenalties}>Ver ocorrências <ArrowRight size={14}/></button></div>
  </div>
  <section className="pm34LapSector" aria-label="Quatro tempos de volta essenciais"><div className="pm34SectorTitle"><span className="pm34ActionIndex">03 / DESEMPENHO</span><button type="button" onClick={p.onPace}>Abrir análise de voltas <ArrowRight size={15}/></button></div><div className="pm34LapGrid">{lapCells.map(item=><div key={item.label} className="pm34LapCell"><span>{item.label}</span><strong>{item.value||'—'}</strong><small>{item.note}</small></div>)}</div></section>
  <section className="pm34StandingsSector pm38Proximity" aria-label="Karts à frente e atrás em pista">
   <div className="pm34SectorTitle"><div><span className="pm34ActionIndex">04 / TRACK INTELLIGENCE</span><h3>Quem está à tua volta</h3></div><button type="button" onClick={p.onRanking}>Classificação oficial <ArrowRight size={15}/></button></div>
   <p className="pm38ProximityHint">Intervalos em pista apenas entre passagens na <strong>mesma volta e no mesmo ponto</strong>. Não são GPS. {anyOfficialFallback?'Quando faltam passagens, mostramos rivais pela classificação oficial — a posição na tabela não prova proximidade em pista. ':''}{p.mode==='sim'?'Dados simulados.':p.mode==='live'&&p.liveFresh?'Feed em direto.':'Dados em arquivo, ausentes ou por confirmar.'}</p>
   <div className="pm38ProximityGrid">
    {(['ahead','mine','behind'] as const).map(slot=>{
      const passage=slot==='ahead'?p.proximity?.ahead:slot==='behind'?p.proximity?.behind:null
      const standing=slot==='ahead'?officialNeighbors.ahead:slot==='behind'?officialNeighbors.behind:null
      const fromClassification=!passage&&!!standing
      const racer=passage?p.racers.find(r=>r.kart===passage.kart):slot==='mine'?ours:standing??undefined
      const kart=passage?.kart??racer?.kart
      const pace=passage?(slot==='ahead'?p.paceAhead:p.paceBehind):null
      const paceLabel=pace?pace.differenceMs>150?`Nós +${(pace.differenceMs/1000).toFixed(2)} s/volta mais rápidos`:pace.differenceMs < -150?`Rival +${(-pace.differenceMs/1000).toFixed(2)} s/volta mais rápido`:'Ritmo semelhante':'Ritmo por comparar'
      const noticeCount=kart?p.notices.filter(n=>n.kart===kart&&['warning','penalty'].includes(n.type)).length:0
      if(slot==='mine')return <div className="pm38Neighbor pm38NeighborMine" key={slot}><span className="pm38NeighborTag">TU NA PISTA</span><strong className="pm38NeighborName">{ours?`#${ours.kart} · ${ours.name}`:p.kart?`Kart #${p.kart} · Ainda sem dados`:'Seleciona o teu kart'}</strong><div className="pm38NeighborMetrics"><span>{ours?.position?`P${ours.position}`:'Sem posição'} · {ours?.laps??'—'} voltas</span><span>Última: {ours?.lastLap||'—'}</span></div><small>{p.proximity?`Ponto ${p.proximity.mine.marker} · ${new Date(p.proximity.mine.receivedAt).toLocaleTimeString('pt-PT')}`:'Sem passagem comparável desde que ligaste'}</small></div>
      return <div className={`pm38Neighbor ${slot==='ahead'?'pm38NeighborAhead':'pm38NeighborBehind'}`} key={slot}><span className="pm38NeighborTag">{slot==='ahead'?<ArrowUp size={15}/>:<ArrowDown size={15}/>} {fromClassification?(slot==='ahead'?'À FRENTE NA CLASSIFICAÇÃO':'ATRÁS NA CLASSIFICAÇÃO'):slot==='ahead'?'À TUA FRENTE EM PISTA':'ATRÁS DE TI EM PISTA'}</span>
       <div className="pm38NeighborPrimary"><strong className="pm38NeighborName">{kart?`#${kart} · ${racer?.name||passage?.name||'Kart'}`:'— · Sem dados comparáveis'}</strong><div><strong className="pm38NeighborGap">{passage?`${passage.seconds.toFixed(3)} s`:'—'}</strong><small>{passage?'Intervalo estimado':fromClassification?'Intervalo em pista não disponível':'Sem intervalo comparável'}</small></div></div>
       <div className="pm38NeighborMetrics"><span>{racer?.position?`Posição P${racer.position}`:'Posição não confirmada'}</span><span>Última: {racer?.lastLap||'—'}</span><span>Pits: {racer?.pitCount??(racer?.pits||'—')}</span></div>
       <div className={`pm38NeighborPace ${pace?.status==='faster'?'risk':pace?.status==='slower'?'gain':''}`}><Activity size={15}/><span>{paceLabel}</span>{noticeCount>0&&<strong>{noticeCount} aviso(s)</strong>}</div>
       {kart&&<button type="button" className="pm38NeighborInspect" aria-expanded={inspectKart===kart} onClick={()=>setInspectKart(current=>current===kart?null:kart)}>{inspectKart===kart?'Recolher detalhes':'Analisar rival'} <ArrowRight size={14}/></button>}
      </div>
    })}
   </div>
   {inspectKart&&(()=>{const peer=p.racers.find(r=>r.kart===inspectKart);const pace=p.proximity?.ahead?.kart===inspectKart?p.paceAhead:p.proximity?.behind?.kart===inspectKart?p.paceBehind:null;return peer?<div className="pm38NeighborDetail" role="region" aria-label={`Detalhes do kart ${inspectKart}`}><div><strong>#{peer.kart} · {peer.name}</strong><button type="button" onClick={()=>setInspectKart(null)}>Fechar</button></div><dl><div><dt>Posição oficial</dt><dd>{peer.position?`P${peer.position}`:'—'}</dd></div><div><dt>Última / melhor</dt><dd>{peer.lastLap||'—'} / {peer.bestLap||'—'}</dd></div><div><dt>Pits registados</dt><dd>{peer.pitCount??(peer.pits||'—')}</dd></div><div><dt>Ritmo recente (mediana)</dt><dd>{pace?`${(pace.rivalMedianMs/1000).toFixed(3)} s · ${pace.rivalSamples} voltas`:'Aguarda dados'}</dd></div><div><dt>Penalizações / avisos no feed</dt><dd>{p.notices.filter(n=>n.kart===inspectKart&&['warning','penalty'].includes(n.type)).length}</dd></div></dl><small>Os detalhes de passagem são estimativas. Pits e posições dependem do fornecedor de cronometragem.</small></div>:null})()}
   <div className="pm34SectorFoot"><span><CheckCircle2 size={15}/> {anyOfficialFallback?'Sem passagens suficientes: referências pela classificação, não pela posição física.':'À frente / atrás em pista por passagens comparáveis.'} Rivais virtuais e classificação completa estão em Análise.</span><button type="button" onClick={p.onArchive}>Consultar histórico <ArrowRight size={15}/></button></div>
  </section>
  <div className="pm34ControlExit"><span><Gauge size={17}/> Precisas de preparar regras, pilotos ou trocar a fonte?</span><button type="button" onClick={p.onSetup}>Configurar esta prova <ArrowRight size={16}/></button><button type="button" onClick={p.onStrategy}>Estratégia <ArrowRight size={16}/></button></div>
 </section>
}
