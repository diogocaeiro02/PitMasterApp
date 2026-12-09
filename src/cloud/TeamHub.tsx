import {useState,type FormEvent} from 'react'
import {Users,UserPlus,Plus,RefreshCw,ShieldCheck,ImagePlus,Trash2} from 'lucide-react'
import type {Team,TeamMembership,TeamPilot,TeamRole} from './team.ts'
import {canManageTeam} from './team.ts'

type Props={userId:string;teams:Team[];memberships:TeamMembership[];pilots:TeamPilot[];selected:string;busy:boolean;error:string;
 logoUrl:string|null;onUploadLogo:(file:File)=>Promise<void>;onRemoveLogo:()=>Promise<void>;
 onSelect:(teamId:string)=>void;onCreate:(name:string)=>Promise<void>;onAddMember:(email:string,role:TeamRole)=>Promise<void>;onRefresh:()=>void}
export function TeamHub({userId,teams,memberships,pilots,selected,busy,error,logoUrl,onUploadLogo,onRemoveLogo,onSelect,onCreate,onAddMember,onRefresh}:Props){
 const [name,setName]=useState('')
 const [email,setEmail]=useState('')
 const [role,setRole]=useState<TeamRole>('pilot')
 const [showMembers,setShowMembers]=useState(false)
 const selectedTeam=teams.find(t=>t.id===selected)
 const canManage=!!selectedTeam&&canManageTeam(memberships,selected,userId)
 const currentMembers=memberships.filter(m=>m.team_id===selected)
 async function create(event:FormEvent){event.preventDefault();await onCreate(name);setName('')}
 async function add(event:FormEvent){event.preventDefault();await onAddMember(email,role);setEmail('')}
 return <section className="pmTeamHub" aria-label="Equipa ativa">
  <div className="pmTeamHeading"><span className="pmTeamTitle"><Users size={18}/> Espaço da equipa</span><button className="pmTeamRefresh" onClick={onRefresh} disabled={busy} title="Atualizar equipas e provas"><RefreshCw size={16}/> Atualizar</button></div>
  <div className="pmTeamSwitch"><label htmlFor="pm-team-select">Provas de</label><select id="pm-team-select" value={selected} onChange={event=>onSelect(event.target.value)}>
    <option value="personal">As minhas provas privadas</option>{teams.map(team=><option key={team.id} value={team.id}>{team.name}</option>)}
  </select>{selectedTeam&&<span className="pmTeamScope">Partilhadas com {currentMembers.length} membro(s)</span>}</div>
  {selectedTeam&&<section className="pm34TeamBrand" aria-label="Identidade visual da equipa">
    <div className="pm34TeamAvatar">{logoUrl?<img src={logoUrl} alt={`Logo da equipa ${selectedTeam.name}`}/>:<Users size={26}/>}</div>
    <div className="pm34TeamBrandInfo"><strong>{selectedTeam.name}</strong><span>Identidade partilhada com os membros da equipa</span></div>
    {canManage&&<div className="pm34TeamBrandActions"><label className="pm34TeamLogoUpload"><ImagePlus size={16}/> {logoUrl?'Trocar logo':'Adicionar logo'}<input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={event=>{const file=event.target.files?.[0];if(file)void onUploadLogo(file);event.currentTarget.value=''}}/></label>{logoUrl&&<button type="button" className="pm34TeamLogoRemove" onClick={()=>{if(window.confirm('Remover o logo da equipa para todos os membros?'))void onRemoveLogo()}} disabled={busy}><Trash2 size={16}/> Remover</button>}</div>}
   </section>}
  {!selectedTeam&&<div className="pmTeamFirst"><p>Cria uma equipa para partilhares automaticamente as provas e estratégias com os membros autorizados. As provas privadas existentes não são alteradas.</p>
   <form onSubmit={create}><input aria-label="Nome da nova equipa" required maxLength={80} minLength={3} value={name} onChange={event=>setName(event.target.value)} placeholder="Nome da equipa"/><button disabled={busy} type="submit"><Plus size={16}/> Criar equipa</button></form></div>}
  {selectedTeam&&<><p className="pmTeamInfo">As provas criadas neste espaço aparecem nas contas dos membros da equipa. {canManage?'Podes configurar provas e estratégias.':'Tens acesso de leitura; a edição está reservada aos gestores.'}</p>
    <button className="pmTeamMembersToggle" onClick={()=>setShowMembers(v=>!v)}><Users size={16}/> {showMembers?'Ocultar membros':'Gerir / ver membros'} ({currentMembers.length})</button>
    {showMembers&&<div className="pmTeamMembers"><ul>{currentMembers.map(m=><li key={m.user_id}><span>{pilots.find(p=>p.id===m.user_id)?.pilot_username||pilots.find(p=>p.id===m.user_id)?.display_name||'Membro'}</span><small>{m.role==='owner'?'Responsável':m.role==='manager'?'Gestor':m.role==='pilot'?'Piloto':'Leitor'}</small></li>)}</ul>
     {canManage&&<form onSubmit={add} className="pmTeamAddMember"><strong><UserPlus size={16}/> Adicionar conta existente</strong><input type="email" required placeholder="email@exemplo.pt" value={email} onChange={e=>setEmail(e.target.value)}/><select aria-label="Permissão do membro" value={role} onChange={e=>setRole(e.target.value as TeamRole)}><option value="pilot">Piloto (consulta)</option><option value="manager">Gestor (pode editar)</option><option value="viewer">Leitor</option></select><button disabled={busy} type="submit"><ShieldCheck size={16}/> Adicionar à equipa</button><small>O utilizador precisa de ter aceite primeiro um convite de conta Pitmaster. Adicionar à equipa não cria contas.</small></form>}
    </div>}</>}
  {error&&<p className="pmTeamError" role="alert">{error}</p>}
 </section>
}
