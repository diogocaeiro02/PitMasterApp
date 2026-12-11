import {useState} from 'react'
import {CheckCircle2,Clock3,Mail,RefreshCw,ShieldCheck,Users} from 'lucide-react'
import {fetchAdminAccounts,type AdminAccount} from './account.ts'
import {refreshCloudSession,type CloudConfig} from './room.ts'

type Props={config:CloudConfig;revision:number}
export function AdminDirectory({config,revision}:Props){
  const [accounts,setAccounts]=useState<AdminAccount[]>([])
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [loadedRevision,setLoadedRevision]=useState<number|null>(null)
  const [truncated,setTruncated]=useState(false)
  const [query,setQuery]=useState('')
  const filtered=accounts.filter(a=>[a.email,a.first_name,a.last_name].join(' ').toLocaleLowerCase('pt-PT').includes(query.trim().toLocaleLowerCase('pt-PT')))
  async function load(){
    setBusy(true);setError('')
    try{const fresh=await refreshCloudSession(config,sessionStorage);if(!fresh)throw new Error('A tua sessão terminou. Volta a entrar.');const response=await fetchAdminAccounts(config,fresh);setAccounts(response.users);setTruncated(response.truncated);setLoadedRevision(revision)}
    catch(e){setError(e instanceof Error?e.message:'Falha ao carregar o diretório.')}
    finally{setBusy(false)}
  }
  return <section className="pm43AdminDirectory" aria-labelledby="pm43-directory-title">
    <div className="pm43AdminDirectoryHead"><div><span className="overline"><ShieldCheck size={14}/> ADMINISTRAÇÃO</span><h3 id="pm43-directory-title">Contas e convites</h3><p>Contas Pitmaster, independentemente da equipa. Os papéis de equipa são geridos em «Equipas».</p></div><button type="button" className="authSecondarySubmit" onClick={()=>{void load()}} disabled={busy}><RefreshCw size={16}/>{busy?'A carregar…':'Atualizar lista'}</button></div>
    {loadedRevision===null&&!error&&<p className="pm43AdminDirectoryInfo"><Users size={16}/> Consulta as contas existentes e os convites que ainda não foram aceites.</p>}
    {loadedRevision!==null&&<>
      {loadedRevision!==revision&&<p className="pm43AdminDirectoryInfo" role="status">Foi enviado um novo convite. Atualiza a lista para confirmar o estado.</p>}
      <div className="pm43AdminSummary"><span><Users size={15}/> {accounts.length} contas</span><span><CheckCircle2 size={15}/> {accounts.filter(a=>a.confirmed_at).length} confirmadas</span><span><Clock3 size={15}/> {accounts.filter(a=>a.invited_at&&!a.confirmed_at).length} convites pendentes</span></div>
      <label className="pm43AdminSearch">Pesquisar contas<input type="search" value={query} maxLength={120} placeholder="Nome ou email" onChange={event=>setQuery(event.target.value)}/></label>
      {truncated&&<p className="pm43AdminDirectoryInfo">A apresentar apenas as primeiras 200 contas. A pesquisa abrange as contas carregadas.</p>}
      <ul className="pm43AdminAccounts">{filtered.map(a=><li key={a.id}><div className="pm43AccountIdentity"><strong>{[a.first_name,a.last_name].filter(Boolean).join(' ')||'Nome por definir'}</strong><small>{a.email}</small></div><span className={`pm43AccountStatus ${a.confirmed_at?'confirmed':a.invited_at?'pending':'unknown'}`}>{a.confirmed_at?<><CheckCircle2 size={14}/> Conta confirmada</>:a.invited_at?<><Clock3 size={14}/> Convite pendente</>:<><Mail size={14}/> Por confirmar</>}</span></li>)}</ul>
      {!filtered.length&&<p className="pm43AdminDirectoryInfo">Nenhuma conta corresponde à pesquisa.</p>}
    </>}
    {error&&<p className="authMessage" role="alert">{error}</p>}
    <p className="pm43AdminDirectoryNote">O envio de emails está sujeito aos limites do Supabase. Para permitir mais convites, será necessário configurar SMTP no projeto. O diretório não envia nem reenvia emails automaticamente.</p>
  </section>
}
