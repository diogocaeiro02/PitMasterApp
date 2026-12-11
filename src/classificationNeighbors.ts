import type {Racer} from './timing/types.ts'

/** Standings neighbours are NOT on-track neighbours. Never infer a live gap. */
export function classificationNeighbors(racers:Racer[], kart:string):{ahead:Racer|null;behind:Racer|null}{
  const mine=racers.find(r=>r.kart===kart&&r.position!==null)
  if(!mine||mine.position===null)return {ahead:null,behind:null}
  const valid=racers.filter(r=>r.kart!==kart&&r.position!==null&&r.position>0)
  return {
    ahead:valid.filter(r=>r.position!<mine.position!).sort((a,b)=>b.position!-a.position!)[0]??null,
    behind:valid.filter(r=>r.position!>mine.position!).sort((a,b)=>a.position!-b.position!)[0]??null,
  }
}
