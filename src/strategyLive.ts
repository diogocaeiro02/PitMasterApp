import {generatePlan,validateStrategy,type ActualTurn,type Strategy,type PlannedStint,type RaceRules} from './strategy.ts'
import type {PitVisit} from './pit'

/** Confirmed race events are the authority; the original plan never changes the history. */
export function reconcileCompletedStints(strategy:Strategy,turns:ActualTurn[],pits:PitVisit[]):Strategy{
  const completed=turns.filter(t=>t.endedAt!==undefined)
  if(!completed.length)return strategy
  const plan=[...strategy.plan]
  for(let i=0;i<completed.length;i++){
    const turn=completed[i]
    const existing=plan[i]
    const duration=Math.max(0,(turn.endedAt!-turn.startedAt)/60000)
    // Pit event must be temporally adjacent; row index alone is not evidence.
    const pit=pits.find(p=>Math.abs(p.enteredAt-turn.endedAt!)<=5000)
    const pitSeconds=pit?.exitedAt!==undefined?Math.max(0,(pit.exitedAt-pit.enteredAt)/1000):undefined
    const actual:PlannedStint={
      ...(existing||{id:`actual-stint-${turn.startedAt}`,driver:turn.driver,minutes:duration}),
      driver:turn.driver,minutes:duration,
      ...(pitSeconds!==undefined?{pitSeconds}:{}),
    }
    if(i<plan.length)plan[i]=actual
    else plan.push(actual)
  }
  if(plan.length===strategy.plan.length&&JSON.stringify(plan)===JSON.stringify(strategy.plan))return strategy
  return {...strategy,plan}
}

/** Recalculate *future* after a verified completed pit. Never modify confirmed stints.
 * If the remaining regulation cannot be satisfied, return the actual plan unchanged.
 */
export function replanRemainingAfterPit(strategy:Strategy,turns:ActualTurn[],pits:PitVisit[],drivers:string[]):{strategy:Strategy;warning:string|null}{
  const confirmed=turns.filter(t=>t.endedAt!==undefined)
  const active=turns.find(t=>t.endedAt===undefined)
  const completedPits=pits.filter(p=>p.exitedAt!==undefined)
  const base=reconcileCompletedStints(strategy,turns,pits)
  const limit=base.rules.raceMinutes
  if(!completedPits.length||!confirmed.length||limit===null||!drivers.length)return {strategy:base,warning:null}
  const done=confirmed.length
  const protectedCount=done+(active?1:0)
  // Without an active driver, an open pit and a completed stint do not imply another stint has started.
  const pastDrivingMs=confirmed.reduce((v,t)=>v+Math.max(0,t.endedAt!-t.startedAt),0)
  const pastPitMs=completedPits.reduce((v,p)=>v+Math.max(0,p.exitedAt!-p.enteredAt),0)
  const runningBudgetMs=active?(base.plan[done]?.minutes??base.rules.maxStintMinutes??0)*60000:0
  // Reserve the transition out of a running stint, but do not double count a pit that has finished.
  const transitionReserveMs=active?(base.rules.minPitSeconds??0)*1000:0
  const remainingMs=limit*60000-pastDrivingMs-pastPitMs-runningBudgetMs-transitionReserveMs
  if(remainingMs<=0)return {strategy:base,warning:'Não existe tempo restante para distribuir novos stints.'}
  const futureRules:RaceRules={...base.rules,
    raceMinutes:remainingMs/60000,
    minTeamStints:Math.max(1,(base.rules.minTeamStints??1)-protectedCount),
    minPitStops:Math.max(0,(base.rules.minPitStops??0)-completedPits.length),
    // These constraints apply to a full driver's race. We must not pretend the future alone meets them.
    minDriverStints:null,
    maxDriverMinutes:null
  }
  const lastDriver=active?.driver||confirmed[confirmed.length-1]?.driver
  const first=Math.max(0,drivers.indexOf(lastDriver))
  const shifted=drivers.length>1?[...drivers.slice(first+1),...drivers.slice(0,first+1)]:drivers
  // Future stints are generated from the remaining budget, accounting for scheduled pits.
  const res=generatePlan(futureRules,shifted)
  if(res.error)return {strategy:base,warning:`Não foi possível recalcular o futuro automaticamente: ${res.error}`}
  const future=res.plan.map((item,i)=>({...item,id:`replanned-${pits.length}-${done}-${i}`}))
  const protectedPlan=base.plan.slice(0,protectedCount)
  const updated={...base,plan:[...protectedPlan,...future]}
  // Only accept a plan that does not introduce new rule violations.
  // A real premature pit may already break the minimum-stint rule; never falsify it.
  const oldViolations=new Set(validateStrategy(base,drivers))
  const introduced=validateStrategy(updated,drivers).filter(v=>!oldViolations.has(v))
  if(introduced.length)return {strategy:base,warning:`Pit real registado. O futuro requer confirmação: ${introduced[0]}`}
  return {strategy:updated,warning:null}
}
