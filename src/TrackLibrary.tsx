import {useEffect,useState,type FormEvent} from 'react'
import {ArrowLeft,Database,Flag,MapPin,Plus,Radio,Save,ShieldCheck} from 'lucide-react'
import {saveTrack,type TrackCatalogEntry,type TrackDraft} from './cloud/tracks.ts'
import type {TimingProvider} from './timing/types.ts'

const initial:TrackDraft={name:'',layout_name:'Principal',location:'',provider:'manual',source_url:'',notes:''}
type Props={tracks:TrackCatalogEntry[];isAdmin:boolean;userId:string;onClose:()=>void;onSaved:()=>void;onChoose?:(track:TrackCatalogEntry)=>void}
export function TrackLibrary({tracks,isAdmin,userId,onClose,onSaved,onChoose}:Props){
 const [editing,setEditing]=useState<string|null>(null)
 const [draft,setDraft]=useState<TrackDraft>(initial)
 const [message,setMessage]=useState('')
 const [busy,setBusy]=useState(false)
 useEffect(()=>{setDraft(initial);setEditing(null);setMessage('')},[])
 function edit(item:TrackCatalogEntry){setEditing(item.id);setDraft({name:item.name,layout_name:item.layout_name,location:item.location,provider:item.provider,source_url:item.source_url,notes:item.notes});setMessage('')}
 async function submit(event:FormEvent){event.preventDefault();setBusy(true);setMessage('')
  try{await saveTrack(draft,userId,editing??undefined);setMessage('Pista guardada na biblioteca.');setEditing(null);setDraft(initial);onSaved()}
  catch(error){setMessage(error instanceof Error?error.message:'Não foi possível guardar a pista.')}
  finally{setBusy(false)}
 }
 const change=(patch:Partial<TrackDraft>)=>setDraft(old=>({...old,...patch}))
 return <div className="pm38TrackPage"><header className="pm38TrackHeading"><div><span className="pm38Eyebrow"><Database size={15}/> BIBLIOTECA PARTILHADA</span><h1>Pistas<span>.</span></h1><p>Guarda uma pista e o sistema de cronometragem conhecido. O URL da sessão deve ser confirmado em cada prova.</p></div><button type="button" className="pm38Ghost" onClick={onClose}><ArrowLeft size={17}/> Voltar</button></header>
  <div className="pm38TrackLayout"><section className="pm38TrackResults" aria-label="Pistas guardadas"><h2>{tracks.length} {tracks.length===1?'pista guardada':'pistas guardadas'}</h2>
   {tracks.length===0&&<div className="pm38TrackEmpty"><Flag size={26}/><strong>Biblioteca ainda vazia</strong><span>Regista a primeira pista. Não vamos presumir URLs de Live Timing que não foram confirmados.</span></div>}
   {tracks.map(t=><article className="pm38TrackRow" key={t.id}><div className="pm38TrackMark"><MapPin size={20}/></div><div className="pm38TrackInfo"><strong>{t.name}</strong><span>{t.layout_name} {t.location?`· ${t.location}`:''}</span><small><Radio size={12}/>{t.provider==='apex'?'Apex Timing':t.provider==='racefacer'?'RaceFacer':'Fonte manual'} · {t.source_url?'URL guardado':'Sem URL fixo'}</small></div><div className="pm38TrackActions">{onChoose&&<button type="button" className="pm38TrackChoose" onClick={()=>onChoose(t)}>Usar</button>}{isAdmin&&<button type="button" className="pm38Ghost" onClick={()=>edit(t)}>Editar</button>}</div></article>)}
  </section>{isAdmin&&<section className="pm38TrackEditor" aria-label="Editar ficha da pista"><h2><Plus size={20}/>{editing?'Editar pista':'Adicionar pista'}</h2><p>Os dados ficam disponíveis às equipas autenticadas. Não introduzas tokens ou credenciais no URL.</p>
    <form onSubmit={submit}><label>Nome da pista<input required minLength={3} maxLength={90} value={draft.name} onChange={e=>change({name:e.target.value})} placeholder="Kartódromo de …"/></label><div className="pm38TrackTwo"><label>Traçado<input required value={draft.layout_name} maxLength={70} onChange={e=>change({layout_name:e.target.value})} placeholder="Principal"/></label><label>Localidade<input value={draft.location} maxLength={120} onChange={e=>change({location:e.target.value})} placeholder="Cidade"/></label></div>
     <label>Live Timing<select value={draft.provider} onChange={e=>change({provider:e.target.value as TimingProvider})}><option value="manual">Manual / sem ligação</option><option value="apex">Apex Timing</option><option value="racefacer">RaceFacer</option></select></label>
     <label>Endereço conhecido (opcional)<input value={draft.source_url} onChange={e=>change({source_url:e.target.value})} placeholder="wss://… ou https://…" maxLength={600}/><small>HTTPS pode ser guardado como referência da página pública; para transmissão Apex em direto a Pitmaster ainda necessita de um WebSocket WSS autorizado. Não converte automaticamente HTTPS em WSS. Confirma sempre a sessão correta.</small></label><label>Notas<input maxLength={500} value={draft.notes} onChange={e=>change({notes:e.target.value})} placeholder="Detalhes do traçado, limites conhecidos…"/></label>
     <div className="pm38TrackSave"><button type="submit" disabled={busy}><Save size={16}/>{busy?'A guardar…':editing?'Guardar alterações':'Guardar pista'}</button>{editing&&<button type="button" className="pm38Ghost" onClick={()=>{setEditing(null);setDraft(initial);setMessage('')}}>Cancelar</button>}</div>
    </form>{message&&<p role="status" className="pm38TrackMessage">{message}</p>}</section>}
    {!isAdmin&&<aside className="pm38TrackReader"><ShieldCheck size={19}/><p>Todos os membros podem consultar pistas guardadas. A manutenção do catálogo é reservada à administração.</p></aside>}
  </div></div>
}
