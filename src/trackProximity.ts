import type {Passage,TimingState} from './timing/types.ts'
// Returns only passage-based provisional relative order, not an exact physical
// position. The same checkpoint and a recent time window are required.
export function passageNeighbors(state: TimingState, kart: string, now: number) {
  const mine = [...state.passages].reverse().find(p => p.kart === kart && ['META','S1','S2'].includes(p.marker))
  if (!mine || now - mine.receivedAt > 180_000) return null
  // Only nearby passes at the SAME timing point can suggest who is physically close.
  // Long gaps cannot be converted into a meaningful track neighbour (laps and lapped traffic).
  const peers = state.passages.filter(p => p.marker === mine.marker && Math.abs(p.receivedAt - mine.receivedAt) <= 30_000 && p.kart !== kart)
  const byKart = new Map<string,Passage>()
  for (const p of peers) { const old = byKart.get(p.kart); if (!old || Math.abs(p.receivedAt-mine.receivedAt)<Math.abs(old.receivedAt-mine.receivedAt)) byKart.set(p.kart,p) }
  const arr = [...byKart.values()]
  const ahead = arr.filter(p=>p.receivedAt < mine.receivedAt).sort((a,b)=>b.receivedAt-a.receivedAt)[0]
  const behind = arr.filter(p=>p.receivedAt > mine.receivedAt).sort((a,b)=>a.receivedAt-b.receivedAt)[0]
  const gap = (p:Passage)=> Math.abs(p.receivedAt-mine.receivedAt)/1000
  return { mine, ahead: ahead ? { ...ahead, seconds:gap(ahead) } : null, behind: behind ? {...behind,seconds:gap(behind)} : null }
}
