import {useEffect,useMemo,useState} from 'react'
import {ArrowRight,CalendarDays,Flag,Plus,Search,SlidersHorizontal,Trash2,MoreHorizontal} from 'lucide-react'
import type {RaceCollection,RaceProfile} from './races'

type Props={collection:RaceCollection;onCreate:()=>void;onOpen:(id:string)=>void;onDelete:(id:string)=>void;onCalendar:()=>void;canCreate?:boolean;canDelete?:boolean;shared?:boolean}
const statusLabel={preparation:'Em preparação',live:'Em curso',finished:'Terminada'}
function humanDate(date:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return 'Data por definir'; const [y,m,d]=date.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString('pt-PT',{day:'numeric',month:'short',year:'numeric'})}
export function RaceLibrary({collection,onCreate,onOpen,onDelete,onCalendar,canCreate=true,canDelete=true,shared=false}:Props){
  const [query,setQuery]=useState('')
  const [filter,setFilter]=useState<'all'|'preparation'|'live'|'finished'>('all')
  const [menuFor,setMenuFor]=useState<string|null>(null)
  useEffect(()=>{if(!menuFor)return;const close=(event:PointerEvent)=>{if(!(event.target as Element).closest?.('[data-race-action-menu]'))setMenuFor(null)};const esc=(event:KeyboardEvent)=>{if(event.key==='Escape')setMenuFor(null)};document.addEventListener('pointerdown',close);document.addEventListener('keydown',esc);return ()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',esc)}},[menuFor])
  const races=useMemo(()=>collection.races.filter(r=>(filter==='all'||(r.status||'preparation')===filter)&&`${r.name} ${r.track} ${r.date}`.toLocaleLowerCase('pt-PT').includes(query.toLocaleLowerCase('pt-PT'))).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||b.createdAt-a.createdAt),[collection,query,filter])
  const next=collection.races.find(r=>r.status==='live')??collection.races.filter(r=>r.status!=='finished').sort((a,b)=>b.createdAt-a.createdAt)[0]??null
  return <section className="hubPage">
    <header className="hubHeading"><div><div className="hubKicker"><Flag size={16}/> BASE DE CORRIDAS</div><h1>{shared?'Provas da equipa':'As tuas provas'}<span>.</span></h1><p>{shared?'As provas deste espaço aparecem automaticamente a todos os membros.':'Provas privadas desta conta, sem partilha automática.'}</p></div><div className="hubHeadingActions"><button className="quietBtn" onClick={onCalendar}><CalendarDays size={18}/> Calendário</button><button className="solidBtn" disabled={!canCreate} onClick={onCreate}><Plus size={19}/> Criar prova</button></div></header>
    {!query&&filter==='all'&&next&&<section className="pm34NextRace" aria-label="Próxima prova"><div className="pm34NextRaceIntro"><span className="pm34Kicker"><Flag size={16}/> CONTINUAR ONDE FICASTE</span><strong>{next.name==='Nova prova'?'A tua prova está por preparar':next.name}</strong><p>{next.status==='live'?'A corrida está em curso. Acompanha o timing e confirma as próximas decisões.':'Prepara o kart, a equipa e os limites de stint antes de começares.'}</p><small>{next.track||'Pista por definir'} · {statusLabel[next.status||'preparation']}</small></div><button type="button" className="solidBtn" onClick={()=>onOpen(next.id)}> {next.status==='live'?'Abrir cockpit':'Continuar preparação'} <ArrowRight size={18}/></button></section>}
    <div className="hubToolbar"><label className="hubSearch"><Search size={19}/><input aria-label="Pesquisar provas" placeholder="Procurar prova ou kartódromo..." value={query} onChange={e=>setQuery(e.target.value)}/></label><div className="hubFilters" aria-label="Filtrar provas"><SlidersHorizontal size={17}/>{([['all','Todas'],['preparation','Preparação'],['live','Em curso'],['finished','Terminadas']] as const).map(([v,label])=><button key={v} className={filter===v?'isActive':''} onClick={()=>setFilter(v)}>{label}</button>)}</div></div>
    <div className="hubRaceGrid">{races.map((r:RaceProfile)=><div className="hubRaceCardShell" key={r.id}><button type="button" className={`hubRaceCard hubRaceCard--${r.status||'preparation'}`} onClick={()=>onOpen(r.id)}>
      <div className="hubRaceCardTop"><span className={`hubStatus status-${r.status||'preparation'}`}>{statusLabel[r.status||'preparation']}</span></div>
      <h2>{r.name==='Nova prova'?'Prova por configurar':r.name}</h2><p>{r.track||'Kartódromo ainda por definir'}{r.teamName ? ` · ${r.teamName}` : ''}</p><div className="hubRaceMeta"><span><CalendarDays size={15}/>{humanDate(r.date)}</span><span><Flag size={15}/>{r.kart?`Kart #${r.kart}`:'Kart por definir'}</span></div>
      <span className="hubRaceEnter">{r.status==='live'?'Aceder à corrida':'Abrir prova'} <ArrowRight size={16}/></span>
    </button>{canDelete&&<div className="pm36RaceActions" data-race-action-menu>
      <button type="button" className="pm36RaceMenuTrigger" aria-label={`Mais opções da prova ${r.name}`} title="Opções da prova" aria-haspopup="menu" aria-expanded={menuFor===r.id} onClick={()=>setMenuFor(value=>value===r.id?null:r.id)}><MoreHorizontal size={20}/></button>
      {menuFor===r.id&&<div className="pm36RaceMenu" role="menu" aria-label={`Opções da prova ${r.name}`}>
        <button type="button" role="menuitem" onClick={()=>{setMenuFor(null);onOpen(r.id)}}><ArrowRight size={16}/> Abrir prova</button>
        <button type="button" role="menuitem" className="pm36Danger" onClick={()=>{setMenuFor(null);onDelete(r.id)}}><Trash2 size={16}/> Eliminar prova</button>
      </div>}
    </div>}</div>)}{!races.length&&<div className="hubEmpty"><Flag size={30}/><h2>Não há provas para mostrar</h2><p>Altera os filtros ou cria a tua primeira competição.</p><button className="solidBtn" disabled={!canCreate} onClick={onCreate}><Plus size={18}/> Criar prova</button></div>}</div>
    <p className="hubFootNote">{shared?'As provas e as estratégias da equipa são sincronizadas pela cloud; editar requer permissões de gestor.':'Estas provas continuam privadas nesta conta e neste navegador. O simulador nunca é uma prova real.'}</p>
  </section>
}
