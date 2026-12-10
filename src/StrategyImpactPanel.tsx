import {AlertTriangle,ArrowRight,CheckCircle2,Clock3,FlagTriangleRight,ShieldCheck,Timer,Users} from 'lucide-react'
import type {StrategyImpact} from './strategyIntelligence'

const amount=(minutes:number)=>`${Math.abs(minutes).toLocaleString('pt-PT',{maximumFractionDigits:2})} min`
const signed=(minutes:number)=>`${minutes>0?'+':minutes<0?'−':''}${amount(minutes)}`
const whole=(minutes:number)=>`${Math.floor(Math.abs(minutes)/60).toString().padStart(2,'0')}:${Math.floor(Math.abs(minutes)%60).toString().padStart(2,'0')}`
export function StrategyImpactPanel({impact,isSimulation}:{impact:StrategyImpact;isSimulation:boolean}){
  return <section className={`pm40Impact ${isSimulation?'pm40Impact--preview':''}`} aria-label="Strategy Intelligence: consequências do plano">
    <header className="pm40ImpactHead"><div>
      <span className="pm40Eyebrow"><ShieldCheck size={14}/> STRATEGY INTELLIGENCE · {isSimulation?'CENÁRIO NÃO GUARDADO':'PLANO ATUAL'}</span>
      <h2>{isSimulation?'O que muda se aplicares este plano?':'Consequências do plano atual'}</h2>
      <p>{isSimulation?'Comparação com a estratégia ativa. Nada é enviado para a corrida até confirmares.':'Projeções condicionais baseadas nos stints registados e nas regras preenchidas.'}</p>
    </div><span className={`pm40ImpactTag ${impact.newViolations.length?'pm40ImpactTag--risk':impact.unknowns.length?'pm40ImpactTag--unknown':'pm40ImpactTag--ok'}`}>
      {impact.newViolations.length?'REVER REGRAS':impact.unknowns.length?'ESTIMATIVA CONDICIONAL':'SEM NOVOS ALERTAS'}
    </span></header>
    <div className="pm40ImpactMetrics">
      <div className="pm40ImpactMetric"><small><Clock3 size={14}/> Duração projetada</small><strong>{whole(impact.afterTotalMinutes)} <span>h</span></strong>{isSimulation&&<p>{signed(impact.deltaTotalMinutes)} face ao plano ativo</p>}</div>
      <div className="pm40ImpactMetric"><small><FlagTriangleRight size={14}/> Paragens planeadas</small><strong>{impact.afterPits}</strong><p>{impact.completedPits} concluída(s) · {impact.requiredPitsLeft===null?'mínimo por definir':`${impact.requiredPitsLeft} obrigatória(s) restantes`}{isSimulation?` · ${impact.pitDelta>0?'+':''}${impact.pitDelta} no plano`:''}</p></div>
      <div className="pm40ImpactMetric"><small><Timer size={14}/> Tempo previsto de boxes</small><strong>{amount(impact.afterBoxMinutes)}</strong>{isSimulation&&<p>{signed(impact.afterBoxMinutes-impact.beforeBoxMinutes)} face ao plano ativo</p>}</div>
      <div className="pm40ImpactMetric"><small><Users size={14}/> Próximo piloto futuro</small><strong className="pm40ImpactDriver">{impact.nextDriver||'Por definir'}</strong><p>{impact.nextStintMinutes===null?'Sem stint futuro':`${amount(impact.nextStintMinutes)} previstos`} · {impact.protectedStints} stint(s) protegido(s)</p></div>
    </div>
    {impact.differenceToRaceMinutes!==null&&<div className={`pm40RaceBudget ${Math.abs(impact.differenceToRaceMinutes)>.07?'pm40RaceBudget--risk':''}`}><Clock3 size={17}/><span>Desvio da duração regulamentar configurada</span><strong>{signed(impact.differenceToRaceMinutes)}</strong></div>}
    <div className="pm40DriverSummary"><h3>Distribuição por piloto <small>tempos reais preservados + futuro estimado</small></h3>
      <div className="pm40DriverRows">{impact.pilotImpacts.map(p=><div key={p.name} className="pm40DriverRow"><span title={p.name}>{p.name}</span><strong>{amount(p.afterMinutes)}</strong><small>{p.afterStints} stint(s)</small>{isSimulation&&<em className={p.deltaMinutes>0?'plus':p.deltaMinutes<0?'minus':''}>{signed(p.deltaMinutes)}</em>}</div>)}{!impact.pilotImpacts.length&&<p>Adiciona pilotos e cria um plano para comparar os tempos.</p>}</div>
    </div>
    {impact.newViolations.length>0&&<div className="pm40Warning" role="alert"><div><AlertTriangle size={18}/><strong>O cenário introduz {impact.newViolations.length} alerta(s)</strong></div><ul>{impact.newViolations.slice(0,5).map((text,index)=><li key={index}>{text}</li>)}</ul><p>Corrige-os antes de aplicar o cenário.</p></div>}
    {impact.existingIssues.length>0&&<div className="pm40Warning pm40Warning--existing"><div><AlertTriangle size={16}/><strong>Alertas já existentes no plano ativo ({impact.existingIssues.length})</strong></div><p>{impact.existingIssues[0]}{impact.existingIssues.length>1?' …':''}</p></div>}
    {impact.unknowns.length>0&&<details className="pm40Unknowns"><summary><AlertTriangle size={16}/> {impact.unknowns.length} condição(ões) por validar <ArrowRight size={14}/></summary><ul>{impact.unknowns.map(s=><li key={s}>{s}</li>)}</ul></details>}
    <footer><CheckCircle2 size={16}/> Isto não prevê posições finais nem tráfego real, não executa pits e não substitui o regulamento oficial. Os tempos do stint em curso podem ainda mudar.</footer>
  </section>
}
