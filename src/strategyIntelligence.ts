import {plannedPitStops, validateStrategy, type ActualTurn, type PlannedStint, type Strategy} from './strategy.ts'
import {liveStrategyBudget} from './liveStrategy.ts'
import type {PitVisit} from './pit.ts'

/** A strategy scenario is a proposal, never a source of confirmed events.
 * Entries already logged in the race (including the current driver's stint) are authoritative.
 */
export function protectRecordedStints(baseline:Strategy, proposed:Strategy, turns:ActualTurn[]):Strategy {
  const completed=turns.filter(t=>t.endedAt!==undefined).length
  const running=turns.some(t=>t.endedAt===undefined)?1:0
  const lockedCount=completed+running
  const protectedPlan:PlannedStint[]=[]
  for(let i=0;i<lockedCount;i++) {
    const turn=turns[i]
    const original=baseline.plan[i]
    if(original){
      protectedPlan.push({...original,driver:turn?.driver||original.driver,
        ...(turn?.endedAt!==undefined?{minutes:Math.max(0,(turn.endedAt-turn.startedAt)/60000)}:{})})
    } else if(turn) {
      protectedPlan.push({id:`actual-${turn.startedAt}`,driver:turn.driver,
        minutes:Math.max(0,((turn.endedAt??turn.startedAt)-turn.startedAt)/60000)})
    }
  }
  return {...proposed,plan:[...protectedPlan,...proposed.plan.slice(lockedCount)]}
}

export type PilotImpact={name:string;beforeMinutes:number;afterMinutes:number;deltaMinutes:number;beforeStints:number;afterStints:number}
export type StrategyImpact={
  changed:boolean;canApply:boolean;noNewViolations:boolean
  newViolations:string[];existingIssues:string[];unknowns:string[]
  beforeTotalMinutes:number;afterTotalMinutes:number;deltaTotalMinutes:number
  beforePits:number;afterPits:number;pitDelta:number;completedPits:number;requiredPitsLeft:number|null
  beforeDrivingMinutes:number;afterDrivingMinutes:number
  beforeBoxMinutes:number;afterBoxMinutes:number
  remainingRaceMinutes:number|null;differenceToRaceMinutes:number|null
  completedStints:number;protectedStints:number;pilotImpacts:PilotImpact[]
  nextDriver:string|null;nextStintMinutes:number|null
}

function planPilotStats(plan:PlannedStint[],turns:ActualTurn[],now:number):Record<string,{minutes:number;stints:number}> {
  const result:Record<string,{minutes:number;stints:number}>={}
  const add=(name:string,minutes:number)=>{
    const key=name||'Por atribuir'
    const previous=result[key]??{minutes:0,stints:0}
    result[key]={minutes:previous.minutes+Math.max(0,minutes),stints:previous.stints+1}
  }
  const finished=turns.filter(t=>t.endedAt!==undefined).length
  for(let i=0;i<plan.length;i++){
    const turn=turns[i]
    if(i<finished&&turn?.endedAt!==undefined){add(turn.driver,(turn.endedAt-turn.startedAt)/60000);continue}
    if(i===finished&&turn&&turn.endedAt===undefined){
      add(turn.driver,Math.max(plan[i].minutes,Math.max(0,(now-turn.startedAt)/60000)))
      continue
    }
    add(plan[i].driver,plan[i].minutes)
  }
  // Unexpected confirmed turns beyond the strategy are real and must remain visible.
  for(let i=plan.length;i<turns.length;i++){
    const turn=turns[i]
    add(turn.driver,Math.max(0,((turn.endedAt??now)-turn.startedAt)/60000))
  }
  return result
}

