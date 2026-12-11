import {useEffect,useMemo,useState} from 'react'
import {ArrowRight,ShieldCheck,Users,X} from 'lucide-react'
import {signedPilotAvatarUrl} from './avatar.ts'
import type {Team,TeamMembership,TeamPilot} from './team.ts'

type Props={team:Team;memberships:TeamMembership[];pilots:TeamPilot[];logoUrl:string|null;userId:string;onManage:()=>void;onOpenProfile:()=>void;onOpenMember?:(userId:string)=>void}
type Entry={id:string;name:string;username:string;role:string;avatar:string|null}
const roleNames:Record<string,string>={owner:'Responsável',manager:'Gestor',pilot:'Piloto',viewer:'Leitor'}

export function TeamLineup({team,memberships,pilots,logoUrl,userId,onManage,onOpenProfile,onOpenMember}:Props){
  const [images,setImages]=useState<Record<string,string>>({})
  const [showAll,setShowAll]=useState(false)
  const [focused,setFocused]=useState<string|null>(null)
  const [revision,setRevision]=useState(0)
  const members=useMemo<Entry[]>(()=>memberships.filter(m=>m.team_id===team.id).map(m=>{
    const user=pilots.find(p=>p.id===m.user_id)
    return {id:m.user_id,name:user?.display_name||'Membro da equipa',username:m.nickname?.trim()||user?.pilot_username||user?.display_name||'Piloto',avatar:user?.avatar_path||null,role:roleNames[m.role]||'Membro'}
  }).sort((a,b)=>a.id===userId?-1:b.id===userId?1:a.username.localeCompare(b.username)),[memberships,pilots,team.id,userId])
  const signature=members.map(member=>`${member.id}:${member.avatar||''}`).join('|')
  useEffect(()=>{
    const reload=()=>setRevision(old=>old+1)
    window.addEventListener('pitmaster:avatar-changed',reload)
    return ()=>window.removeEventListener('pitmaster:avatar-changed',reload)
  },[])
  useEffect(()=>{
    let live=true
    const load=()=>{
      void Promise.all(members.filter(member=>member.avatar).slice(0,40).map(async member=>{
        try{return [member.id,await signedPilotAvatarUrl(member.avatar)] as const}catch{return [member.id,null] as const}
      })).then(found=>{
        if(live)setImages(Object.fromEntries(found.filter((p):p is readonly [string,string]=>!!p[1])))
      })
    }
    load()
    const timer=window.setInterval(load,20*60*1000)
    return ()=>{live=false;window.clearInterval(timer)}
  },[signature,team.id,revision])
  const visible=showAll?members:members.slice(0,6)
  const selectedMember=members.find(member=>member.id===focused)
  return <section className="pm37Lineup" aria-labelledby="pm37-team-lineup-title">
    {logoUrl&&<div className="pm37LineupWatermark" aria-hidden="true"><img src={logoUrl} alt=""/></div>}
    <div className="pm37LineupContent">
      <div className="pm37LineupHeading">
        <div><span className="pm37Eyebrow"><Users size={14}/> A NOSSA EQUIPA</span><h2 id="pm37-team-lineup-title">{team.name}</h2><p>{members.length} {members.length===1?'membro':'membros'} · Identidade partilhada da equipa</p></div>
        <button type="button" className="pm37LineupManage" onClick={onManage}>Gerir equipa <ArrowRight size={16}/></button>
      </div>
      <div className="pm37LineupPeople" aria-label="Pilotos e membros da equipa">
        {visible.map(member=><button type="button" key={member.id} className="pm37LineupPerson" onClick={()=>onOpenMember?onOpenMember(member.id):member.id===userId?onOpenProfile():setFocused(member.id)} aria-label={`Ver perfil de ${member.username}`}>
          <span className="pm37LineupPortrait">{images[member.id]?<img src={images[member.id]} alt="" loading="lazy"/>:<span aria-hidden="true">{(member.name?.[0]||'?').toUpperCase()}</span>}</span>
          <strong>{member.username}</strong><small>{member.role}</small>
        </button>)}
        {!showAll&&members.length>6&&<button type="button" className="pm37LineupMore" onClick={()=>setShowAll(true)} aria-label={`Ver mais ${members.length-6} membros`}><strong>+{members.length-6}</strong><small>Ver todos</small></button>}
        {showAll&&members.length>6&&<button type="button" className="pm37LineupMore" onClick={()=>setShowAll(false)}><X size={18}/><small>Recolher</small></button>}
      </div>
      {members.length===0&&<div className="pm37LineupEmpty">Ainda não existem membros associados a esta equipa.</div>}
      {selectedMember&&<div className="pm37LineupDetail" role="dialog" aria-label={`Perfil de ${selectedMember.username}`}>
        <span className="pm37LineupPortrait">{images[selectedMember.id]?<img src={images[selectedMember.id]} alt=""/>:(selectedMember.name?.[0]||'?').toUpperCase()}</span>
        <div><strong>{selectedMember.name}</strong><span>{selectedMember.username} · {selectedMember.role}</span><small><ShieldCheck size={13}/> Membro da {team.name}</small></div>
        <button type="button" aria-label="Fechar perfil" onClick={()=>setFocused(null)}><X size={18}/></button>
      </div>}
    </div>
  </section>
}
