import {useState,type FormEvent} from 'react'
import {Users,UserPlus,Plus,RefreshCw,ShieldCheck,ImagePlus,Trash2,Settings2,CalendarDays,Flag} from 'lucide-react'
import type {Team,TeamMembership,TeamPilot,TeamRole} from './team.ts'
import {canManageTeam} from './team.ts'

type Props={userId:string;teams:Team[];memberships:TeamMembership[];pilots:TeamPilot[];selected:string;busy:boolean;error:string;
 logoUrl:string|null;onUploadLogo:(file:File)=>Promise<void>;onRemoveLogo:()=>Promise<void>;
 onSelect:(teamId:string)=>void;onCreate:(name:string)=>Promise<void>;onAddMember:(email:string,role:TeamRole)=>Promise<void>;onRefresh:()=>void;
 onOpenSettings?:()=>void;onCalendar?:()=>void;managementOnly?:boolean;nextRaceName?:string}
export function TeamHub({userId,teams,memberships,pilots,selected,busy,error,logoUrl,onUploadLogo,onRemoveLogo,onSelect,onCreate,onAddMember,onRefresh,onOpenSettings,onCalendar,managementOnly=false,nextRaceName}:Props){
 const [name,setName]=useState('')
 const [email,setEmail]=useState('')
 const [role,setRole]=useState<TeamRole>('pilot')
 const selectedTeam=teams.find(t=>t.id===selected)
 const canManage=!!selectedTeam&&canManageTeam(memberships,selected,userId)
 const currentMembers=memberships.filter(m=>m.team_id===selected)
 async function create(event:FormEvent){event.preventDefault();if(!name.trim())return;await onCreate(name.trim());setName('')}
 async function add(event:FormEvent){event.preventDefault();if(!selectedTeam||!email.trim())return;await onAddMember(email.trim(),role);setEmail('')}
 if (!managementOnly) return <section className="pmTeamHub pm35TeamCompact pm38TeamHeader" aria-label="Equipa ativa">
   <div className="pm38TeamHeaderMain">
    {selectedTeam&&logoUrl&&<img className="pm38TeamHeaderWatermark" src={logoUrl} alt="" aria-hidden="true"/>}
    <div className="pm38TeamBrand">
      <div className="pm38TeamBrandIcon" aria-hidden="true">{selectedTeam&&logoUrl?<img src={logoUrl} alt=""/>:<Users size={25}/>}</div>
      <div className="pm38TeamTitleArea"><span>ESPAÇO DA EQUIPA</span><strong>{selectedTeam?.name||'Provas privadas'}</strong><small>{selectedTeam?`${currentMembers.length} ${currentMembers.length===1?'membro':'membros'} · Área partilhada`:'Apenas na tua conta'}</small></div>
    </div>
    <div className="pm38TeamControls">
       <label className="pm38TeamPicker"><span>TROCAR EQUIPA</span><select id="pm-team-select" value={selected} onChange={event=>onSelect(event.target.value)}><option value="personal">As minhas provas privadas</option>{teams.map(team=><option key={team.id} value={team.id}>{team.name}</option>)}</select></label>
       <button type="button" title="Atualizar provas da equipa" aria-label="Atualizar provas da equipa" onClick={onRefresh} disabled={busy}><RefreshCw size={17}/></button>
       <button type="button" title="Calendário" aria-label="Calendário" onClick={onCalendar}><CalendarDays size={18}/></button>
       <button type="button" className="pm38ManageTeam" onClick={onOpenSettings} aria-label="Gerir equipa"><Settings2 size={17}/><span>Gerir</span></button>
    </div>
   </div>
   {nextRaceName&&<div className="pm38TeamNext"><Flag size={14}/><span>EM PREPARAÇÃO</span><strong>{nextRaceName}</strong></div>}
   {error&&<p className="pmTeamError" role="alert">{error}</p>}
 </section>
 return <section className="pm36TeamManager" aria-label="Gestão de equipas">
   <div className="pm36TeamManagerIntro">
     <div><h2>As tuas equipas</h2><p>Seleciona uma equipa para gerir a identidade e os acessos. Só os responsáveis e gestores podem alterar membros e logótipos.</p></div>
     <button type="button" className="pm36IconAction" title="Atualizar equipas" onClick={onRefresh} disabled={busy}><RefreshCw size={17}/><span>Atualizar</span></button>
   </div>
   <div className="pm36TeamSelection">
     <label htmlFor="pm-team-manage">Equipa a gerir</label>
     <select id="pm-team-manage" value={selected} onChange={event=>onSelect(event.target.value)}>
       <option value="personal">Selecionar equipa…</option>
       {teams.map(team=><option key={team.id} value={team.id}>{team.name}</option>)}
     </select>
   </div>
   {selectedTeam&&<>
     <section className="pm36TeamSection pm36Identity" aria-label="Identidade da equipa">
       <div className="pm36SectionHeading"><div><span>IDENTIDADE</span><h3>Imagem da equipa</h3></div><small>Visível apenas aos membros autorizados</small></div>
       <div className="pm36BrandRow">
         <div className="pm36LogoPreview" aria-label={logoUrl?`Logo da equipa ${selectedTeam.name}`:'Equipa sem logótipo'}>
           {logoUrl?<img src={logoUrl} alt={`Logo da equipa ${selectedTeam.name}`}/>:<Users size={27}/>}
         </div>
         <div className="pm36BrandCopy"><strong>{selectedTeam.name}</strong><p>O logótipo identifica esta equipa na Pitmaster e pode aparecer discretamente no cockpit.</p>
           {canManage&&<div className="pm36BrandActions">
             <label className="pm36LogoButton"><ImagePlus size={16}/>{logoUrl?'Trocar logótipo':'Adicionar logótipo'}<input type="file" accept="image/*,.heic,.heif" disabled={busy} onChange={event=>{const file=event.target.files?.[0];if(file)void onUploadLogo(file);event.currentTarget.value=''}}/></label>
             {logoUrl&&<button type="button" className="pm36RemoveLogo" disabled={busy} onClick={()=>{if(window.confirm('Remover o logótipo da equipa para todos os membros?'))void onRemoveLogo()}}><Trash2 size={16}/> Remover</button>}
           </div>}
         </div>
       </div>
     </section>
     <section className="pm36TeamSection" aria-label="Membros da equipa">
       <div className="pm36SectionHeading"><div><span>ACESSOS</span><h3>Membros da equipa</h3></div><small>{currentMembers.length} membro(s)</small></div>
       <ul className="pm36Members">{currentMembers.map(member=><li key={member.user_id}><span className="pm36MemberIcon"><Users size={16}/></span><strong>{pilots.find(p=>p.id===member.user_id)?.pilot_username||pilots.find(p=>p.id===member.user_id)?.display_name||'Membro'}</strong><small>{member.role==='owner'?'Responsável':member.role==='manager'?'Gestor':member.role==='pilot'?'Piloto · consulta':'Leitor'}</small></li>)}</ul>
       {canManage&&<form onSubmit={add} className="pm36AddMember"><div><strong><UserPlus size={17}/> Adicionar utilizador</strong><p>O utilizador precisa de ter aceite primeiro um convite de acesso à Pitmaster.</p></div><div className="pm36AddFields"><label>Email<input type="email" required placeholder="piloto@exemplo.pt" value={email} onChange={event=>setEmail(event.target.value)}/></label><label>Permissão<select aria-label="Permissão do membro" value={role} onChange={event=>setRole(event.target.value as TeamRole)}><option value="pilot">Piloto (consulta)</option><option value="manager">Gestor (pode editar)</option><option value="viewer">Leitor</option></select></label><button disabled={busy} type="submit"><ShieldCheck size={17}/> Adicionar</button></div></form>}
     </section>
   </>}
   <section className="pm36TeamSection pm36CreateTeam" aria-label="Criar equipa">
     <div className="pm36SectionHeading"><div><span>NOVA EQUIPA</span><h3>Criar equipa</h3></div></div>
     <form onSubmit={create}><label>Nome da nova equipa<input required minLength={3} maxLength={80} value={name} onChange={event=>setName(event.target.value)} placeholder="Ex.: VERTIS AM"/></label><button disabled={busy} type="submit"><Plus size={17}/> Criar equipa</button></form>
   </section>
   {error&&<p className="pmTeamError" role="alert">{error}</p>}
 </section>
}
