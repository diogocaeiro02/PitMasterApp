import {useState} from 'react'
import {Check,Plus,ShieldAlert,Tags,Trash2,X} from 'lucide-react'
import type {RaceAddons,PenaltyType} from './raceAddons'
import {addClass,removeClass,assignClass,addPenalty,setPenaltyStatus} from './raceAddons'
type Entry={kart:string;name:string}
type Props={value:RaceAddons;onChange:(v:RaceAddons)=>void;karts:Entry[];ownKart:string;onClose?:()=>void}
const penaltyOptions:{type:PenaltyType;label:string}[]=[
 {type:'time',label:'Tempo acrescido'},{type:'next-pit',label:'Na próxima box'},
 {type:'stop-go',label:'Stop & Go'},{type:'drive-through',label:'Drive Through'},
 {type:'laps',label:'Dedução de voltas'},{type:'other',label:'Outro tipo'}]
export function RaceExtrasPanel({value,onChange,karts,ownKart,onClose}:Props){
  const [classDraft,setClassDraft]=useState('')
  const [kartDraft,setKartDraft]=useState(ownKart)
  const [penType,setPenType]=useState<PenaltyType>('next-pit')
  const [penAmount,setPenAmount]=useState('')
  const [penNote,setPenNote]=useState('')
  const [error,setError]=useState('')
  function record(){
    const kart=(kartDraft||ownKart).trim()
    if(!kart){setError('Seleciona ou escreve o kart da penalização.');return}
    const amount=penAmount.trim()===''?null:Number(penAmount)
    if(amount!==null&&(!Number.isFinite(amount)||amount<0)){setError('Introduz um valor positivo ou deixa em branco.');return}
    if(penType==='laps'&&amount!==null&&!Number.isInteger(amount)){setError('Uma penalização em voltas tem de ter um número inteiro de voltas.');return}
    onChange(addPenalty(value,{id:`manual-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,kart,type:penType,amount,note:penNote.trim().slice(0,250),issuedAt:Date.now()}))
    setPenNote('');setPenAmount('');setError('')
  }
  return <section className="raceExtrasPanel" aria-label="Categorias e penalizações opcionais">
    <header><div><span>REGRAS OPCIONAIS · SESSÃO ATUAL</span><h2>Categorias e penalizações</h2><p>Sem campos obrigatórios. As penalizações manuais nunca são marcadas como cumpridas por uma entrada na box.</p></div>{onClose&&<button type="button" onClick={onClose} aria-label="Fechar"><X size={20}/></button>}</header>
    <div className="raceExtrasColumns"><section><h3><Tags size={18}/> Categorias</h3><form onSubmit={e=>{e.preventDefault();onChange(addClass(value,classDraft));setClassDraft('')}} className="extrasInline"><input aria-label="Nome da categoria" value={classDraft} maxLength={32} placeholder="AM, PRO, Masters..." onChange={e=>setClassDraft(e.target.value)}/><button type="submit"><Plus size={18}/> Adicionar</button></form>
      {value.classes.length>0?<><div className="extrasChips">{value.classes.map(c=><span key={c}>{c}<button type="button" aria-label={`Apagar categoria ${c}`} onClick={()=>onChange(removeClass(value,c))}><Trash2 size={14}/></button></span>)}</div><div className="extrasKartAssignments">{[...new Map([...karts.map(k=>[k.kart,k] as const),...Object.keys(value.kartClasses).map(k=>[k,{kart:k,name:'Kart configurado'}] as const),...(ownKart?[[ownKart,{kart:ownKart,name:'Nossa equipa'}] as const]:[])]).values()].map(k=><label key={k.kart}><span>#{k.kart} · {k.name}</span><select value={value.kartClasses[k.kart]||''} onChange={e=>onChange(assignClass(value,k.kart,e.target.value))}><option value="">Sem categoria</option>{value.classes.map(c=><option key={c} value={c}>{c}</option>)}</select></label>)}</div></>:<p className="extrasHint">Adiciona classes apenas se a competição as utilizar.</p>}
    </section><section><h3><ShieldAlert size={18}/> Penalizações manuais</h3><div className="extrasPenaltyForm"><label>Kart<input aria-label="Kart penalizado" value={kartDraft} placeholder="Número do kart" onChange={e=>setKartDraft(e.target.value)} list="pitmaster-penalty-karts"/><datalist id="pitmaster-penalty-karts">{karts.map(k=><option key={k.kart} value={k.kart}>{k.name}</option>)}</datalist></label><label>Tipo<select value={penType} onChange={e=>setPenType(e.target.value as PenaltyType)}>{penaltyOptions.map(p=><option key={p.type} value={p.type}>{p.label}</option>)}</select></label><label>{penType==='laps'?'Voltas a descontar':penType==='time'?'Segundos acrescentados':'Duração, se aplicável'}<input type="number" min="0" step="0.001" value={penAmount} onChange={e=>setPenAmount(e.target.value)} placeholder="Opcional"/></label><label>Nota<input value={penNote} maxLength={250} onChange={e=>setPenNote(e.target.value)} placeholder="Motivo, instrução do Race Control…"/></label><button type="button" onClick={record}><Plus size={16}/> Registar penalização</button>{error&&<p role="alert" className="extrasError">{error}</p>}</div>
      <div className="extrasPenaltyList">{value.penalties.length===0?<p className="extrasHint">Sem penalizações registadas manualmente nesta sessão.</p>:value.penalties.slice().reverse().map(p=><article key={p.id} className={`extrasPenalty ${p.status}`}><div><strong>#{p.kart} · {penaltyOptions.find(x=>x.type===p.type)?.label||p.type}</strong><span>{p.amount!==null?`${p.amount} ${p.type==='laps'?'voltas':p.type==='time'?'s':'(unidade por confirmar)'} · `:''}{p.note||'Sem nota'}</span><small>{p.status==='pending'?'Pendente':p.status==='served'?'Cumprida (confirmada manualmente)':'Anulada'}</small></div><div>{p.status==='pending'?<><button type="button" onClick={()=>onChange(setPenaltyStatus(value,p.id,'served',Date.now()))}><Check size={14}/> Cumprida</button><button type="button" onClick={()=>onChange(setPenaltyStatus(value,p.id,'cancelled',Date.now()))}>Anular</button></>:<button type="button" onClick={()=>onChange(setPenaltyStatus(value,p.id,'pending',Date.now()))}>Reabrir</button>}</div></article>)}</div>
    </section></div>
  </section>
}
