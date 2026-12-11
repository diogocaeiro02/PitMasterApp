import {AlertTriangle,ArrowRight,Radio,Timer,ShieldAlert} from 'lucide-react'
import {operationsAlerts,type OperationsAction,type OperationsInput} from './operationsAlerts.ts'
export function OperationsInbox({input,onAction}:{input:OperationsInput;onAction:(action:OperationsAction)=>void}){
 const alerts=operationsAlerts(input)
 if(!alerts.length)return null
 return <section className="pm43OpsInbox" aria-label="Pendências operacionais"><div className="pm43OpsIntro"><strong><ShieldAlert size={16}/> ATENÇÃO OPERACIONAL</strong><small>Alertas para confirmar, não instruções automáticas</small></div><div className="pm43OpsAlerts">{alerts.map(alert=><div key={alert.id} className={`pm43OpsAlert ${alert.level}`}><span className="pm43OpsIcon">{alert.id==='stale'?<Radio size={17}/>:alert.id==='stint'?<Timer size={17}/>:<AlertTriangle size={17}/>}</span><div><strong>{alert.title}</strong><small>{alert.description}</small></div><button type="button" onClick={()=>onAction(alert.action)}>{alert.actionLabel}<ArrowRight size={14}/></button></div>)}</div></section>
}
