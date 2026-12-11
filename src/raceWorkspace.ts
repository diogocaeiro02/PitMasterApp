import { restoreStrategy, type Strategy } from './strategy.ts'
import { restorePits, type PitVisit } from './pit.ts'

export type DriverTurn = {driver: string; startedAt: number; endedAt?: number; accountId?: string; source?: 'manual'|'live'|'estimated'}
export type DriverData = { names: string[]; turns: DriverTurn[]; maxMinutes: number | null; accountLinks?: Record<string,string> }
export type RaceWorkspace = {
  raceId: string; drivers: DriverData; strategy: Strategy; pitVisits: PitVisit[];
  followedRivals: string[]; selectedKart: string
}
export const DEFAULT_DRIVERS: DriverData = { names: [], turns: [], maxMinutes: null }
export function newWorkspace(raceId: string, kart = ''): RaceWorkspace {
  return {raceId, drivers: structuredClone(DEFAULT_DRIVERS), strategy: restoreStrategy(null),
    pitVisits: [], followedRivals: [], selectedKart: kart}
}
export function restoreWorkspace(raw: string | null, raceId: string, kart = ''): RaceWorkspace {
  const empty = newWorkspace(raceId, kart)
  if (!raw) return empty
  try {
    const w = JSON.parse(raw) as Partial<RaceWorkspace>
    if (!w || typeof w !== 'object') return empty
    const names = Array.isArray(w.drivers?.names) ? w.drivers!.names.filter((n):n is string=>typeof n==='string').slice(0,35) : empty.drivers.names
    const turns = Array.isArray(w.drivers?.turns) ? w.drivers!.turns.filter((t):t is DriverTurn=>!!t && typeof t.driver==='string' &&
      typeof t.startedAt==='number' && Number.isFinite(t.startedAt) &&
      (t.endedAt === undefined || (typeof t.endedAt === 'number' && t.endedAt >= t.startedAt))).slice(-300) : []
    const maxMinutes = typeof w.drivers?.maxMinutes === 'number' && w.drivers.maxMinutes > 0 ? w.drivers.maxMinutes : null
    return {
      raceId, selectedKart: typeof w.selectedKart === 'string' ? w.selectedKart : kart,
      drivers: {names, turns, maxMinutes,accountLinks: typeof w.drivers?.accountLinks==='object'&&w.drivers.accountLinks!==null&&!Array.isArray(w.drivers.accountLinks)?Object.fromEntries(Object.entries(w.drivers.accountLinks).filter(([name,id])=>names.includes(name)&&typeof id==='string'&&/^[0-9a-f-]{36}$/i.test(id)).slice(0,35)):{}},
      strategy: restoreStrategy(JSON.stringify(w.strategy || null)),
      pitVisits: restorePits(JSON.stringify(w.pitVisits || [])),
      followedRivals: Array.isArray(w.followedRivals) ? w.followedRivals.filter((n):n is string=>typeof n==='string').slice(0,30) : []
    }
  } catch { return empty }
}
