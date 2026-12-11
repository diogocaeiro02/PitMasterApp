import {useRef} from 'react'
import {Activity,AlertTriangle,ArrowRight,BarChart3,CheckCircle2,Flag,FlagTriangleRight,Gauge,Layers3,Radio,Settings2,Timer,WifiOff} from 'lucide-react'
import type {PaceRank} from './paceRank'
import type {LapOverview} from './lapOverview'
import type {Racer} from './timing/types.ts'
import type {RivalPace} from './rivalPace.ts'
import type {passageNeighbors} from './trackProximity.ts'
import {timingAgeLabel} from './timingHealth'
import type {Penalty} from './raceAddons'
import type {CopilotAction,CopilotActionKind} from './copilot'
import {raceDecision,type DecisionAction} from './raceDecision'
import {OperationsInbox} from './OperationsInbox'

type Kart={kart:string;name:string;position:number|null}
type Category={category:string;rank:number|null;total:number}|null
export type MobilePitWallProps={
 race:string;team:string;kart:string;logoUrl:string|null;lapSummary:LapOverview;karts:Kart[];racers:Racer[];proximity:ReturnType<typeof passageNeighbors>;paceAhead:RivalPace|null;paceBehind:RivalPace|null;onSelectKart:(kart:string)=>void;
 mode:'demo'|'live'|'sim'|'import'|'empty';liveFresh:boolean;feedAgeMs:number|null;
 rank:PaceRank;position:number|null;category:Category;
 lastLap:string|null;currentDriver:string|null;pitActive:boolean;pitTime:string;pitCount:number;pitMinimum:number|null;
 stintRemaining:string|null;stintUrgent:boolean;pendingPenalties:Penalty[];feedPenalties:number;warnings:number;
 action:CopilotAction;onAction:(kind:CopilotActionKind)=>void;onOpenRanking:()=>void;onOpenQualification:()=>void;onOpenStrategy:()=>void;
 onOpenPenalties:()=>void;onOpenRaceControl:()=>void;onOpenArchives:()=>void;onOpenSetup:()=>void;onPitAction:()=>void;onShowMore:()=>void;
 advancedOpen:boolean;onSimulation:()=>void;onExitSimulation:()=>void
}

