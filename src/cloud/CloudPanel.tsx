import {useEffect,useRef,useState} from 'react'
import {Cloud,LogIn,RefreshCcw,ShieldAlert} from 'lucide-react'
import {authFromRedirect,cloudConfig,createRoom,getRoomState,inviteCode,joinRoom,makeSecret,parseInvite,
  readCloudSession,readRoomLink,refreshCloudSession,saveRoomState,sendLoginLink,signInWithPassword,signUpWithPassword,storeCloudSession,storeRoomLink,verifyEmailCode,
  type CloudSession} from './room'
import {validSharedSnapshot,type SharedSnapshot} from './snapshot'

type Props={raceId:string;raceName:string;sessionId:string;value:SharedSnapshot;onApply:(v:SharedSnapshot)=>void;disabled:boolean}
const env=(import.meta as ImportMeta&{env?:Record<string,string|undefined>}).env??{}
const config=cloudConfig(env)

export function CloudPanel({raceId,raceName,sessionId,value,onApply,disabled}:Props){
  const [auth,setAuth]=useState<CloudSession|null>(()=>config?readCloudSession(sessionStorage):null)
  const [email,setEmail]=useState('')
  const [password,setPassword]=useState('')
  const [authMode,setAuthMode]=useState<'login'|'register'|'magic'>('login')
  const [emailCode,setEmailCode]=useState('')
  const [invitation,setInvitation]=useState('')
  const [active,setActive]=useState<{roomId:string;sessionId:string;secret:string}|null>(null)
  const [version,setVersion]=useState(0)
  const [state,setState]=useState<'local'|'ready'|'syncing'|'conflict'|'error'>('local')
  const [message,setMessage]=useState('')
  const [auto,setAuto]=useState(false)
  const [lastSync,setLastSync]=useState<string|null>(null)
  const busy=useRef(false)
  const current=useRef(value)
  const applyRef=useRef(onApply)
  const accepted=useRef<string|null>(null)
  const pendingApply=useRef<string|null>(null)
  const versionRef=useRef(0)
  useEffect(()=>{
    current.current=value
    if(pendingApply.current!==null&&JSON.stringify(value)===pendingApply.current){
      pendingApply.current=null
      setState('syncing')
      setAuto(true)
      setLastSync(new Date().toLocaleTimeString('pt-PT'))
    }
  },[value])
  useEffect(()=>{applyRef.current=onApply},[onApply])
  useEffect(()=>{versionRef.current=version},[version])
  useEffect(()=>{
    if(!config)return
    if(authFromRedirect(location.hash,sessionStorage)){
      setAuth(readCloudSession(sessionStorage))
      window.history.replaceState(null,'',location.pathname+location.search)
      setMessage('Conta confirmada. Podes criar ou entrar numa sala.')
    }
  },[])
  useEffect(()=>{
    if(!config||!auth||active||busy.current)return
    const saved=readRoomLink(sessionStorage,raceId,sessionId)
    if(!saved)return
    void run(async()=>{
      await openRoom(saved.roomId,saved.secret,saved.sessionId)
      setMessage('Sala recuperada. Escolhe receber ou publicar antes de continuar.')
    })
  },[auth,raceId,sessionId])
  const setVersionBoth=(v:number)=>{versionRef.current=v;setVersion(v)}
  async function session():Promise<CloudSession>{
    if(!config)throw new Error('Configura a cloud primeiro.')
    const next=await refreshCloudSession(config,sessionStorage)
    if(!next)throw new Error('Inicia sessão para sincronizar.')
    setAuth(next)
    return next
  }
  async function run(task:()=>Promise<void>){
    if(busy.current)return
    busy.current=true
    try{setMessage('');await task()}catch(err){setState('error');setMessage(err instanceof Error?err.message:'Falha de comunicação.')}
    finally{busy.current=false}
  }
  async function signIn(){
    await run(async()=>{
      if(!config)return
      await sendLoginLink(config,email,location.origin+location.pathname)
      setMessage('Enviámos um link para o teu email. Abre-o neste navegador.')
    })
  }
  async function passwordAuth(){
    await run(async()=>{
      if(!config)return
      if(authMode==='register'){
        const created=await signUpWithPassword(config,email,password,location.origin+location.pathname,sessionStorage)
        if(created){setAuth(created);setMessage('Conta criada e sessão iniciada.')}
        else setMessage('Conta registada. Confirma o email recebido e depois inicia sessão.')
      }else{
        const session=await signInWithPassword(config,email,password,sessionStorage)
        setAuth(session)
        setMessage('Sessão iniciada com sucesso.')
      }
      setPassword('')
    })
  }
  async function openRoom(roomId:string,secret:string,remoteSessionId:string){
    if(!config)return
    const token=await session()
    await joinRoom(config,token,roomId,secret)
    const currentState=await getRoomState(config,token,roomId,remoteSessionId)
    setActive({roomId,secret,sessionId:remoteSessionId});
    setVersionBoth(currentState?.version??0)
    setState('ready');setAuto(false);accepted.current=null;pendingApply.current=null
    storeRoomLink(sessionStorage,raceId,sessionId,{roomId,secret,sessionId:remoteSessionId})
    setMessage(currentState?'Sala encontrada. Escolhe carregar ou publicar esta sessão antes de ativar a sincronização.':'Sala vazia. Publica os dados locais para começar.')
  }
  async function newRoom(){
    await run(async()=>{
      if(!config)return
      const token=await session(),secret=makeSecret()
      const roomId=await createRoom(config,token,raceName||raceId,secret)
      await openRoom(roomId,secret,sessionId)
      setInvitation(inviteCode(roomId,secret,sessionId))
    })
  }
  async function connect(){
    await run(async()=>{
      const parsed=parseInvite(invitation)
      if(!parsed)throw new Error('Convite inválido. Cola o código completo.')
      if(parsed.sessionId!==sessionId && !window.confirm('O convite pertence a outra sessão. Aplicar os dados à sessão que tens aberta?'))return
      await openRoom(parsed.roomId,parsed.secret,parsed.sessionId)
    })
  }
  async function pull(){
    await run(async()=>{
      if(!active||!config)return
      const token=await session()
      const loaded=await getRoomState(config,token,active.roomId,active.sessionId)
      if(!loaded||!validSharedSnapshot(loaded.payload))throw new Error('A sala ainda não tem dados válidos. Publica primeiro a sessão.')
      if(!window.confirm('Substituir os registos operacionais locais pelos dados da cloud? Exporta antes um backup se precisares dos dados atuais.'))return
      const payload=JSON.stringify(loaded.payload)
      accepted.current=payload
      setVersionBoth(loaded.version)
      if(JSON.stringify(current.current)!==payload){
        pendingApply.current=payload
        setAuto(false)
        applyRef.current(loaded.payload)
        setState('ready')
        setMessage('A aplicar dados da sala. A sincronização ativa-se após a atualização local.')
      }else{
        setAuto(true);setState('syncing');setMessage('Dados recebidos. Sincronização automática ativa.')
      }
    })
  }
  async function push(allowOverride:boolean){
    await run(async()=>{
      if(!active||!config)return
      const token=await session()
      const recent=await getRoomState(config,token,active.roomId,active.sessionId)
      if(recent && (!allowOverride||!window.confirm('Substituir o estado partilhado pelos dados deste dispositivo? As alterações remotas podem ser perdidas.'))){
        setVersionBoth(recent.version);setMessage('A sala já contém dados. Recebe primeiro as alterações ou confirma a substituição.');return
      }
      const result=await saveRoomState(config,token,active.roomId,active.sessionId,recent?.version??0,crypto.randomUUID(),current.current)
      if(result.conflict){setState('conflict');setMessage('Conflito com outro dispositivo. Compara os dados antes de continuar.');return}
      setVersionBoth(result.version);accepted.current=JSON.stringify(current.current)
      setLastSync(new Date().toLocaleTimeString('pt-PT'))
      setAuto(true);setState('syncing');setMessage('Sessão publicada. Sincronização automática ativa.')
    })
  }
  useEffect(()=>{
    if(!auto||!active||!config||disabled)return
    let cancelled=false
    const poll=async()=>{
      if(busy.current||cancelled)return
      busy.current=true
      try{
        const token=await refreshCloudSession(config,sessionStorage)
        if(!token)throw new Error('Sessão cloud expirada. Faz novamente login.')
        const local=JSON.stringify(current.current)
        const previous=accepted.current
        if(previous===null)return
        const remoteState=await getRoomState(config,token,active.roomId,active.sessionId)
        if(cancelled)return
        if(remoteState && remoteState.version>versionRef.current){
          setVersionBoth(remoteState.version)
          if(local!==previous){setState('conflict');setAuto(false);setMessage('Conflito: existem alterações locais e remotas. Nada foi substituído.');return}
          if(!validSharedSnapshot(remoteState.payload))throw new Error('Os dados remotos são incompatíveis.')
          const payload=JSON.stringify(remoteState.payload)
          accepted.current=payload
          pendingApply.current=payload
          applyRef.current(remoteState.payload)
          setState('syncing');return
        }
        if(local!==previous){
          const result=await saveRoomState(config,token,active.roomId,active.sessionId,versionRef.current,crypto.randomUUID(),current.current)
          if(cancelled)return
          if(result.conflict){setState('conflict');setAuto(false);setMessage('Conflito entre dispositivos. Nenhum dado foi substituído.');return}
          setVersionBoth(result.version);accepted.current=local
        }
        setLastSync(new Date().toLocaleTimeString('pt-PT'))
        setMessage('')
        setState('syncing')
      }catch(err){if(!cancelled){
        setState('error')
        setMessage('Ligação interrompida. A tentar restabelecer: '+(err instanceof Error?err.message:'Erro de rede.'))
      }}
      finally{busy.current=false}
    }
    void poll()
    const id=window.setInterval(()=>{void poll()},2500)
    return ()=>{cancelled=true;window.clearInterval(id)}
  },[auto,active,disabled])
  return <details className="cloud26"><summary><Cloud size={16}/> {state==='syncing'?'CLOUD ATIVA':state==='conflict'?'CONFLITO CLOUD':state==='error'?'CLOUD INDISPONÍVEL':'Sincronização'} </summary>
    <div className="cloud26Panel">
      <h3>Sincronização da equipa</h3>
      <p>Partilha pilotos, pits, estratégia e penalizações. A cronometragem e os arquivos continuam locais.</p>
      {disabled?<p className="cloud26Warning">Fecha o simulador para sincronizar dados reais.</p>:!config?<p className="cloud26Warning">Cloud desativada. Configura o Supabase e as variáveis de ambiente na Vercel.</p>:!auth?<>
        <div className="cloudAuthModes" role="group" aria-label="Modo de autenticação">
          <button type="button" aria-pressed={authMode==='login'} onClick={()=>setAuthMode('login')}>Entrar</button>
          <button type="button" aria-pressed={authMode==='register'} onClick={()=>setAuthMode('register')}>Criar conta</button>
          <button type="button" aria-pressed={authMode==='magic'} onClick={()=>setAuthMode('magic')}>Link por email</button>
        </div>
        <label>Email da conta<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="email@exemplo.pt"/></label>
        {authMode==='magic'?<>
          <button type="button" onClick={()=>void signIn()}><LogIn size={15}/> Receber link ou código</button>
          <label>Código recebido (se aplicável)<input inputMode="numeric" autoComplete="one-time-code" value={emailCode} onChange={e=>setEmailCode(e.target.value)} placeholder="6 dígitos"/></label>
          <button type="button" onClick={()=>void run(async()=>{if(config)setAuth(await verifyEmailCode(config,email,emailCode,sessionStorage))})}>Confirmar código</button>
        </>:<>
          <label>Palavra-passe<input type="password" autoComplete={authMode==='register'?'new-password':'current-password'} minLength={8} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Pelo menos 8 caracteres"/></label>
          <button type="button" onClick={()=>void passwordAuth()}><LogIn size={15}/>{authMode==='register'?' Criar conta':' Iniciar sessão'}</button>
          {authMode==='login'&&<p className="cloud26Hint">Esqueceste-te da palavra-passe? Usa o link por email para entrar.</p>}
        </>}
      </>:<>
        <p>Conta ligada. Cada sessão tem o seu convite próprio.</p>
        {!active?<><button type="button" onClick={()=>void newRoom()}>Criar sala desta sessão</button>
          <label>Convite recebido<input value={invitation} onChange={e=>setInvitation(e.target.value)} placeholder="Código completo da sala"/></label>
          <button type="button" onClick={()=>void connect()}>Entrar na sala</button></>:<>
          <p>Ligação: {auto?'automática (2,5 s)':'em pausa'} · Versão {version}{lastSync?' · Última confirmação '+lastSync:''}</p>
          {!auto && accepted.current!==null && state==='error' && <button type="button" onClick={()=>{setState('syncing');setAuto(true);setMessage('A sincronização foi retomada.')}}>Tentar novamente</button>}
          <label>Convite para outros dispositivos<input readOnly value={inviteCode(active.roomId,active.secret,active.sessionId)} onFocus={e=>e.target.select()}/></label>
          <button type="button" onClick={()=>void navigator.clipboard.writeText(inviteCode(active.roomId,active.secret,active.sessionId))}>Copiar convite</button>
          <div className="cloud26Actions"><button type="button" onClick={()=>void pull()}><RefreshCcw size={15}/> Receber dados</button>
            <button type="button" onClick={()=>void push(true)}>Publicar estado local</button></div>
          {state==='conflict'&&<p className="cloud26Warning"><ShieldAlert size={16}/> Conflito detetado. Faz backup antes de substituir dados.</p>}
          <button type="button" onClick={()=>{setAuto(false);setActive(null);setState('local');accepted.current=null;pendingApply.current=null;storeRoomLink(sessionStorage,raceId,sessionId,null)}}>Desligar sala</button>
        </>}
        <button type="button" onClick={()=>{storeCloudSession(sessionStorage,null);storeRoomLink(sessionStorage,raceId,sessionId,null);setAuth(null);setAuto(false);setActive(null)}}>Terminar sessão da conta</button>
      </>}
      {message&&<p role="status" className="cloud26Message">{message}</p>}
      <p className="cloud26Hint">Sincronização por consulta a cada 2,5 segundos, não por WebSocket. Alterações simultâneas bloqueiam a publicação até serem reconciliadas. O Live Timing continua local.</p>
    </div>
  </details>
}
