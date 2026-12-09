import type { UniversalSession } from './domain/universalRace.ts'
import { effectiveSessionKind,detectSessionKind } from './domain/universalRace.ts'
import type { TimingState } from './timing/types'
import type { RacePhase } from './racePhases.ts'

export function activeRacePhase(session:UniversalSession|null,legacy:RacePhase,meta?:TimingState['meta']):RacePhase {
  const kind=session?effectiveSessionKind(session,meta):detectSessionKind(meta)
  if(kind==='practice'||kind==='time-attack')return 'practice'
  if(kind==='qualifying'||kind==='superqualifying')return kind
  if(!session && kind==='unknown')return legacy
  return 'race'
}

export function qualifyingSnapshotPhase(session:UniversalSession|null,legacy:RacePhase,meta?:TimingState['meta']):'practice'|'qualifying'|'superqualifying'|null {
  const phase=activeRacePhase(session,legacy,meta)
  return phase==='practice'||phase==='qualifying'||phase==='superqualifying'?phase:null
}
