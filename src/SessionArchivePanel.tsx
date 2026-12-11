import {useEffect,useState} from 'react'
import {Archive,Download,RefreshCcw,Trash2,X,Flag,Timer,History} from 'lucide-react'
import {downloadArchive,listArchivedSessions,removeArchivedSession,type ArchivedSession} from './sessionArchive'
import {formatPitDurationMs} from './pitTime'
import {isPlausibleLapMs} from './pace'

type Props={raceId:string;onClose:()=>void}
const time=(n:number)=>new Date(n).toLocaleString('pt-PT',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})
const lapMs=(ms:number)=>`${Math.floor(ms/60000)}:${String(Math.floor(ms/1000)%60).padStart(2,'0')}.${String(Math.floor(ms%1000)).padStart(3,'0')}`

export function SessionArchivePanel({raceId,onClose}:Props){
  const [records,setRecords]=useState<ArchivedSession[]>([])
  const [selected,setSelected]=useState<string|null>(null)
  const [status,setStatus]=useState('A carregar sessões deste dispositivo…')
  const refresh=async()=>{
    try {const sessions=await listArchivedSessions(raceId);setRecords(sessions);setStatus(sessions.length?'':'Ainda não há sessões guardadas neste navegador.')}
    catch(e){setStatus(e instanceof Error?e.message:'Falha ao consultar o arquivo.')}
  }
  useEffect(()=>{void refresh()},[raceId])
  useEffect(()=>{
    const old=document.body.style.overflow;document.body.style.overflow='hidden'
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose()}
    document.addEventListener('keydown',escape)
    return ()=>{document.body.style.overflow=old;document.removeEventListener('keydown',escape)}
  },[onClose])
  const chosen=records.find(r=>r.key===selected)??records[0]
  const myLaps=chosen?.lapHistory.filter(l=>l.kart===chosen.selectedKart&&isPlausibleLapMs(l.durationMs))??[]
  const best=myLaps.length?Math.min(...myLaps.map(l=>l.durationMs)):null
  const latestPosition=chosen?.samples.at(-1)?.selectedPosition??chosen?.latestRacers.find(r=>r.kart===chosen.selectedKart)?.position??null
  async function remove(record:ArchivedSession){
    if(!window.confirm(`Apagar o arquivo local da sessão «${record.sessionName}»? Esta operação não afeta outros dispositivos e não pode ser desfeita.`))return
    try {await removeArchivedSession(record.key);if(selected===record.key)setSelected(null);await refresh()}catch(e){setStatus(e instanceof Error?e.message:'Não foi possível apagar.')}
  }
  return <div className="overlay archiveBackdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
    <section className="modal archiveSheet" role="dialog" aria-modal="true" aria-label="Arquivo de sessões desta prova">
      <header className="archiveHeader"><div><span className="hubKicker"><Archive size={16}/> PÓS-ANÁLISE · ARQUIVO LOCAL</span><h2>Sessões guardadas</h2><p>Histórico neste navegador. Não sincroniza com outros PCs. Exporta JSON para backup.</p></div><button className="iconBtn" onClick={onClose} aria-label="Fechar arquivo"><X size={20}/></button></header>
      <div className="archiveBody">
        <aside className="archiveList"><div className="archiveListHeading"><b>SESSÕES</b><button type="button" className="quietBtn" onClick={()=>void refresh()}><RefreshCcw size={15}/> Atualizar</button></div>
          {records.map(r=><button type="button" key={r.key} className={`archiveRecord ${r.key===chosen?.key?'active':''}`} onClick={()=>setSelected(r.key)}>
            <strong>{r.sessionName||'Sessão sem nome'}</strong><span>{time(r.startedAt)} · {r.source.toUpperCase()}</span><small>{r.lapHistory.length} voltas · {r.pits.length} pits</small>
          </button>)}
          {status&&<p className="archiveNoData">{status}</p>}
        </aside>
        <div className="archiveDetails">
          {chosen?<>
            <div className="archiveDetailsTop"><div><span className="hubKicker">{chosen.finishedAt?'SESSÃO CONCLUÍDA':'HISTÓRICO EM ATUALIZAÇÃO'}</span><h3>{chosen.sessionName}</h3><span>{chosen.raceName} · {chosen.track||'Pista por identificar'}</span></div><div className="archiveActions"><button className="solidBtn" onClick={()=>downloadArchive(chosen)}><Download size={17}/> Exportar JSON</button><button type="button" className="quietBtn" onClick={()=>void remove(chosen)} title="Eliminar apenas este arquivo local"><Trash2 size={16}/></button></div></div>
            <div className="archiveStats">
              <div><Flag size={17}/><span>POSIÇÃO REGISTADA</span><strong>{latestPosition===null?'—':`P${latestPosition}`}</strong></div>
              <div><Timer size={17}/><span>MELHOR VOLTA NOSSA</span><strong>{best===null?'—':lapMs(best)}</strong></div>
              <div><History size={17}/><span>VOLTAS GUARDADAS</span><strong>{chosen.lapHistory.length}</strong></div>
              <div><Archive size={17}/><span>PITS REGISTADOS</span><strong>{chosen.pits.length}</strong></div>
            </div>
            <div className="archiveAnalysisColumns">
              <div><h4>Últimas voltas do nosso kart #{chosen.selectedKart||'—'}</h4>
                {myLaps.length?<div className="archiveLaps">{myLaps.slice(-12).reverse().map(l=><div key={l.id}><span>Volta {l.lap??'—'}</span><b>{lapMs(l.durationMs)}</b></div>)}</div>:<p className="archiveNoData">Não existem voltas individuais guardadas para o kart selecionado.</p>}</div>
              <div><h4>Trocas e paragens</h4>
                {chosen.pits.length?<div className="archiveLaps">{chosen.pits.map((p,i)=><div key={p.id}><span>Pit #{i+1} {p.driverConfirmed?'· '+p.driverConfirmed:''}</span><b>{p.exitedAt?formatPitDurationMs(p.exitedAt-p.enteredAt):'Em curso'}</b></div>)}</div>:<p className="archiveNoData">Sem pits registados.</p>}
                <h4>Registos da sessão</h4>{chosen.addonSnapshot&&<p className="archiveNoData">{chosen.addonSnapshot.classes.length} categorias configuradas · {chosen.addonSnapshot.penalties.length} penalizações manuais ({chosen.addonSnapshot.penalties.filter(p=>p.status==='pending').length} pendentes).</p>}<p className="archiveNoData">{chosen.samples.length} amostras de classificação · {chosen.passages?.length??0} passagens · {chosen.turns.length} stints · {chosen.notices.length} ocorrências.</p>
              </div>
            </div>
            <p className="archiveDisclaimer">As posições e voltas refletem os dados recebidos pela aplicação. Este arquivo não substitui os resultados oficiais. O histórico é guardado neste dispositivo e pode ser eliminado pelo navegador.</p>
          </>:<div className="archiveEmpty"><Archive size={38}/><h3>Sem sessões guardadas</h3><p>Quando o Live Timing fornecer dados, as voltas e os estados da sessão serão arquivados automaticamente. Também são guardados registos manuais de pilotos e pits.</p></div>}
        </div>
      </div>
    </section>
  </div>
}
