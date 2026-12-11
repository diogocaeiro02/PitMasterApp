import {useEffect,useRef,useState,type FormEvent} from 'react'
import {Users,UserPlus,Plus,RefreshCw,ImagePlus,Trash2,Settings2,CalendarDays,Flag,ChevronDown,Search,Check,UserRound,ArrowRight,History,Palette,Crown,Shield,UserMinus,Mail,Info,X} from 'lucide-react'
import type {Team,TeamMembership,TeamPilot,TeamRole,TeamAuditEvent} from './team.ts'
import {canEditTeamMember,canGrantTeamRole,canManageTeam,listTeamAudit,signedTeamLogoUrl} from './team.ts'
import {signedPilotAvatarUrl} from './avatar.ts'

type Props={userId:string;teams:Team[];memberships:TeamMembership[];pilots:TeamPilot[];selected:string;busy:boolean;error:string;
 logoUrl:string|null;onUploadLogo:(file:File)=>Promise<void>;onRemoveLogo:()=>Promise<void>;
 onSelect:(teamId:string)=>void;onCreate:(name:string)=>Promise<void>;onAddMember:(email:string,role:TeamRole)=>Promise<void>;onRefresh:()=>void;
 onUpdateMember?:(userId:string,changes:{role?:TeamRole;nickname?:string;remove?:boolean})=>Promise<void>;
 onUpdateIdentity?:(identity:{name:string;description:string;shortName:string;color:string})=>Promise<void>;
 onTransferOwner?:(userId:string)=>Promise<void>;
 onOpenInvite?:()=>void;onOpenSettings?:()=>void;onCalendar?:()=>void;managementOnly?:boolean;nextRaceName?:string;raceCount?:number}
