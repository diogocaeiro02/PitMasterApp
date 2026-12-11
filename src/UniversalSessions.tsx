import { useEffect, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUp, CheckCircle2, ChevronDown, Clock3, FlagTriangleRight, Pencil, Play, Plus, Trash2 } from 'lucide-react'
import { SESSION_KINDS, type SessionKind, type UniversalRace, type UniversalSession } from './domain/universalRace'
import {SESSION_TEMPLATES,missingSessionKinds,type SessionTemplate} from './sessionTemplates.ts'

type SessionPatch = Partial<Pick<UniversalSession,'name'|'kind'|'status'|'durationMinutes'|'kart'>>
type Props = {
  data: UniversalRace
  onAdd: (kind:SessionKind|null) => string
  onActivate: (id:string) => void
  onUpdate: (id:string, patch:SessionPatch) => void
  onMove: (id:string, direction:-1|1) => void
  onRemove: (id:string) => void
}

const QUICK: {kind:SessionKind; name:string; hint:string}[] = [
  {kind:'practice',name:'Treinos',hint:'Voltas de preparação'},
  {kind:'qualifying',name:'Qualificação',hint:'Classificação por tempo'},
  {kind:'superqualifying',name:'Superqualificação',hint:'Fase extra opcional'},
  {kind:'endurance',name:'Endurance',hint:'Corrida e estratégia'}
]
const kinds = SESSION_KINDS.filter(s=>s.value!==null)
const label = (session:UniversalSession) => kinds.find(k=>k.value===session.kind)?.label || 'A definir'