/** Side-by-side impact. No predictive positions, exact race finish, or invented track conditions. */
export function compareStrategyImpact(input:{
  baseline:Strategy;candidate:Strategy;drivers:string[];turns:ActualTurn[];pits:PitVisit[];now:number
}):StrategyImpact{
  const {baseline,drivers,turns,pits,now}=input
  const safeBaseline=protectRecordedStints(baseline,baseline,turns)
  const candidate=protectRecordedStints(baseline,input.candidate,turns)
  const before=liveStrategyBudget(safeBaseline,turns,pits,now)
  const after=liveStrategyBudget(candidate,turns,pits,now)
  const oldProblems=validateStrategy(safeBaseline,drivers)
  const newProblems=validateStrategy(candidate,drivers)
  const newViolations=newProblems.filter(m=>!oldProblems.includes(m))
  const completed=turns.filter(t=>t.endedAt!==undefined).length
  const protectedCount=completed+(turns.some(t=>t.endedAt===undefined)?1:0)
  const completedPits=pits.filter(p=>p.exitedAt!==undefined).length
  const beforeStats=planPilotStats(safeBaseline.plan,turns,now)
  const afterStats=planPilotStats(candidate.plan,turns,now)
  const names=[...new Set([...drivers,...Object.keys(beforeStats),...Object.keys(afterStats)])]
  const pilotImpacts=names.map(name=>{
    const b=beforeStats[name]??{minutes:0,stints:0}
    const a=afterStats[name]??{minutes:0,stints:0}
    return {name,beforeMinutes:b.minutes,afterMinutes:a.minutes,deltaMinutes:a.minutes-b.minutes,beforeStints:b.stints,afterStints:a.stints}
  })
  const unknowns:string[]=[]
  const r=candidate.rules
  if(r.raceMinutes===null)unknowns.push('Duração total da prova não definida.')
  if(r.minStintMinutes===null||r.maxStintMinutes===null)unknowns.push('Limites de stint incompletos.')
  if(r.minPitSeconds===null)unknowns.push('Tempo mínimo de pit por definir: estimativa das boxes incompleta.')
  if(r.minPitStops===null)unknowns.push('Número obrigatório de paragens por definir.')
  if(r.minDriverStints===null)unknowns.push('Número mínimo de stints por piloto não configurado.')
  if(r.maxDriverMinutes===null)unknowns.push('Limite máximo acumulado por piloto não configurado.')
  const changed=JSON.stringify(candidate)!==JSON.stringify(safeBaseline)
  const next=candidate.plan[protectedCount]
  const totalTime=after.totalMs/60000
  const raceMinutes=r.raceMinutes
  return {
    changed,canApply:changed&&candidate.plan.length>protectedCount&&newViolations.length===0,
    noNewViolations:newViolations.length===0,newViolations,existingIssues:newProblems.filter(m=>oldProblems.includes(m)),unknowns,
    beforeTotalMinutes:before.totalMs/60000,afterTotalMinutes:totalTime,deltaTotalMinutes:(after.totalMs-before.totalMs)/60000,
    beforePits:plannedPitStops(safeBaseline.plan),afterPits:plannedPitStops(candidate.plan),
    pitDelta:plannedPitStops(candidate.plan)-plannedPitStops(baseline.plan),
    completedPits,requiredPitsLeft:r.minPitStops===null?null:Math.max(0,r.minPitStops-completedPits),
    beforeDrivingMinutes:before.drivingMs/60000,afterDrivingMinutes:after.drivingMs/60000,
    beforeBoxMinutes:before.pitMs/60000,afterBoxMinutes:after.pitMs/60000,
    remainingRaceMinutes:raceMinutes===null?null:Math.max(0,raceMinutes-totalTime),
    differenceToRaceMinutes:raceMinutes===null?null:totalTime-raceMinutes,
    completedStints:completed,protectedStints:protectedCount,pilotImpacts,nextDriver:next?.driver||null,nextStintMinutes:next?.minutes??null,
  }
}

/** Small, explicitly hypothetical adjustments for quick experimentation. */
export type StrategyQuickChange='pit-plus-30'|'stint-minus-5'|'next-driver'
export function applyStrategyQuickChange(
  candidate:Strategy,turns:ActualTurn[],drivers:string[],kind:StrategyQuickChange
):{strategy:Strategy;explanation:string}|null {
  const index=turns.filter(t=>t.endedAt!==undefined).length+(turns.some(t=>t.endedAt===undefined)?1:0)
  if(index>=candidate.plan.length)return null
  const plan=candidate.plan.map(s=>({...s}))
  if(kind==='stint-minus-5'){
    if(plan[index].minutes<=5)return null
    plan[index].minutes=Math.round((plan[index].minutes-5)*100)/100
    return {strategy:{...candidate,plan},explanation:`Próximo stint reduzido em 5 min. Confirma o orçamento total e os limites de condução.`}
  }
  if(kind==='next-driver'){
    const i=drivers.indexOf(plan[index].driver)
    if(drivers.length<2)return null
    const other=drivers[(i+1+drivers.length)%drivers.length]
    if(!other||other===plan[index].driver)return null
    plan[index].driver=other
    return {strategy:{...candidate,plan},explanation:`Piloto do próximo stint alterado para ${other}. Confirma as participações obrigatórias.`}
  }
  if(kind==='pit-plus-30'){
    // A pit is a transition after a stint. The final stint has no following pit.
    if(index>=plan.length-1)return null
    const existing=plan[index].pitSeconds??candidate.rules.minPitSeconds??0
    plan[index].pitSeconds=Math.round((existing+30)*1000)/1000
    return {strategy:{...candidate,plan},explanation:'Acrescentados 30 s à pit futura. Não altera qualquer pit real.'}
  }
  return null
}