const roleNames:Record<TeamRole,string>={owner:'Responsável',manager:'Gestor',pilot:'Piloto',viewer:'Consulta'}
const roleText:Record<TeamRole,string>={owner:'Controlo da equipa e transferência de responsabilidade',manager:'Gerir provas, identidade e pilotos; não altera gestores',pilot:'Consultar provas e acompanhar a equipa',viewer:'Acesso de consulta'}
function avatarName(member:TeamMembership,pilots:TeamPilot[]){return pilots.find(p=>p.id===member.user_id)?.display_name||'Membro'}
function alias(member:TeamMembership,pilots:TeamPilot[]){return member.nickname?.trim()||pilots.find(p=>p.id===member.user_id)?.pilot_username||avatarName(member,pilots)}
function auditDescription(item:TeamAuditEvent,people:TeamPilot[],members:TeamMembership[]){
 const target=members.find(m=>m.user_id===item.target_user_id)
 const name=target?alias(target,people):people.find(p=>p.id===item.target_user_id)?.pilot_username||'Membro'
 switch(item.action){
  case 'member_added':return `${name} entrou na equipa`
  case 'member_removed':return `${name} foi removido da equipa`
  case 'role_changed':return `Cargo de ${name} alterado`
  case 'nickname_changed':return `Alcunha de ${name} atualizada`
  case 'owner_transferred':return `Responsabilidade transferida para ${name}`
  case 'identity_changed':return 'Identidade da equipa atualizada'
 }
}
function TeamMemberCard({member,pilots,busy,userId,actorRole,onUpdateMember,onTransferOwner}: {member:TeamMembership;pilots:TeamPilot[];busy:boolean;userId:string;actorRole:TeamRole|undefined;onUpdateMember?:Props['onUpdateMember'];onTransferOwner?:Props['onTransferOwner']}){
 const [expanded,setExpanded]=useState(false)
 const [nickname,setNickname]=useState(member.nickname||'')
 const [role,setRole]=useState<TeamRole>(member.role)
 const [avatarUrl,setAvatarUrl]=useState<string|null>(null)
 const me=member.user_id===userId
 const profile=pilots.find(p=>p.id===member.user_id)
 useEffect(()=>{setNickname(member.nickname||'');setRole(member.role)},[member.nickname,member.role])
 useEffect(()=>{let mounted=true;setAvatarUrl(null);if(profile?.avatar_path)void signedPilotAvatarUrl(profile.avatar_path).then(url=>{if(mounted)setAvatarUrl(url)}).catch(()=>{});return ()=>{mounted=false}},[profile?.avatar_path])
 const canAlias=canEditTeamMember(actorRole,member.role,'nickname',me)
 const canRole=canEditTeamMember(actorRole,member.role,'role',me)
 const canRemove=canEditTeamMember(actorRole,member.role,'remove',me)
 const choices:TeamRole[]=['manager','pilot','viewer'].filter(r=>canGrantTeamRole(actorRole,r as TeamRole)) as TeamRole[]
 return <li className="pm45MemberCard">
  <div className="pm45MemberSummary"><span className="pm45MemberAvatar">{avatarUrl?<img alt="" src={avatarUrl}/>:<UserRound size={20}/>}</span><span className="pm45MemberText"><strong>{alias(member,pilots)}</strong><small>{profile?.display_name||'Nome por definir'}{member.nickname?` · ${profile?.pilot_username||'sem username'}`:''}{me?' · tu':''}</small></span><span className={`pm45RoleBadge role-${member.role}`}>{member.role==='owner'&&<Crown size={13}/>} {roleNames[member.role]}</span>{(canAlias||canRole||canRemove)&&<button type="button" className="pm45MemberExpand" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}><Settings2 size={16}/> <span>Gerir</span><ChevronDown size={16}/></button>}</div>
  {expanded&&<div className="pm45MemberEditor">
    {canAlias&&<label>Alcunha nesta equipa<input aria-label={`Alcunha de ${avatarName(member,pilots)}`} maxLength={40} value={nickname} onChange={event=>setNickname(event.target.value)} placeholder="Ex.: Di, Sonic, Turbo"/></label>}
    {canRole&&<label>Cargo<select value={role} onChange={e=>setRole(e.target.value as TeamRole)}>{choices.map(option=><option key={option} value={option}>{roleNames[option]}</option>)}</select></label>}
    <div className="pm45MemberActions">
     {canAlias||canRole?<button type="button" disabled={busy||!(nickname!==(member.nickname||'')||canRole&&role!==member.role)} onClick={()=>{if(onUpdateMember)void onUpdateMember(member.user_id,{...(canAlias&&nickname!==(member.nickname||'')?{nickname}:{}),...(canRole&&role!==member.role?{role}:{})}).then(()=>setExpanded(false)).catch(()=>{})}}><Check size={16}/> Guardar alterações</button>:null}
     {actorRole==='owner'&&member.role!=='owner'&&onTransferOwner&&<button type="button" className="pm45Secondary" disabled={busy} onClick={()=>{if(window.confirm(`Transferir definitivamente a responsabilidade da equipa para ${alias(member,pilots)}? Passarás a Gestor.`))void onTransferOwner(member.user_id).catch(()=>{})}}><Crown size={16}/> Transferir responsabilidade</button>}
     {canRemove&&<button type="button" className="pm45Danger" disabled={busy} onClick={()=>{if(window.confirm(`Remover ${alias(member,pilots)} da equipa? Perderá o acesso partilhado, mas manterá a conta e os históricos de corrida.`))void onUpdateMember?.(member.user_id,{remove:true}).catch(()=>{})}}><UserMinus size={16}/> {me?'Sair da equipa':'Remover membro'}</button>}
    </div>
    <p className="pm45Note">As alterações de acesso são validadas no Supabase. O histórico de provas e stints não é apagado.</p>
  </div>}
 </li>
}
export function TeamHub({userId,teams,memberships,pilots,selected,busy,error,logoUrl,onUploadLogo,onRemoveLogo,onSelect,onCreate,onAddMember,onRefresh,onUpdateMember,onUpdateIdentity,onTransferOwner,onOpenInvite,onOpenSettings,onCalendar,managementOnly=false,nextRaceName,raceCount=0}:Props){
 const [menuOpen,setMenuOpen]=useState(false)
 const [query,setQuery]=useState('')
 const [creating,setCreating]=useState(false)
 const [name,setName]=useState('')
 const [email,setEmail]=useState('')
 const [role,setRole]=useState<TeamRole>('pilot')
 const [tab,setTab]=useState<'members'|'identity'|'access'|'activity'>('members')
 const [identity,setIdentity]=useState({name:'',description:'',shortName:'',color:'#f7a16e'})
 const [teamLogos,setTeamLogos]=useState<Record<string,string>>({})
 const [audit,setAudit]=useState<TeamAuditEvent[]>([])
 const [auditError,setAuditError]=useState('')
 const [logReload,setLogReload]=useState(0)
 const menuRef=useRef<HTMLDivElement>(null)
 const selectedTeam=teams.find(t=>t.id===selected)
 const members=memberships.filter(m=>m.team_id===selected)
 const actorRole=members.find(m=>m.user_id===userId)?.role
 const canManage=!!selectedTeam&&canManageTeam(memberships,selected,userId)
 const filtered=teams.filter(t=>t.name.toLowerCase().includes(query.trim().toLowerCase()))
 const logoSignature=teams.filter(t=>t.logo_path).map(t=>`${t.id}:${t.logo_path}`).join('|')
 useEffect(()=>{setIdentity({name:selectedTeam?.name||'',description:selectedTeam?.description||'',shortName:selectedTeam?.short_name||'',color:selectedTeam?.primary_color||'#f7a16e'});setTab('members')},[selectedTeam?.id,selectedTeam?.name,selectedTeam?.description,selectedTeam?.short_name,selectedTeam?.primary_color])
 useEffect(()=>{let active=true;void Promise.all(teams.filter(t=>t.logo_path).map(async t=>{const url=await signedTeamLogoUrl(t.logo_path).catch(()=>null);return {id:t.id,url}})).then(values=>{if(active)setTeamLogos(Object.fromEntries(values.filter(v=>v.url).map(v=>[v.id,v.url!])))});return ()=>{active=false}},[logoSignature])
 useEffect(()=>{if(!menuOpen)return;const close=(e:PointerEvent)=>{if(!menuRef.current?.contains(e.target as Node))setMenuOpen(false)};const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')setMenuOpen(false)};window.addEventListener('pointerdown',close);window.addEventListener('keydown',esc);return ()=>{window.removeEventListener('pointerdown',close);window.removeEventListener('keydown',esc)}},[menuOpen])
 useEffect(()=>{if(tab!=='activity'||!selectedTeam||!canManage)return;let active=true;void listTeamAudit(selectedTeam.id).then(values=>{if(active){setAudit(values);setAuditError('')}}).catch(e=>{if(active)setAuditError(e instanceof Error?e.message:'Histórico indisponível')});return ()=>{active=false}},[tab,selectedTeam?.id,canManage,logReload])
 async function create(event:FormEvent){event.preventDefault();if(!name.trim())return;try{await onCreate(name.trim());setCreating(false);setName('');setMenuOpen(false)}catch{/* A mensagem é apresentada pelo workspace. */}}
 async function add(event:FormEvent){event.preventDefault();if(!selectedTeam||!email.trim())return;try{await onAddMember(email.trim(),role);setEmail('');setLogReload(n=>n+1)}catch{/* Preservar email e cargo para uma nova tentativa. */}}
 const teamOption=(team:Team)=><button type="button" key={team.id} role="option" aria-selected={selected===team.id} className={`pm45ScopeOption ${selected===team.id?'selected':''}`} onClick={()=>{onSelect(team.id);setMenuOpen(false);setQuery('')}}><span className="pm45ScopeLogo">{teamLogos[team.id]?<img src={teamLogos[team.id]} alt=""/>:<Users size={20}/>}</span><span><strong>{team.name}</strong><small>{memberships.filter(m=>m.team_id===team.id).length} membros</small></span>{selected===team.id&&<Check size={17}/>}</button>
 if (!managementOnly) return <section className="pmTeamHub pm35TeamCompact pm38TeamHeader pm45TeamHeader" aria-label="Equipa ativa">
  <div className="pm38TeamHeaderMain">
   {selectedTeam&&logoUrl&&<img className="pm38TeamHeaderWatermark" src={logoUrl} alt="" aria-hidden="true"/>}
   <div className="pm38TeamBrand"><div className="pm38TeamBrandIcon" aria-hidden="true">{selectedTeam&&logoUrl?<img src={logoUrl} alt=""/>:<Users size={25}/>}</div><div className="pm38TeamTitleArea"><span>ESPAÇO ATIVO</span><strong>{selectedTeam?.name||'Provas privadas'}</strong><small>{selectedTeam?`${members.length} membros · ${raceCount} provas partilhadas`:'Apenas na tua conta'}</small></div></div>
   <div className="pm38TeamControls pm45ScopeControls">
    <div className="pm45ScopePicker" ref={menuRef}><span className="pm45ScopeLabel">TROCAR CONTEXTO</span><button type="button" className="pm45ScopeTrigger" aria-expanded={menuOpen} aria-haspopup="listbox" onClick={()=>setMenuOpen(v=>!v)}><span className="pm45ScopeSelected">{selectedTeam?.name||'Provas privadas'}</span><ChevronDown size={18}/></button>
     {menuOpen&&<div className="pm45ScopeMenu" role="group" aria-label="Selecionar equipa">
      <label className="pm45ScopeSearch"><Search size={16}/><input aria-label="Pesquisar equipas" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Pesquisar equipa..." autoComplete="off"/></label>
      <div role="listbox" aria-label="Espaços disponíveis"><div className="pm45ScopeGroupLabel">PESSOAL</div><button role="option" aria-selected={selected==='personal'} className={`pm45ScopeOption ${selected==='personal'?'selected':''}`} onClick={()=>{onSelect('personal');setMenuOpen(false)}} type="button"><span className="pm45ScopeLogo"><UserRound size={20}/></span><span><strong>As minhas provas privadas</strong><small>Visíveis apenas na tua conta</small></span>{selected==='personal'&&<Check size={17}/>}</button><div className="pm45ScopeGroupLabel">AS MINHAS EQUIPAS</div>{filtered.map(teamOption)}{!filtered.length&&<p className="pm45Note">Nenhuma equipa encontrada.</p>}</div>
      {!creating?<button type="button" className="pm45ScopeCreate" onClick={()=>setCreating(true)}><Plus size={16}/> Criar equipa</button>:<form className="pm45ScopeCreateForm" onSubmit={create}><label>Nome da nova equipa<input required minLength={3} maxLength={80} autoFocus placeholder="Ex.: VERTIS PRO" value={name} onChange={event=>setName(event.target.value)}/></label><div><button disabled={busy} type="submit"><Plus size={15}/> Criar</button><button type="button" onClick={()=>setCreating(false)} aria-label="Cancelar"><X size={15}/></button></div></form>}
     </div>}
    </div>
    <button type="button" title="Atualizar provas da equipa" aria-label="Atualizar provas da equipa" onClick={onRefresh} disabled={busy}><RefreshCw size={17}/></button>
    <button type="button" title="Calendário" aria-label="Calendário" onClick={onCalendar}><CalendarDays size={18}/></button>
    {selectedTeam&&<button type="button" className="pm38ManageTeam" onClick={onOpenSettings} aria-label="Gerir equipa"><Settings2 size={17}/><span>Gerir</span></button>}
   </div>
  </div>
  {nextRaceName&&<div className="pm38TeamNext"><Flag size={14}/><span>EM PREPARAÇÃO</span><strong>{nextRaceName}</strong></div>}
  {error&&<p className="pmTeamError" role="alert">{error}</p>}
 </section>
 return <section className="pm36TeamManager pm45TeamManager" aria-label="Gestão da equipa">
  {!selectedTeam?<div className="pm36TeamSection"><p>Escolhe primeiro uma equipa na página Provas. A gestão funciona sempre sobre a equipa ativa.</p></div>:<>
   <header className="pm45TeamIntro"><div className="pm45TeamTitle"><div className="pm45TeamAvatar">{logoUrl?<img src={logoUrl} alt=""/>:<Users size={26}/>}</div><div><span className="pm41Eyebrow">GERIR EQUIPA ATIVA</span><h2>{selectedTeam.name}</h2><p>{selectedTeam.description||'Organiza membros, identidade e permissões da equipa.'}</p></div></div><button className="pm45Refresh" type="button" onClick={onRefresh} disabled={busy}><RefreshCw size={16}/> Atualizar</button></header>
   <div className="pm45TeamStats"><span><b>{members.length}</b> membros</span><span><b>{members.filter(m=>['manager','owner'].includes(m.role)).length}</b> gestores e responsáveis</span><span><b>{raceCount}</b> provas</span></div>
   <nav className="pm45TeamTabs" aria-label="Secções da gestão de equipa">{([{id:'members',label:'Membros',icon:Users},{id:'identity',label:'Identidade',icon:Palette},{id:'access',label:'Acessos e convites',icon:Shield},{id:'activity',label:'Atividade',icon:History}] as const).map(item=><button type="button" key={item.id} aria-current={tab===item.id?'page':undefined} className={tab===item.id?'active':''} onClick={()=>setTab(item.id)}><item.icon size={16}/>{item.label}</button>)}</nav>
   {tab==='members'&&<section className="pm36TeamSection" aria-label="Membros da equipa"><div className="pm36SectionHeading"><div><span>MEMBROS</span><h3>Pessoas da equipa</h3></div><small>{members.length} membro(s)</small></div><ul className="pm45Members">{members.slice().sort((a,b)=>a.role==='owner'?-1:b.role==='owner'?1:a.role==='manager'?-1:b.role==='manager'?1:alias(a,pilots).localeCompare(alias(b,pilots))).map(member=><TeamMemberCard key={member.user_id} member={member} pilots={pilots} busy={busy} userId={userId} actorRole={actorRole} onUpdateMember={onUpdateMember} onTransferOwner={onTransferOwner}/>)}</ul><p className="pm45Note"><Info size={15}/> Cada membro tem nome real, username e uma alcunha específica desta equipa. Remover alguém não elimina a conta nem o histórico.</p></section>}
   {tab==='identity'&&<section className="pm36TeamSection" aria-label="Identidade da equipa"><div className="pm36SectionHeading"><div><span>IDENTIDADE</span><h3>Imagem e apresentação</h3></div></div><div className="pm36BrandRow"><div className="pm36LogoPreview">{logoUrl?<img src={logoUrl} alt={`Logo da equipa ${selectedTeam.name}`}/>:<Users size={27}/>}</div><div className="pm36BrandCopy"><strong>{selectedTeam.name}</strong><p>O logótipo identifica esta equipa no cockpit.</p>{canManage&&<div className="pm36BrandActions"><label className="pm36LogoButton"><ImagePlus size={16}/>{logoUrl?'Trocar logótipo':'Adicionar logótipo'}<input type="file" accept="image/*,.heic,.heif" disabled={busy} onChange={event=>{const file=event.target.files?.[0];if(file)void onUploadLogo(file);event.currentTarget.value=''}}/></label>{logoUrl&&<button type="button" className="pm36RemoveLogo" disabled={busy} onClick={()=>{if(window.confirm('Remover o logótipo da equipa para todos os membros?'))void onRemoveLogo()}}><Trash2 size={16}/> Remover</button>}</div>}</div></div>
    <form className="pm45IdentityForm" onSubmit={event=>{event.preventDefault();void onUpdateIdentity?.(identity)}}><label>Nome da equipa<input minLength={3} maxLength={80} disabled={!canManage||busy} value={identity.name} onChange={event=>setIdentity({...identity,name:event.target.value})}/></label><label>Sigla curta<input maxLength={12} disabled={!canManage||busy} value={identity.shortName} placeholder="Ex.: VPRO" onChange={event=>setIdentity({...identity,shortName:event.target.value.toUpperCase()})}/></label><label>Cor da equipa<input type="color" disabled={!canManage||busy} value={identity.color} onChange={event=>setIdentity({...identity,color:event.target.value})}/></label><label className="pm45Wide">Descrição<textarea rows={3} maxLength={300} disabled={!canManage||busy} value={identity.description} placeholder="O que define esta equipa?" onChange={event=>setIdentity({...identity,description:event.target.value})}/></label>{canManage&&<button disabled={busy} type="submit"><Check size={16}/> Guardar identidade</button>}</form></section>}
   {tab==='access'&&<section className="pm36TeamSection" aria-label="Acessos e convites"><div className="pm36SectionHeading"><div><span>PERMISSÕES</span><h3>Cargos e acessos</h3></div></div><div className="pm45Roles">{(Object.keys(roleNames) as TeamRole[]).map(r=><div key={r}><Shield size={16}/><strong>{roleNames[r]}</strong><span>{roleText[r]}</span></div>)}</div>{canManage&&<form onSubmit={add} className="pm36AddMember"><div><strong><UserPlus size={17}/> Adicionar conta existente</strong><p>O piloto precisa de ter criado e confirmado a conta Pitmaster. O cargo pode ser alterado depois.</p></div><div className="pm36AddFields"><label>Email<input type="email" required placeholder="piloto@exemplo.pt" value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Cargo<select aria-label="Cargo inicial" value={role} onChange={e=>setRole(e.target.value as TeamRole)}><option value="pilot">Piloto</option><option value="viewer">Consulta</option>{actorRole==='owner'&&<option value="manager">Gestor</option>}</select></label><button disabled={busy} type="submit"><UserPlus size={17}/> Adicionar</button></div></form>}<div className="pm45InviteHint"><Mail size={18}/><div><strong>Convidar uma nova pessoa para a Pitmaster</strong><p>O convite para criar uma conta é administrado separadamente. Depois de confirmar o email, adiciona-a à equipa aqui. Os limites de email do Supabase continuam aplicáveis.</p></div>{onOpenInvite&&<button type="button" onClick={onOpenInvite}>Abrir convites <ArrowRight size={15}/></button>}</div></section>}
   {tab==='activity'&&<section className="pm36TeamSection" aria-label="Histórico de alterações"><div className="pm36SectionHeading"><div><span>HISTÓRICO</span><h3>Atividade administrativa</h3></div></div>{!canManage?<p className="pm45Note">O histórico de gestão está disponível apenas para responsáveis e gestores.</p>:auditError?<p role="alert" className="pmTeamError">{auditError}</p>:audit.length?<ol className="pm45Audit">{audit.map(item=><li key={item.id}><History size={16}/><span><strong>{auditDescription(item,pilots,members)}</strong><small>{new Date(item.created_at).toLocaleString('pt-PT')}</small></span></li>)}</ol>:<p className="pm45Note">Ainda não existem alterações registadas nesta equipa. O histórico começa com as alterações efetuadas nesta versão.</p>}</section>}
  </>}
  {error&&<p className="pmTeamError" role="alert">{error}</p>}
 </section>
}
