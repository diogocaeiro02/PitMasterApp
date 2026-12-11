import {useEffect,useState,type FormEvent,type ReactNode} from 'react'
import {ArrowRight,CheckCircle2,Cloud,Flag,KeyRound,LockKeyhole,LogIn,LogOut,Mail,ShieldCheck,UserPlus,UserRound,Settings2,X,Camera,Trash2,ChevronDown} from 'lucide-react'
import {authFromRedirect,cloudConfig,refreshCloudSession,sendLoginLink,signInWithPassword,storeCloudSession,verifyEmailCode,
  type CloudSession} from './room.ts'
import {changeAccountPassword,fetchAccount,fetchIsAdmin,fetchProfile,inviteUserEmail,saveProfile,savePilotProfile,type Account,type AccountProfile} from './account.ts'
import {pilotUsername} from './pilotUsername.ts'
import {AdminDirectory} from './AdminDirectory.tsx'
import {uploadPilotAvatar,removePilotAvatar,signedPilotAvatarUrl,pilotAvatarPath} from './avatar.ts'
import {activateWorkspace,deactivateWorkspace} from './workspaceScope.ts'
import {exportAllArchivedSessions,restoreArchivedSessions,setArchiveAccount} from '../sessionArchive.ts'

const env=(import.meta as ImportMeta&{env?:Record<string,string|undefined>}).env??{}
const config=cloudConfig(env)

