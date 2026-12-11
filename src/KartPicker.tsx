import {useEffect,useRef,useState,type Ref} from 'react'
import {Check,ChevronDown,FlagTriangleRight,Search,WifiOff} from 'lucide-react'

export type KartOption={kart:string;name:string;position:number|null}
type Props={value:string;options:KartOption[];onChange:(kart:string)=>void;label?:string;onOpenTiming?:()=>void;buttonRef?:Ref<HTMLButtonElement>}

/** A searchable, accessible kart selector shared by desktop and mobile. */
export function KartPicker({value,options,onChange,label='Kart a acompanhar',onOpenTiming,buttonRef}:Props){
  const [open,setOpen]=useState(false)
  const [search,setSearch]=useState('')
  const containerRef=useRef<HTMLDivElement>(null)
  const selected=options.find(option=>option.kart===value)
  const matching=options.filter(option=>`${option.kart} ${option.name} ${option.position??''}`.toLocaleLowerCase('pt-PT').includes(search.trim().toLocaleLowerCase('pt-PT')))
    .sort((a,b)=>(a.position??Number.MAX_SAFE_INTEGER)-(b.position??Number.MAX_SAFE_INTEGER))
  useEffect(()=>{
    if(!open)return
    const close=(e:PointerEvent)=>{if(!containerRef.current?.contains(e.target as Node))setOpen(false)}
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'){setOpen(false);(containerRef.current?.querySelector('.pm44KartButton') as HTMLButtonElement|null)?.focus()}}
    window.addEventListener('pointerdown',close)
    window.addEventListener('keydown',escape)
    return ()=>{window.removeEventListener('pointerdown',close);window.removeEventListener('keydown',escape)}
  },[open])
  function choose(kart:string){onChange(kart);setOpen(false);setSearch('')}
  return <div className={`pm44KartPicker ${open?'isOpen':''}`} ref={containerRef}>
    <button ref={buttonRef} className="pm44KartButton" type="button" aria-label={`${label}: ${selected?`${selected.name}, kart ${selected.kart}`:value?`kart ${value} ainda não identificado`:'por selecionar'}`} aria-expanded={open} aria-haspopup="listbox" onClick={()=>setOpen(v=>!v)}>
      <span className="pm44KartIcon"><FlagTriangleRight size={17}/></span><span className="pm44KartValue"><strong>{selected?`#${selected.kart} · ${selected.name}`:value?`Kart #${value}`:'Escolher kart / equipa'}</strong><small>{selected?selected.position?`Posição P${selected.position}`:'Sem posição oficial':value?'Ainda não identificado no feed':options.length?`${options.length} karts disponíveis`:'À espera de participantes'}</small></span><ChevronDown size={18}/>
    </button>
    {open&&<div className="pm44KartMenu" role="group" aria-label="Selecionar kart a acompanhar">
      {options.length>5&&<label className="pm44KartSearch"><Search size={16}/><input autoComplete="off" type="search" value={search} onChange={event=>setSearch(event.target.value)} placeholder="Pesquisar kart ou piloto..." aria-label="Pesquisar karts"/></label>}
      <div className="pm44KartOptions" role="listbox" aria-label="Karts disponíveis">
        {matching.map(option=><button type="button" role="option" aria-selected={value===option.kart} key={option.kart} className={`pm44KartOption ${value===option.kart?'selected':''}`} onClick={()=>choose(option.kart)}><span className="pm44KartNumber">#{option.kart}</span><span className="pm44KartOptionName"><strong>{option.name||`Kart #${option.kart}`}</strong><small>{option.position?`P${option.position} · classificação oficial`:'Posição por confirmar'}</small></span>{value===option.kart&&<Check size={17}/>}</button>)}
        {!matching.length&&<div className="pm44KartEmpty"><WifiOff size={19}/><span>{options.length?'Nenhum kart corresponde à pesquisa.':'Sem karts recebidos. A ligação pode estar ativa sem uma classificação válida.'}</span></div>}
      </div>
      {value&&<button type="button" className="pm44KartOld" onClick={()=>choose('')}>Deixar kart por definir</button>}
      {value&&!selected&&<button type="button" className="pm44KartOld" onClick={()=>choose(value)}>Manter kart #{value} (não identificado)</button>}
      {onOpenTiming&&!options.length&&<button className="pm44KartHelp" type="button" onClick={()=>{setOpen(false);onOpenTiming()}}>Ver ligação ao Live Timing</button>}
    </div>}
  </div>
}
