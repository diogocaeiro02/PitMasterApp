import type {Passage,TimingState} from './timing/types.ts'

/**
 * Passage proximity is NOT physical distance. A time gap at the same checkpoint
 * is comparable only when both karts have a confirmed count for the SAME lap.
 * This deliberately discards lapped traffic, unknown lap counters and old data.
 * A conservative empty state is safer than an apparently exact false interval.
 */
export function passageNeighbors(state: TimingState, kart: string, now: number) {
  const valid = (p:Passage) => ['META','S1','S2'].includes(p.marker)
    && Number.isFinite(p.receivedAt)
    && p.receivedAt <= now + 5_000
    && now - p.receivedAt <= 180_000
  const mine = [...state.passages].reverse().find(p => p.kart === kart && valid(p))
  if (!mine) return null
  const confirmedLap = (p:Passage):p is Passage & {lap:number} =>
    p.lap !== null && Number.isInteger(p.lap) && p.lap >= 0
  if(!confirmedLap(mine))return {mine,ahead:null,behind:null,reason:'Volta da equipa não confirmada',comparableCount:0}
  // Only checkpoint passages from the exact same lap can be compared.
  const peers = state.passages.filter(p=>p.kart!==kart
    && p.marker === mine.marker
    && confirmedLap(p) && p.lap===mine.lap
    && valid(p)
    && Math.abs(p.receivedAt-mine.receivedAt)<=30_000)
  const nearest = new Map<string,Passage>()
  for(const p of peers){
    const old=nearest.get(p.kart)
    if(!old||Math.abs(p.receivedAt-mine.receivedAt)<Math.abs(old.receivedAt-mine.receivedAt))nearest.set(p.kart,p)
  }
  const comparable=[...nearest.values()]
  const ahead=comparable.filter(p=>p.receivedAt<mine.receivedAt).sort((a,b)=>b.receivedAt-a.receivedAt)[0]
  const behind=comparable.filter(p=>p.receivedAt>mine.receivedAt).sort((a,b)=>a.receivedAt-b.receivedAt)[0]
  const gap=(p:Passage)=>Math.abs(p.receivedAt-mine.receivedAt)/1000
  return {
    mine, ahead:ahead?{...ahead,seconds:gap(ahead)}:null,
    behind:behind?{...behind,seconds:gap(behind)}:null,
    comparableCount:comparable.length,
    reason:comparable.length?'Mesmo ponto e mesma volta confirmada':'Sem passagens na mesma volta e no mesmo ponto',
  }
}
