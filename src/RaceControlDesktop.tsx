import {useEffect,useRef,useState} from 'react'
import {Activity, ArrowRight, Flag, Gauge, GripVertical, Radio, ShieldAlert, SlidersHorizontal, Timer, Zap} from 'lucide-react'
import type {Racer} from './timing/types'
import type {PaceRank} from './paceRank'
import {closestRacers} from './raceControlFocus'
import {DEFAULT_RACE_CONTROL_PREFS,RACE_CONTROL_PREFS_KEY,readRaceControlPrefs} from './raceControlPrefs'
import type {CopilotAction, CopilotActionKind} from './copilot'

type Category = {category:string;rank:number|null;total:number}|null

type Props = {
  racers:Racer[]; kart:string; pace:PaceRank; category:Category
  lapRank:{rank:number;total:number}|null
  action:CopilotAction; mode:'demo'|'live'|'sim'|'import'|'empty'; liveFresh:boolean
  pitActive:boolean; pitTime:string; pitCount:number; pitMinimum:number|null
  stintDriver:string|null; stintElapsed:string|null; stintRemaining:string|null
  penalties:number; warnings:number
  onSelectKart:(kart:string)=>void; onPace:()=>void; onRanking:()=>void
  onStrategy:()=>void; onPit:()=>void; onCopilot:(kind:CopilotActionKind)=>void
  onPenalties:()=>void; onSetup:()=>void; onArchive:()=>void
}