export function MobilePitWall(p:MobilePitWallProps){
 const kartSelectRef=useRef<HTMLSelectElement>(null)
 const hasKart=p.karts.some(k=>k.kart===p.kart)
 const decision=raceDecision({mode:p.mode,liveFresh:p.liveFresh,hasFeed:p.karts.length>0,selectedKart:hasKart,penaltyCount:p.pendingPenalties.length+p.feedPenalties,pitActive:p.pitActive,action:p.action})
 const noFeed=p.mode==='empty'||p.mode==='live'&&!p.liveFresh
 const modeText=p.mode==='sim'?'DADOS SIMULADOS':p.mode==='demo'?'ARQUIVO':p.mode==='import'?'IMPORTADO':p.mode==='live'&&p.liveFresh?'AO VIVO':p.mode==='live'?'SEM DADOS RECENTES':'SEM TIMING'
 const remainingPits=p.pitMinimum===null?null:Math.max(0,p.pitMinimum-p.pitCount)
 const steps=[{id:'prepare',label:'PREPARAR'},{id:'follow',label:'ACOMPANHAR'},{id:'pit',label:'BOXES'}] as const
 const step=p.pitActive?'pit':noFeed?'prepare':'follow'
 const laps=[['VOLTA MAIS RÁPIDA (PROVA)',p.lapSummary.raceBest],['VOLTA MAIS RÁPIDA (EQUIPA)',p.lapSummary.teamBest],['MELHOR VOLTA (STINT)',p.lapSummary.stintBest],['ÚLTIMA VOLTA (STINT)',p.lapSummary.stintLast]] as const
 function act(action:DecisionAction){
  switch(action){
   case 'setup':p.onOpenSetup();break
   case 'select-kart':kartSelectRef.current?.focus();break
   case 'penalties':p.onOpenPenalties();break
   case 'copilot':p.onAction(decision.copilotKind||p.action.kind);break
   case 'ranking':p.onOpenRanking();break
   case 'strategy':p.onOpenStrategy();break
   case 'pit':p.onPitAction();break
  }
 }
 return <section className="mobilePitWall pm34Mobile" aria-label="Cockpit mobile da Pitmaster">
   <header className="pm34mHead"><div className="pm34mRace">{p.logoUrl&&<img src={p.logoUrl} alt="Emblema da equipa" className="pm34mLogo"/>}<div className="pm34mRaceText"><span className="pm34Kicker"><Flag size={14}/> PIT WALL · {p.team||'EQUIPA POR DEFINIR'}</span><h1 title={p.race}>{p.race||'Nova prova'}</h1></div></div><div className={`pm34DataState ${p.mode==='live'&&p.liveFresh?'live':p.mode==='sim'?'sim':noFeed?'empty':'stale'}`} role="status">{p.mode==='live'&&p.liveFresh?<Radio size={14}/>:<Layers3 size={14}/>}<span>{modeText}</span></div></header>{p.mode==='live'&&<div className={`pm39MobileFeedAge ${p.liveFresh?'isFresh':'isStale'}`} role="status">{timingAgeLabel(p.feedAgeMs)}{!p.liveFresh?' · Confirma a ligação antes de agir':''}</div>}
   <nav className="pm34mJourney" aria-label="Estado da operação">{steps.map(s=><span key={s.id} className={s.id===step?'isCurrent':''}>{s.label}</span>)}</nav>
   {(p.mode==='sim'||p.mode==='demo')&&<div className="pm34mSandbox" role="status"><Layers3 size={17}/><span>{p.mode==='sim'?'Simulador: estes números não representam uma corrida real.':'Dados históricos: não usar para decisões em direto.'}</span>{p.mode==='sim'&&<button type="button" onClick={p.onExitSimulation}>Sair</button>}</div>}
   <label className="pm34mKart"><span>KART A ACOMPANHAR</span><select ref={kartSelectRef} value={p.kart} onChange={event=>p.onSelectKart(event.target.value)} aria-label="Escolher kart"><option value="">Selecionar kart</option>{p.kart&&!hasKart&&<option value={p.kart}>#{p.kart} · Não identificado no feed</option>}{p.karts.map(k=><option key={k.kart} value={k.kart}>#{k.kart} · {k.name}</option>)}</select></label>
   {noFeed&&<div className="pm34mFeedWarning"><WifiOff size={17}/><span>{p.mode==='empty'?'Liga a cronometragem para obter dados reais.':'Sem dados recentes: não assumes que as posições estão atualizadas.'}</span></div>}
   <section className={`pm34mDecision pm34Tone--${decision.tone}`} aria-label="Próxima decisão"><div className="pm34mDecisionTop"><span>01 / O QUE FAZER AGORA</span>{decision.tone==='critical'?<AlertTriangle size={18}/>:decision.tone==='neutral'?<CheckCircle2 size={18}/>:<Activity size={18}/>}</div><h2>{decision.title}</h2><p>{decision.description}</p><button type="button" onClick={()=>act(decision.action)}>{decision.button}<ArrowRight size={18}/></button><small>{decision.source}</small></section>
   <OperationsInbox input={{mode:p.mode,liveFresh:p.liveFresh,penalties:Math.max(p.pendingPenalties.length,p.feedPenalties),warnings:p.warnings,pitActive:p.pitActive,stintRemaining:p.stintRemaining}} onAction={action=>{
    if(action==='timing')p.onOpenSetup()
    else if(action==='notices')p.onOpenRaceControl()
    else p.onOpenStrategy()
   }}/>
   <section className="pm34mVitals" aria-label="Indicadores essenciais"><div className="pm34mPos"><span>POSIÇÃO OFICIAL</span><strong>{p.mode==='live'&&!p.liveFresh?'—':p.position===null?'—':`P${p.position}`}</strong><small>{p.mode==='live'&&!p.liveFresh?`Último valor: ${p.position===null?'desconhecido':`P${p.position}`} · não atualizado`:p.karts.length>0?`de ${p.karts.length} karts`:'Sem classificação'}</small></div><div className={`pm34mStintTime ${p.stintUrgent?'urgent':''}`}><span><Timer size={14}/> {p.pitActive?'TEMPO EM BOX':'TEMPO ATÉ AO LIMITE'}</span><strong>{p.pitActive?p.pitTime:p.stintRemaining||'—'}</strong><small>{p.stintUrgent?'Prepara a entrada nas boxes':p.pitActive?'Pit stop registado':'De acordo com o plano configurado'}</small></div></section>
   <div className="pm34mDriver"><div><span>PILOTO ATUAL</span><strong>{p.currentDriver||'Ainda não definido'}</strong></div><div><span>PITS REGISTADOS</span><strong>{p.pitCount}{p.pitMinimum!==null?` / ${p.pitMinimum}`:''}</strong><small>{remainingPits===null?'Mínimo por definir':remainingPits===0?'Mínimo registado':`${remainingPits} por realizar`}</small></div></div>
   <div className="pm34mQuickActions"><button type="button" className={p.pitActive?'isPit':''} onClick={p.onPitAction}><FlagTriangleRight size={18}/>{p.pitActive?'Registar saída':'Registar pit'}</button><button type="button" onClick={p.onOpenStrategy}><Activity size={18}/> Estratégia</button></div>
   <section className="pm34mLaps" aria-label="Quatro referências de tempo de volta"><div className="pm34mSectionHead"><div><span>02 / TEMPOS DE VOLTA</span><small>Kart #{p.kart||'—'}</small></div><button type="button" onClick={p.onOpenRanking}>Classificação <ArrowRight size={14}/></button></div><div className="pm34mLapsGrid">{laps.map(([label,number])=><div key={label}><span>{label}</span><strong>{number||'—'}</strong></div>)}</div><p>{p.currentDriver?`${p.lapSummary.stintLaps} voltas do stint de ${p.currentDriver}`:'Os tempos do stint só aparecem depois de registares o piloto.'}</p></section>
   <section className="pm38MobileContext" aria-label="Karts à frente e atrás em pista"><div className="pm34mSectionHead"><div><span>04 / CONTEXTO EM PISTA</span><small>Proximidade por passagens · não GPS</small></div><button type="button" onClick={p.onOpenRanking}>Classificação <ArrowRight size={14}/></button></div>
    {(['ahead','behind'] as const).map(where=>{const peer=where==='ahead'?p.proximity?.ahead:p.proximity?.behind;const racer=p.racers.find(r=>r.kart===peer?.kart);const pace=where==='ahead'?p.paceAhead:p.paceBehind;return <details key={where} className="pm38MobileNeighbor"><summary><span>{where==='ahead'?'↑ À TUA FRENTE':'↓ ATRÁS DE TI'}</span><strong>{peer?`#${peer.kart} · ${racer?.name||peer.name}`:'Sem passagem comparável'}</strong><em>{peer?`${peer.seconds.toFixed(3)} s`:'—'}</em></summary><div className="pm38MobileNeighborBody"><span>Intervalo estimado no ponto <b>{p.proximity?.mine.marker||'—'}</b></span><span>Ritmo: <b>{pace?pace.differenceMs>150?`Nós ${(pace.differenceMs/1000).toFixed(2)} s/volta mais rápidos`:pace.differenceMs < -150?`Rival ${(-pace.differenceMs/1000).toFixed(2)} s/volta mais rápido`:'Semelhante':'Aguarda voltas'}</b></span><span>Posição oficial: <b>{racer?.position?`P${racer.position}`:'—'}</b> · Última volta: <b>{racer?.lastLap||'—'}</b></span><span>Pits registados: <b>{racer?.pitCount??(racer?.pits||'—')}</b></span></div></details>})}
    <small className="pm38MobileContextFoot">{p.mode==='sim'?'Dados simulados.':'Apenas karts com passagens recentes na mesma volta e no mesmo ponto.'} Um intervalo por passagens não mede a distância física.</small>
   </section>
   <div className="pm34mSecondary"><button type="button" onClick={p.onOpenRanking}><BarChart3 size={17}/> Análise</button><button type="button" onClick={p.onShowMore}><Gauge size={17}/>{p.advancedOpen?'Ocultar detalhes':'Vista técnica'}</button><button type="button" onClick={p.onOpenSetup}><Settings2 size={17}/> Preparar</button></div>
   {p.mode==='empty'&&<button type="button" className="pm34mDemo" onClick={p.onSimulation}><Layers3 size={17}/> Experimentar com dados simulados</button>}
  </section>
}