type AuthState={user:Account;profile:AccountProfile;session:CloudSession;isAdmin:boolean}
export function AuthShell({children}: {children:(openProfile:()=>void,displayName:string,userId:string,profileOpen:boolean,closeProfile:()=>void,avatarUrl:string|null,isAdmin:boolean)=>ReactNode}){
  const [status,setStatus]=useState<'loading'|'guest'|'ready'|'config'>('loading')
  const [identity,setIdentity]=useState<AuthState|null>(null)
  const [mode,setMode]=useState<'login'|'magic'>('login')
  const [email,setEmail]=useState('')
  const [password,setPassword]=useState('')
  const [code,setCode]=useState('')
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const [profileOpen,setProfileOpen]=useState(false)
  const [firstName,setFirstName]=useState('')
  const [lastName,setLastName]=useState('')
  const [inviteEmail,setInviteEmail]=useState('')
  const [inviteFirstName,setInviteFirstName]=useState('')
  const [inviteLastName,setInviteLastName]=useState('')
  const [newPassword,setNewPassword]=useState('')
  const [avatarUrl,setAvatarUrl]=useState<string|null>(null)
  const [avatarBusy,setAvatarBusy]=useState(false)
  const [avatarRevision,setAvatarRevision]=useState(0)
  const [inviteMessage,setInviteMessage]=useState('')
  const [inviteRevision,setInviteRevision]=useState(0)
  const [passwordMessage,setPasswordMessage]=useState('')

  async function enter(session:CloudSession){
    if(!config)throw new Error('Supabase não configurado.')
    // Verificação remota, não apenas leitura do token local.
    const user=await fetchAccount(config,session)
    let profile=await fetchProfile(config,session,user.id)
    if(!profile)profile=user.firstName&&user.lastName?await savePilotProfile(config,session,user.id,user.firstName,user.lastName):await saveProfile(config,session,user.id,user.email.split('@')[0].slice(0,60).padEnd(2,'_'))
    const isAdmin=await fetchIsAdmin(config,session,user.id)
    const original=activateWorkspace(localStorage,user.id)
    // Os arquivos pré-login são atribuídos apenas ao primeiro utilizador deste navegador.
    if(original){
      try{
        const archives=await exportAllArchivedSessions()
        setArchiveAccount(user.id)
        if(archives.length)await restoreArchivedSessions(archives)
      }catch{setArchiveAccount(user.id)}
    }else setArchiveAccount(user.id)
    setFirstName(profile.first_name??'')
    setLastName(profile.last_name??'')
    const missingPilotName=!profile.first_name||!profile.last_name
    if(missingPilotName)setProfileOpen(true)
    setIdentity({user,profile,session,isAdmin});setStatus('ready');setMessage(missingPilotName?'Preenche o teu nome e apelido para ativar o username de piloto.':'')
  }
  useEffect(()=>{
    let cancelled=false
    async function boot(){
      if(!config){setStatus('config');return}
      try{
        const fromInvitation=new URLSearchParams(location.hash.replace(/^#/,'')).get('type')==='invite'
        if(authFromRedirect(location.hash,sessionStorage)){
          history.replaceState(null,'',location.pathname+location.search)
          if(fromInvitation){setProfileOpen(true);setPasswordMessage('Convite aceite. Define uma palavra-passe para os próximos acessos.')}
        }
        const active=await refreshCloudSession(config,sessionStorage)
        if(!cancelled&&active)await enter(active)
        else if(!cancelled)setStatus('guest')
      }catch(err){
        if(!cancelled){storeCloudSession(sessionStorage,null);setMessage(err instanceof Error?err.message:'Erro de autenticação.');setStatus('guest')}
      }
    }
    void boot()
    return ()=>{cancelled=true}
  },[])
  useEffect(()=>{
    let mounted=true
    const path=identity?.profile.avatar_path||null
    setAvatarUrl(null)
    if(path)void signedPilotAvatarUrl(path).then(url=>{if(mounted)setAvatarUrl(url)}).catch(()=>{})
    const timer=window.setInterval(()=>{if(path)void signedPilotAvatarUrl(path).then(url=>{if(mounted)setAvatarUrl(url)}).catch(()=>{})},25*60*1000)
    return ()=>{mounted=false;window.clearInterval(timer)}
  },[identity?.user.id,identity?.profile.avatar_path,avatarRevision])
  async function changeAvatar(file:File){
    if(!identity)return
    setAvatarBusy(true);setMessage('')
    try{
      await uploadPilotAvatar(identity.user.id,file)
      setIdentity(old=>old?{...old,profile:{...old.profile,avatar_path:pilotAvatarPath(old.user.id)}}:old)
      setAvatarRevision(v=>v+1)
      window.dispatchEvent(new Event('pitmaster:avatar-changed'))
      setMessage('Fotografia de perfil atualizada.')
    }catch(error){setMessage(error instanceof Error?error.message:'Erro ao guardar fotografia.')}
    finally{setAvatarBusy(false)}
  }
  async function clearAvatar(){
    if(!identity)return
    setAvatarBusy(true);setMessage('')
    try{
      await removePilotAvatar(identity.user.id)
      setIdentity(old=>old?{...old,profile:{...old.profile,avatar_path:null}}:old)
      setAvatarUrl(null)
      setAvatarRevision(v=>v+1)
      window.dispatchEvent(new Event('pitmaster:avatar-changed'))
      setMessage('Fotografia removida.')
    }catch(error){setMessage(error instanceof Error?error.message:'Erro ao remover fotografia.')}
    finally{setAvatarBusy(false)}
  }
  async function submit(event:FormEvent){
    event.preventDefault()
    if(!config)return
    setBusy(true);setMessage('')
    try{
      if(mode==='magic'){
        await sendLoginLink(config,email,location.origin+location.pathname)
        setMessage('Enviámos um link ou código para o teu email.')
      }else await enter(await signInWithPassword(config,email,password,sessionStorage))
    }catch(error){setMessage(error instanceof Error?error.message:'Não foi possível autenticar.')}
    finally{setBusy(false)}
  }
  async function confirmCode(){
    if(!config)return
    setBusy(true);setMessage('')
    try{await enter(await verifyEmailCode(config,email,code,sessionStorage))}
    catch(err){setMessage(err instanceof Error?err.message:'Código inválido.')}
    finally{setBusy(false)}
  }
  async function updateName(event:FormEvent){
    event.preventDefault()
    if(!identity||!config)return
    setBusy(true);setMessage('')
    try{
      const refreshed=await refreshCloudSession(config,sessionStorage)
      if(!refreshed)throw new Error('A tua sessão terminou. Volta a entrar.')
      const profile=await savePilotProfile(config,refreshed,identity.user.id,firstName,lastName)
      setIdentity(old=>old?{...old,profile,session:refreshed}:old)
      setMessage('Perfil atualizado.')
    }catch(err){setMessage(err instanceof Error?err.message:'Erro ao guardar o perfil.')}
    finally{setBusy(false)}
  }
  async function sendInvitation(event:FormEvent){
    event.preventDefault()
    if(!identity?.isAdmin||!config)return
    setBusy(true);setInviteMessage('')
    try{
      const refreshed=await refreshCloudSession(config,sessionStorage)
      if(!refreshed)throw new Error('A tua sessão terminou. Entra novamente.')
      await inviteUserEmail(config,refreshed,inviteEmail,inviteFirstName,inviteLastName)
      setIdentity(old=>old?{...old,session:refreshed}:old)
      setInviteEmail('')
      setInviteFirstName('')
      setInviteLastName('')
      setInviteMessage('Convite solicitado com sucesso. Confirma a entrega junto do destinatário.')
      setInviteRevision(v=>v+1)
    }catch(error){setInviteMessage(error instanceof Error?error.message:'Não foi possível enviar o convite.')}
    finally{setBusy(false)}
  }
  async function changePassword(event:FormEvent){
    event.preventDefault()
    if(!identity||!config)return
    setBusy(true);setPasswordMessage('')
    try{
      const refreshed=await refreshCloudSession(config,sessionStorage)
      if(!refreshed)throw new Error('A tua sessão terminou. Entra novamente.')
      await changeAccountPassword(config,refreshed,newPassword)
      setNewPassword('')
      setPasswordMessage('Palavra-passe definida com sucesso.')
    }catch(error){setPasswordMessage(error instanceof Error?error.message:'Não foi possível definir a palavra-passe.')}
    finally{setBusy(false)}
  }
  function logOut(){
    // Guarda e remove os dados da conta do espaço de trabalho antes de desmontar o App.
    try{deactivateWorkspace(localStorage)}catch(err){setMessage(err instanceof Error?err.message:'Não foi possível guardar os dados locais.');return}
    setArchiveAccount(null)
    storeCloudSession(sessionStorage,null)
    for(let i=sessionStorage.length-1;i>=0;i--){const key=sessionStorage.key(i);if(key?.startsWith('pitmaster-cloud-room-v2-'))sessionStorage.removeItem(key)}
    setIdentity(null);setProfileOpen(false);setStatus('guest');setPassword('');setMessage('Sessão terminada.')
  }
  if(status==='loading')return <main className="authScreen"><div className="authCard" role="status"><div className="authLogo"><Flag size={24}/> PITMASTER<span>.</span></div><p>A validar a tua sessão…</p></div></main>
  if(status==='config')return <main className="authScreen"><div className="authCard"><div className="authLogo"><Flag size={24}/> PITMASTER<span>.</span></div><h1>Configuração necessária</h1><p>Adiciona VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY na Vercel. O acesso à Pitmaster requer conta.</p></div></main>
  if(status!=='ready'||!identity)return <main className="authScreen">
    <div className="authCard">
      <div className="authLogo"><span className="authLogoIcon"><Flag size={25}/></span> PITMASTER<span>.</span></div>
      <div className="authEyebrow"><ShieldCheck size={16}/> ACESSO PRIVADO</div>
      <h1>{mode==='magic'?'Entrar por email':'Bem-vindo à Pitmaster'}</h1>
      <p className="authIntro">Acesso reservado a utilizadores convidados pelo administrador da Pitmaster.</p>

      <form className="authForm" onSubmit={submit}>
        <label>Email<input type="email" autoComplete="email" required value={email} onChange={event=>setEmail(event.target.value)} placeholder="nome@exemplo.pt"/></label>
        {mode!=='magic'&&<label>Palavra-passe<input type="password" autoComplete="current-password" minLength={8} required value={password} onChange={event=>setPassword(event.target.value)} placeholder="Pelo menos 8 caracteres"/></label>}
        <button className="authSubmit" disabled={busy} type="submit">{busy?'A verificar…':mode==='login'?'Iniciar sessão':'Enviar link de acesso'} <ArrowRight size={18}/></button>
      </form>
      {mode==='magic'&&<div className="authCode"><label>Código recebido por email<input inputMode="numeric" autoComplete="one-time-code" value={code} onChange={event=>setCode(event.target.value)} placeholder="Código de 6 dígitos"/></label><button disabled={busy||!code} onClick={()=>void confirmCode()}>Confirmar código</button></div>}
      <button className="authAlternative" onClick={()=>{setMode(mode==='magic'?'login':'magic');setMessage('')}}>{mode==='magic'?<LogIn size={16}/>:<Mail size={16}/>} {mode==='magic'?'Entrar com palavra-passe':'Entrar com link ou código por email'}</button>
      {message&&<p className="authMessage" role="status">{message}</p>}
      <div className="authPrivacy"><LockKeyhole size={15}/> Não é possível criar contas livremente. Se precisas de acesso, solicita um convite ao administrador.</div>
    </div>
  </main>
  return <>
    {children(()=>{setProfileOpen(true);setMessage('');setInviteMessage('')},identity.profile.pilot_username||identity.profile.display_name,identity.user.id,profileOpen,()=>setProfileOpen(false),avatarUrl,identity.isAdmin)}
    {profileOpen&&<div className="authModalBackdrop" onMouseDown={event=>{if(event.target===event.currentTarget)setProfileOpen(false)}}>
      <section className="authProfile" role="dialog" aria-modal="true" aria-label="O meu perfil">
        <div className="authProfileHeader"><div><span className="authEyebrow"><UserRound size={15}/> A MINHA CONTA</span><h2>Perfil de utilizador</h2></div><button className="authClose" onClick={()=>setProfileOpen(false)} aria-label="Fechar perfil"><X size={21}/></button></div>
        <div className="pm37ProfileIdentity">
          <div className="authAvatar pm37Avatar">{avatarUrl?<img src={avatarUrl} alt="A tua fotografia de perfil"/>:(identity.profile.first_name||identity.profile.display_name).slice(0,1).toUpperCase()}</div>
          <div className="pm37ProfileIdentityInfo">
            <p className="authPilotTag"><strong>{identity.profile.pilot_username||'USERNAME POR DEFINIR'}</strong><span>Identificador de piloto</span></p>
            <div className="authRole"><ShieldCheck size={16}/> {identity.isAdmin?'Administrador da Pitmaster':'Utilizador convidado'}</div>
            <div className="pm37PhotoActions">
              <label className="pm37PhotoUpload"><Camera size={16}/> {avatarBusy?'A guardar fotografia…':avatarUrl?'Trocar fotografia':'Adicionar fotografia'}<input type="file" accept="image/*,.heic,.heif" disabled={avatarBusy} onChange={event=>{const file=event.target.files?.[0];event.target.value='';if(file)void changeAvatar(file)}}/></label>
              {identity.profile.avatar_path&&<button type="button" disabled={avatarBusy} onClick={()=>void clearAvatar()}><Trash2 size={15}/> Remover</button>}
            </div>
            <small className="pm37PhotoHint">Visível aos membros das tuas equipas. JPG, PNG ou HEIC · até 8 MB.</small>
          </div>
        </div>
        <form className="authForm pm37ProfileForm" onSubmit={updateName}>
          <div className="authNameFields">
            <label>First Name · Nome<input value={firstName} onChange={event=>setFirstName(event.target.value)} minLength={1} maxLength={40} autoComplete="given-name" placeholder="Ex.: Diogo" required/></label>
            <label>Surname · Apelido<input value={lastName} onChange={event=>setLastName(event.target.value)} minLength={1} maxLength={60} autoComplete="family-name" placeholder="Ex.: Caeiro" required/></label>
          </div>
          <div className="authUsernamePreview"><span>USER DE PILOTO</span><strong>{pilotUsername(firstName,lastName)||'—'}</strong><small>Gerado automaticamente. Se existir outro piloto com este user, será acrescentado um número.</small></div>
          <label>Email<input value={identity.user.email} readOnly/></label>
          <button className="authSubmit" type="submit" disabled={busy}><CheckCircle2 size={17}/> {busy?'A guardar…':'Guardar perfil'}</button>
        </form>
        <div className="pm37ProfileTwoColumns"><section className="authTeams" aria-label="Gestão de equipas">
          <div id="pitmaster-profile-teams-entry" />
        </section>
        <section className="authGeneral" aria-label="Definições gerais da aplicação">
          <details className="pm37ProfileDisclosure"><summary><Settings2 size={19}/><span>Definições da aplicação<small>Som, aspeto e backups</small></span><ChevronDown size={18}/></summary>
            <p>Preferências deste dispositivo. A configuração da prova e do Live Timing permanece dentro de cada corrida.</p>
            <div id="pitmaster-profile-settings" />
          </details>
        </section></div>
        <div className="pm37ProfileAccountBottom">{identity.isAdmin&&<details className="pm37ProfileDisclosure pm37AccountDisclosure"><summary><UserPlus size={19}/><span>Contas e convites<small>Gestão administrativa</small></span><ChevronDown size={18}/></summary><section className="authInvite" aria-label="Administração de convites">
          <h3><UserPlus size={19}/> Convidar utilizador</h3>
          <p>Envia um convite pessoal para permitir o acesso à Pitmaster. Apenas o administrador pode criar novas contas.</p>
          <form onSubmit={sendInvitation} className="authForm">
            <div className="authNameFields">
              <label>First Name · Nome<input required minLength={1} maxLength={40} autoComplete="off" placeholder="Ex.: Diogo" value={inviteFirstName} onChange={event=>setInviteFirstName(event.target.value)}/></label>
              <label>Surname · Apelido<input required minLength={1} maxLength={60} autoComplete="off" placeholder="Ex.: Caeiro" value={inviteLastName} onChange={event=>setInviteLastName(event.target.value)}/></label>
            </div>
            <label>Email do convidado<input type="email" autoComplete="off" required maxLength={254} value={inviteEmail} placeholder="piloto@exemplo.pt" onChange={event=>setInviteEmail(event.target.value)}/></label>
            <p className="authInvitePreview">Username previsto: <strong>{pilotUsername(inviteFirstName,inviteLastName)||'—'}</strong></p>
            <button type="submit" className="authSubmit" disabled={busy||!inviteEmail.trim()||!pilotUsername(inviteFirstName,inviteLastName)}><Mail size={17}/> {busy?'A enviar…':'Enviar convite'}</button>
          </form>
          {inviteMessage&&<p role="status" className="authMessage">{inviteMessage}</p>}
          {config&&<AdminDirectory config={config} session={identity.session} revision={inviteRevision}/>}
        </section></details>}
        <details className="pm37ProfileDisclosure pm37AccountDisclosure"><summary><KeyRound size={19}/><span>Segurança da conta<small>Alterar palavra-passe</small></span><ChevronDown size={18}/></summary><section className="authPassword" aria-label="Segurança da conta">
          <h3><KeyRound size={19}/> Palavra-passe</h3>
          <p>Define ou altera a tua palavra-passe. Se acabaste de aceitar um convite, faz este passo antes de sair.</p>
          <form onSubmit={changePassword} className="authForm">
            <label>Nova palavra-passe<input type="password" autoComplete="new-password" required minLength={10} value={newPassword} onChange={event=>setNewPassword(event.target.value)} placeholder="Pelo menos 10 caracteres"/></label>
            <button type="submit" className="authSecondarySubmit" disabled={busy||newPassword.length<10}>Guardar palavra-passe</button>
          </form>
          {passwordMessage&&<p role="status" className="authMessage">{passwordMessage}</p>}
        </section></details>
        </div><div className="authFuture"><Cloud size={18}/><span>As provas partilhadas utilizam salas privadas. As contas de piloto já podem ser associadas durante a preparação de uma prova. As estatísticas individuais registadas podem ser consultadas em Pilotos.</span></div>
        {message&&<p className="authMessage" role="status">{message}</p>}
        <button className="authLogout" type="button" onClick={logOut}><LogOut size={18}/> Terminar sessão</button>
      </section>
    </div>}
  </>
}