export function RaceControlDesktop(p:Props){
  const [prefs,setPrefs]=useState(()=>readRaceControlPrefs(localStorage.getItem(RACE_CONTROL_PREFS_KEY)))
  const [editing,setEditing]=useState(false)
  const dragged=useRef<'standings'|'operations'|null>(null)
  useEffect(()=>{try{localStorage.setItem(RACE_CONTROL_PREFS_KEY,JSON.stringify(prefs))}catch{}},[prefs])
  const ours=p.racers.find(r=>r.kart===p.kart)
  const closest=closestRacers(p.racers,p.kart)
  const hasFeed=p.racers.length>0
  const hasPitInfo=p.pitActive||p.pitCount>0||p.pitMinimum!==null||!!p.stintDriver
  const needsAttention=p.action.kind!=='monitor' || p.penalties>0
  const status=p.mode==='sim'?'SIMULAÇÃO':p.mode==='import'?'IMPORTADO':p.mode==='demo'?'HISTÓRICO':p.mode==='empty'?'SEM CRONOMETRAGEM':p.liveFresh?'EM DIRETO':'SEM DADOS RECENTES'
  return <section className="raceControlDesktop" aria-label="Race Control">
    <div className="rc25Topline"><span><Radio size={15}/> RACE CONTROL</span><div className="rc25TopActions"><strong className={p.liveFresh?'rc25Online':''}>{status}</strong><details><summary><SlidersHorizontal size={15}/> Personalizar</summary><div className="rc25Prefs"><label><input type="checkbox" checked={prefs.showTable} onChange={event=>setPrefs(v=>({...v,showTable:event.target.checked}))}/> Mostrar classificação</label><label><input type="checkbox" checked={prefs.showPits} onChange={event=>setPrefs(v=>({...v,showPits:event.target.checked}))}/> Mostrar painel de boxes</label><button type="button" onClick={()=>setPrefs(v=>({...v,reverseColumns:!v.reverseColumns}))}>Trocar colunas</button><button type="button" onClick={()=>setEditing(v=>!v)}>{editing?'Concluir organização':'Arrastar para organizar'}</button><button type="button" onClick={()=>{setPrefs({...DEFAULT_RACE_CONTROL_PREFS});setEditing(false)}}>Repor disposição</button></div></details></div></div>
    {!hasFeed&&<div className="rc25Empty" role="status"><div><Radio size={25}/><h2>A corrida está pronta</h2><p>Entra no Hub sem configurar nada. Liga uma fonte de cronometragem para acompanhar as posições ou regista operações manualmente.</p></div><button type="button" onClick={p.onSetup}>Ligar Live Timing <ArrowRight size={17}/></button></div>}
    {hasFeed&&(!p.kart||!ours)&&<div className="rc25Choose"><Flag size={19}/><span>{p.kart?`O kart #${p.kart} não aparece nesta sessão. Confirma a seleção.`:'Seleciona o kart da tua equipa para acompanhar posição, ritmo e recomendações personalizadas.'}</span><label> <select aria-label="Escolher o kart da equipa" value={p.kart&&!ours?'':p.kart} onChange={e=>p.onSelectKart(e.target.value)}><option value="">Escolher kart</option>{p.racers.map(r=><option value={r.kart} key={r.id}>{r.kart} · {r.name}</option>)}</select></label></div>}
    {hasFeed&&ours&&<>
      <div className="rc25Metrics" aria-label="Indicadores essenciais">
        <div><span>POSIÇÃO</span><strong>{ours?.position!=null?`P${ours.position}`:'—'}</strong><small>/{p.racers.length}</small></div>
        <button type="button" onClick={p.onPace} title="Ver detalhe de ritmo"><span>PACE INTELLIGENCE</span><strong className="rc25Pace">{p.pace.label}</strong></button>
        {p.category&&<div><span>CATEGORIA {p.category.category}</span><strong>{p.category.rank!=null?`P${p.category.rank}`:'—'}</strong><small>/{p.category.total}</small></div>}
        <div><span>ÚLTIMA VOLTA</span><strong className="rc25Time">{ours?.lastLap||'—'}</strong></div>
        <div><span>MELHOR VOLTA</span><strong className="rc25Time">{ours?.bestLap||'—'}</strong></div>
      </div>
      {p.lapRank&&<button type="button" className="rc25Lap" onClick={p.onPace}><Zap size={15}/> LAP PERFORMANCE <strong>TOP {p.lapRank.rank}/{p.lapRank.total}</strong><ArrowRight size={15}/></button>}
    </>}
    <div className={`rc25Columns ${prefs.reverseColumns?'rc25Reversed':''} ${!prefs.showTable?'rc25NoTable':''} ${editing?'rc25Editing':''}`}>
      {prefs.showTable&&<div className="rc25Standings" onDragOver={event=>{if(editing)event.preventDefault()}} onDrop={()=>{if(editing&&dragged.current==='operations')setPrefs(v=>({...v,reverseColumns:!v.reverseColumns}));dragged.current=null}}>
        {editing&&<div className="rc25DragBar" draggable onDragStart={event=>{dragged.current='standings';event.dataTransfer.effectAllowed='move'}} onDragEnd={()=>{dragged.current=null}}><GripVertical size={17}/> Arrastar classificação</div>}
        <div className="rc25SectionHead"><div><span>CLASSIFICAÇÃO</span><h2>{p.kart?'Rivais na classificação':'Participantes'}</h2></div><button type="button" onClick={p.onRanking}>Ver completa <ArrowRight size={16}/></button></div>
        {!hasFeed?<p className="rc25Muted">A classificação aparece assim que a fonte fornecer participantes.</p>:
        <div className="rc25TableWrap"><table><thead><tr><th>POS.</th><th>EQUIPA / KART</th><th>GAP</th><th>ÚLTIMA</th></tr></thead><tbody>
          {closest.map(r=><tr key={r.id} className={r.kart===p.kart?'isOurs':''}><td>{r.position!=null?`P${r.position}`:'—'}</td><td><button type="button" className="rc25Follow" onClick={()=>p.onSelectKart(r.kart)} title="Acompanhar este kart"><strong>{r.name||`Kart #${r.kart}`}</strong><span>#{r.kart}</span></button></td><td>{r.gap||'—'}</td><td>{r.lastLap||'—'}</td></tr>)}
        </tbody></table></div>}
        <p className="rc25Footnote">Classificação oficial da fonte. A projeção virtual está na área de análise.</p>
      </div>}
      <div className="rc25Right" onDragOver={event=>{if(editing)event.preventDefault()}} onDrop={()=>{if(editing&&dragged.current==='standings')setPrefs(v=>({...v,reverseColumns:!v.reverseColumns}));dragged.current=null}}>
        {editing&&<div className="rc25DragBar" draggable onDragStart={event=>{dragged.current='operations';event.dataTransfer.effectAllowed='move'}} onDragEnd={()=>{dragged.current=null}}><GripVertical size={17}/> Arrastar operações</div>}
        {needsAttention&&<div className={`rc25Decision ${p.penalties>0?'rc25DecisionWarning':''}`}><div className="rc25PanelLabel"><Activity size={17}/> PRÓXIMA AÇÃO</div><h2>{p.penalties>0?'Verificar penalização':p.action.title}</h2><p>{p.penalties>0?'Existe uma penalização pendente. Confirma como deve ser cumprida.':p.action.description}</p><button type="button" onClick={p.penalties>0?p.onPenalties:()=>p.onCopilot(p.action.kind)}>{p.penalties>0?'Ver penalização':p.action.button} <ArrowRight size={16}/></button></div>}
        {!needsAttention&&<div className="rc25Quiet"><Gauge size={18}/><span>Sem decisões urgentes. Acompanha o ritmo e a classificação.</span></div>}
        {(hasPitInfo&&(prefs.showPits||p.pitActive))&&<div className="rc25Pit"><div className="rc25PanelLabel"><Timer size={17}/> BOXES E PILOTO</div><div className="rc25PitRow"><span>{p.pitActive?'TEMPO EM BOX':p.stintDriver?'PILOTO EM PISTA':'PARAGENS'}</span><strong>{p.pitActive?p.pitTime:p.stintDriver||String(p.pitCount)}</strong></div>{p.stintElapsed&&!p.pitActive&&<p>Turno atual: {p.stintElapsed}{p.stintRemaining?` · ${p.stintRemaining} até ao limite`:''}</p>}<div className="rc25PitActions"><button type="button" onClick={p.onPit}>{p.pitActive?'Registar saída':'Registar entrada'}</button><button type="button" onClick={p.onStrategy}>Estratégia</button></div></div>}
        {(p.warnings>0||p.penalties>0)&&<button type="button" className="rc25Incident" onClick={p.onPenalties}><ShieldAlert size={18}/> {p.penalties>0?`${p.penalties} penalização(ões) pendente(s)`:`${p.warnings} aviso(s)`} <ArrowRight size={15}/></button>}
        <div className="rc25Quick"><button type="button" onClick={p.onArchive}>Sessões guardadas</button><button type="button" onClick={p.onSetup}>Configuração</button></div>
      </div>
    </div>
  </section>
}