export function UniversalSessions({data,onAdd,onActivate,onUpdate,onMove,onRemove}:Props){
  const [editingId,setEditingId]=useState<string|null>(null)
  const active=data.sessions.find(s=>s.id===data.activeSessionId)??null
  useEffect(()=>{if(editingId&&!data.sessions.some(s=>s.id===editingId))setEditingId(null)},[editingId,data.sessions])
  const add=(kind:SessionKind|null)=>{const id=onAdd(kind);setEditingId(id)}
  const applyTemplate=(template:SessionTemplate)=>{
    const missing=missingSessionKinds(data.sessions,template)
    let firstId:string|null=null
    for(const kind of missing){const id=onAdd(kind);firstId??=id}
    if(firstId)setEditingId(firstId)
  }
  return <section className="pm42Sessions" aria-labelledby="pm42-sessions-title">
    <div className="pm42SessionsHead">
      <div><span className="overline"><FlagTriangleRight size={14}/> ESTRUTURA DA PROVA</span><h2 id="pm42-sessions-title">Fases e sessões</h2><p>Cria a sequência da prova. <strong>Editar</strong> uma sessão não altera a que estás a acompanhar.</p></div>
      <span className="pm42SessionCount">{data.sessions.length} {data.sessions.length===1?'sessão':'sessões'}</span>
    </div>
    <div className="pm43SessionTemplates" aria-label="Criar estrutura rápida da prova"><span className="overline">COMEÇAR RAPIDAMENTE</span><p>Escolhe uma estrutura. Só são adicionadas as fases em falta, sem alterar a sessão em acompanhamento.</p>
      <div className="pm43TemplateGrid">{(Object.entries(SESSION_TEMPLATES) as [SessionTemplate,(typeof SESSION_TEMPLATES)[SessionTemplate]][]).map(([id,t])=>{
        const missing=missingSessionKinds(data.sessions,id)
        return <button type="button" className="pm43TemplateCard" key={id} disabled={!missing.length} onClick={()=>applyTemplate(id)}><strong>{t.label}</strong><small>{missing.length?`${missing.length} fase(s) por adicionar`:'Todas as fases já existem'}</small><ArrowRight size={17}/></button>
      })}</div>
    </div>
    <div className="pm42PresetGrid" aria-label="Adicionar sessão pré-configurada">
      {QUICK.map(p=><button type="button" className="pm42Preset" key={p.kind} onClick={()=>add(p.kind)}>
        <Plus size={18}/><span><strong>{p.name}</strong><small>{p.hint}</small></span>
      </button>)}
      <button type="button" className="pm42Preset pm42PresetCustom" onClick={()=>add(null)}><Plus size={18}/><span><strong>Outra sessão</strong><small>Formato personalizado</small></span></button>
    </div>
    <div className="pm42SessionList" aria-label="Sequência das sessões">
      {data.sessions.map((session,i)=>{
        const isActive=data.activeSessionId===session.id
        return <article className={`pm42SessionItem ${isActive?'isActive':''} ${editingId===session.id?'isEditing':''}`} key={session.id}>
          <div className="pm42SessionIndex">{String(i+1).padStart(2,'0')}</div>
          <div className="pm42SessionDescription"><strong>{session.name}</strong><small>{label(session)}{session.durationMinutes?` · ${session.durationMinutes} min previstos`:''}</small></div>
          <div className="pm42SessionStatus">{isActive?<span className="pm42Active"><CheckCircle2 size={13}/> Em acompanhamento</span>:<span className="pm42Planned">{session.status==='finished'?'Terminada':session.status==='live'?'Em curso':'Planeada'}</span>}</div>
          <div className="pm42SessionActions">
            <button type="button" title="Mover para cima" aria-label={`Subir ${session.name}`} disabled={i===0} onClick={()=>onMove(session.id,-1)}><ArrowUp size={16}/></button>
            <button type="button" title="Mover para baixo" aria-label={`Descer ${session.name}`} disabled={i===data.sessions.length-1} onClick={()=>onMove(session.id,1)}><ArrowDown size={16}/></button>
            <button type="button" className="pm42EditAction" aria-expanded={editingId===session.id} onClick={()=>setEditingId(editingId===session.id?null:session.id)}><Pencil size={15}/> Editar <ChevronDown size={13}/></button>
          </div>
          {editingId===session.id&&<div className="pm42SessionEditor">
            <div className="pm42EditorIntro"><span>Definições de {session.name}</span><small>A sessão em acompanhamento não muda ao editar.</small></div>
            <div className="pm42EditorFields">
              <label>Nome<input className="formInput" maxLength={100} value={session.name} onChange={e=>onUpdate(session.id,{name:e.target.value})}/></label>
              <label>Formato<select className="formInput" value={session.kind??'auto'} onChange={e=>onUpdate(session.id,{kind:e.target.value==='auto'?null:e.target.value as SessionKind})}>
                <option value="auto">A definir / automático</option>{kinds.map(k=><option value={k.value??'auto'} key={k.value}>{k.label}</option>)}
              </select></label>
              <label>Duração prevista (min)<input className="formInput" type="number" min="1" max="1440" inputMode="numeric" placeholder="Opcional" value={session.durationMinutes??''} onChange={e=>onUpdate(session.id,{durationMinutes:e.target.value===''?null:Number(e.target.value)})}/></label>
              {['practice','qualifying','superqualifying','time-attack'].includes(session.kind||'')&&<label>Kart desta sessão <input className="formInput" placeholder="Opcional · diferente do kart de endurance" maxLength={12} value={session.kart??''} onChange={e=>onUpdate(session.id,{kart:e.target.value})}/></label>}
            </div>
            <div className="pm42EditorFooter">
              <div className="pm42EditorLifecycle">{isActive?<label>Estado da sessão <select value={session.status} onChange={e=>onUpdate(session.id,{status:e.target.value as UniversalSession['status']})}><option value="planned">Preparada</option><option value="live">Em curso</option><option value="finished">Terminada</option></select></label>:<span><Clock3 size={15}/> A ativação é uma ação separada.</span>}</div>
              <div className="pm42EditorButtons">
                {!isActive&&session.status==='planned'&&<button type="button" className="pm42RemoveSession" title="Remover sessão planeada" onClick={()=>onRemove(session.id)}><Trash2 size={16}/> Remover</button>}
                {!isActive&&session.status!=='finished'&&<button type="button" className="solidBtn" onClick={()=>onActivate(session.id)}><Play size={16}/> Ativar sessão <ArrowRight size={15}/></button>}
                {isActive&&<span className="pm42ActiveHint"><CheckCircle2 size={15}/> Esta é a sessão em acompanhamento.</span>}
              </div>
            </div>
          </div>}
        </article>
      })}
      {!data.sessions.length&&<div className="pm42SessionEmpty"><FlagTriangleRight size={20}/><span>Adiciona uma fase acima. Podes começar pela Qualificação ou pela Endurance, sem configurar tudo de uma vez.</span></div>}
    </div>
    <p className="pm42SessionFootnote">Os modelos preservam as fases existentes e não copiam voltas, tempos ou resultados. As configurações e os registos de cada sessão são independentes. Ativar outra sessão interrompe a ligação atual ao Live Timing; a edição e reordenação não a interrompem.{active?` A acompanhar: ${active.name}.`:' Nenhuma sessão ativada.'}</p>
  </section>
}
