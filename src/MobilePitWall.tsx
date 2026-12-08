import {Activity, AlertTriangle, Archive, ArrowRight, Flag, Gauge, Radio, Settings2, ShieldAlert, Timer, WifiOff} from 'lucide-react'
import type {PaceRank} from './paceRank'
import type {Penalty} from './raceAddons'
import type {CopilotAction, CopilotActionKind} from './copilot'

type Kart={kart:string;name:string;position:number|null}
type Category={category:string;rank:number|null;total:number}|null
export type MobilePitWallProps={
  race:string; team:string; kart:string;karts:Kart[];onSelectKart:(kart:string)=>void;
  mode:'demo'|'live'|'sim'|'import'|'empty';liveFresh:boolean;
  rank:PaceRank;position:number|null;category:Category;
  lastLap:string|null;currentDriver:string|null;pitActive:boolean;pitTime:string;
  stintRemaining:string|null;stintUrgent:boolean;pendingPenalties:Penalty[];feedPenalties:number;warnings:number;
  action:CopilotAction;onAction:(kind:CopilotActionKind)=>void;onOpenRanking:()=>void;onOpenQualification:()=>void;onOpenStrategy:()=>void;
  onOpenPenalties:()=>void;onOpenRaceControl:()=>void;onOpenArchives:()=>void;onOpenSetup:()=>void;onPitAction:()=>void;onShowMore:()=>void;
  advancedOpen:boolean;onSimulation:()=>void;onExitSimulation:()=>void
}
export function MobilePitWall(p:MobilePitWallProps){
  const noFeed=p.mode==='empty'||p.mode==='live'&&(!p.liveFresh||!p.karts.length)
  const urgent=p.stintUrgent||p.pendingPenalties.length>0||p.feedPenalties>0
  const headline=p.stintUrgent?'Preparar entrada na box':p.pendingPenalties.length?'Penalização pendente':p.feedPenalties?'Penalização comunicada':p.action.title
  const explanation=p.stintUrgent?'Confirma o limite e informa o piloto.':p.pendingPenalties.length?'Verifica como a penalização deve ser cumprida. Uma passagem pela box não confirma o cumprimento.':p.feedPenalties?'O Live Timing comunicou uma penalização. Confirma o seu estado junto do Race Control.':p.action.description
  const primary=p.stintUrgent?()=>p.onPitAction():p.pendingPenalties.length?()=>p.onOpenPenalties():p.feedPenalties?p.onOpenRaceControl:p.action.kind==='monitor'?p.onOpenRanking:()=>p.onAction(p.action.kind)
  const primaryText=p.stintUrgent?'Registar pit':p.pendingPenalties.length?'Ver penalização':p.feedPenalties?'Ver Race Control':p.action.kind==='monitor'?'Ver classificação':p.action.button
  return <section className="mobilePitWall" aria-label="Pit Wall: informação essencial de corrida">
    <header className="mpwHead"><div><span className="mpwEyebrow"><Flag size={14}/> PITMASTER / PIT WALL</span>
      <h1>{p.race||'Nova prova'}</h1><p>{p.team||'Equipa por definir'}{p.kart?` · Kart #${p.kart}`:''}</p></div>
      <span className={`mpwLive ${p.mode==='sim'?'sim':p.liveFresh?'connected':'offline'}`}>{p.mode==='sim'?'SIMULAÇÃO':p.liveFresh?'LIVE':p.mode==='import'?'IMPORTADO':p.mode==='demo'?'ARQUIVO':'SEM FEED'}</span>
    </header>
    {(p.mode==='sim'||p.mode==='demo')&&<div className="mpwDisclaimer" role="status">{p.mode==='sim'?'Estás a ver dados fictícios, não a corrida real.':'Estás a consultar dados históricos.'}{p.mode==='sim'&&<button type="button" onClick={p.onExitSimulation}>Sair</button>}</div>}
    <label className="mpwKartSelect"><span>KART A ACOMPANHAR</span><select value={p.kart} onChange={e=>p.onSelectKart(e.target.value)} aria-label="Escolher kart a acompanhar"><option value="">Selecionar kart</option>{p.kart&&!p.karts.some(k=>k.kart===p.kart)&&<option value={p.kart}>#{p.kart} · Aguardamos cronometragem</option>}{p.karts.map(k=><option key={k.kart} value={k.kart}>#{k.kart} · {k.name}</option>)}</select></label>
    {noFeed&&<div className="mpwOffline" role="status"><WifiOff size={20}/><span>{p.mode==='empty'?'Aguardamos o Live Timing desta prova. Podes entrar sem configurar regras.':'Sem dados recentes da cronometragem. Confirma a ligação antes de transmitir informações.'}</span><button type="button" onClick={p.onOpenSetup}>Ligar timing</button></div>}
    <section className={`mpwDecision ${urgent?'urgent':''}`} aria-label="Próxima ação">
      <div className="mpwLabel"><AlertTriangle size={17}/> O QUE FAZER AGORA</div>
      <h2>{headline}</h2><p>{explanation}</p>
      <button type="button" onClick={primary}>{primaryText}<ArrowRight size={19}/></button>
    </section>
    <div className="mpwStats">
      <section className="mpwPace" aria-label="Pace Intelligence"><div className="mpwStatLabel"><Gauge size={17}/> PACE INTELLIGENCE</div><strong className="mpwPaceRank" aria-label={`Pace: ${p.rank.label}`}>{p.rank.label}</strong></section>
      <section className="mpwPosition"><span className="mpwStatLabel">POSIÇÃO GERAL</span><strong>{p.position===null?'—':`P${p.position}`}</strong>{p.karts.length>0&&<small>/{p.karts.length}</small>}</section>
    </div>
    {p.category&&<section className="mpwCategory"><span>CATEGORIA {p.category.category}</span><strong>{p.category.rank===null?'—':`P${p.category.rank}`}/{p.category.total}</strong></section>}
    <div className="mpwInfoRow"><div><span>ÚLTIMA VOLTA</span><strong>{p.lastLap||'—'}</strong></div><div><span>PILOTO ATUAL</span><strong>{p.currentDriver||'Por definir'}</strong></div></div>
    {(p.stintRemaining!==null||p.pitActive)&&<div className="mpwPit"><Timer size={19}/><div><span>{p.pitActive?'TEMPO EM BOX': 'ATÉ AO LIMITE DE STINT'}</span><strong>{p.pitActive?p.pitTime:p.stintRemaining}</strong></div></div>}
    {p.warnings>0&&<div className="mpwWarnings"><ShieldAlert size={18}/>{p.warnings} warning(s) no Live Timing — consultar Race Control</div>}
    <div className="mpwActions"><button type="button" disabled={p.mode==='sim'&&!p.kart} onClick={p.onPitAction}><Timer size={17}/>{p.pitActive?'Saída da box':'Entrada na box'}</button><button type="button" onClick={p.onOpenPenalties}><ShieldAlert size={17}/>Penalizações</button><button type="button" onClick={p.onOpenArchives}><Archive size={17}/>Histórico</button><button type="button" onClick={p.onOpenSetup}><Settings2 size={17}/>Preparar</button></div>
    <details className="mpwMoreLinks"><summary>Outras áreas da prova</summary><div><button type="button" onClick={p.onOpenRanking}>Classificação</button><button type="button" onClick={p.onOpenQualification}>Qualificação</button><button type="button" onClick={p.onOpenStrategy}>Estratégia</button></div></details>
    <button className="mpwDetailsToggle" type="button" aria-expanded={p.advancedOpen} onClick={p.onShowMore}><Activity size={18}/>{p.advancedOpen?'Ocultar painel completo':'Ver painel completo'}<ArrowRight size={17}/></button>
    {p.mode==='empty'&&<button className="mpwSimButton" onClick={p.onSimulation}><Radio size={16}/> Experimentar com dados simulados</button>}
  </section>
}
