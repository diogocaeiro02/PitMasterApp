import { CalendarRange, Check, ChevronDown, Plus, SlidersHorizontal } from 'lucide-react'
import { SESSION_KINDS, type SessionKind, type UniversalRace, type UniversalSession } from './domain/universalRace'

type Props = {
  data: UniversalRace
  onAdd: () => void
  onSelect: (id:string) => void
  onUpdate: (id:string, patch:Partial<Pick<UniversalSession,'name'|'kind'|'status'>>) => void
}

/** Session management never blocks the live timing hub. A blank competition is valid. */
export function UniversalSessions({data,onAdd,onSelect,onUpdate}:Props){
  const active=data.sessions.find(s=>s.id===data.activeSessionId)??null
  return <section className="universalSessions" aria-labelledby="universal-title">
    <div className="universalSessionsHead">
      <div><span className="overline"><CalendarRange size={15}/> CONFIGURAÇÃO UNIVERSAL</span><h2 id="universal-title">Sessões desta prova</h2><p>Treinos, qualificação, sprint ou endurance. Podes criar zero, uma ou várias sessões — sem preencher regras.</p></div>
      <button type="button" className="quietBtn" onClick={onAdd}><Plus size={17}/> Nova sessão</button>
    </div>
    {!data.sessions.length ? <div className="universalSessionsEmpty"><Check size={18}/><span>Não existem sessões definidas. Podes entrar já no Hub e utilizar a cronometragem disponível.</span></div>
      : <><div className="universalSessionSelector" role="group" aria-label="Selecionar sessão">
        {data.sessions.map((session,i)=><button type="button" key={session.id} className={session.id===data.activeSessionId?'active':''} onClick={()=>onSelect(session.id)} aria-pressed={session.id===data.activeSessionId}>
          <small>{String(i+1).padStart(2,'0')}</small> {session.name||`Sessão ${i+1}`}
        </button>)}
      </div>
      {active&&<div className="universalSessionEdit" key={active.id}>
        <label><span>Nome da sessão <em>(opcional)</em></span><input className="formInput" maxLength={100} value={active.name} onChange={event=>onUpdate(active.id,{name:event.target.value})} placeholder="Ex.: Superqualificação"/></label>
        <label><span>Tipo <em>(opcional)</em></span><select className="formInput" value={active.kind??'auto'} onChange={event=>onUpdate(active.id,{kind:event.target.value==='auto'?null:event.target.value as SessionKind})}>
          {SESSION_KINDS.map(k=><option key={k.value??'auto'} value={k.value??'auto'}>{k.label}</option>)}
        </select></label>
        <label><span>Estado</span><select className="formInput" value={active.status} onChange={event=>onUpdate(active.id,{status:event.target.value as UniversalSession['status']})}>
          <option value="planned">Planeada</option><option value="live">Em curso</option><option value="finished">Terminada</option>
        </select></label>
      </div>}
      <details className="universalSessionsInfo"><summary><SlidersHorizontal size={15}/> Como funcionam as regras por sessão? <ChevronDown size={16}/></summary><p>Cada sessão possui uma configuração própria, com campos opcionais. Esta primeira fase cria e guarda essa estrutura sem substituir ainda o motor de estratégia existente. Os dados e regulamentos antigos continuam preservados.</p></details>
      </>}
  </section>
}
