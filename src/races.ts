import type { TimingProvider } from './timing/types'
export type RaceProfile = {
  id: string; name: string; track: string; trackId?: string; date: string; teamName?: string; provider: TimingProvider
  sourceUrl: string; kart: string; createdAt: number; teamId?: string; status?: 'preparation' | 'live' | 'finished'
}
export type RaceCollection = { activeId: string; races: RaceProfile[] }
export const RACES_STORE = 'pitmaster-races-v1'
export const WORKSPACE_PREFIX = 'pitmaster-race-workspace-'
export const DEFAULT_APEX_URL = '' // O endpoint correto depende do circuito
const PROVIDERS = new Set<TimingProvider>(['apex','racefacer','manual'])
export function createRace(id: string, now = Date.now()): RaceProfile {
  return { id, name: 'Nova prova', track: '', date: '', teamName: '', provider: 'manual', sourceUrl: '', kart: '', createdAt: now, status: 'preparation' }
}
export function restoreRaces(raw: string | null): RaceCollection {
  if (raw) try {
    const data: unknown = JSON.parse(raw)
    if (data && typeof data === 'object' && 'races' in data && 'activeId' in data) {
      const c = data as {races: unknown;activeId: unknown}
      if (Array.isArray(c.races)) {
        const races = c.races.filter((r): r is RaceProfile => !!r && typeof r === 'object' &&
          typeof r.id === 'string' && typeof r.name === 'string' && typeof r.track === 'string' &&
          typeof r.provider === 'string' && PROVIDERS.has(r.provider as TimingProvider) &&
          typeof r.sourceUrl === 'string' && typeof r.kart === 'string')
          .slice(0, 40).map(r=>({...r, date: typeof r.date === 'string' ? r.date : '', teamName: typeof r.teamName === 'string' ? r.teamName.slice(0,90) : '', trackId:typeof r.trackId==='string'?r.trackId:undefined, createdAt: Number(r.createdAt) || 0, status: (r.status === 'live' || r.status === 'finished' ? r.status : 'preparation') as RaceProfile['status']}))
        if (races.length) return { races, activeId: races.some(r => r.id === c.activeId) ? String(c.activeId) : races[0].id }
      }
    }
  } catch { /* fallback */ }
  const first = {...createRace('legacy'), name: 'Nova prova', track: '', kart: '', sourceUrl: DEFAULT_APEX_URL}
  return {activeId: first.id, races: [first]}
}
export function updateProfile(collection: RaceCollection, profile: RaceProfile): RaceCollection {
  return {...collection, races: collection.races.map(r=>r.id===profile.id?profile:r)}
}

/** Remove uma prova sem deixar o estado da aplicação sem uma prova ativa. */
export function removeRaceFromCollection(collection:RaceCollection,id:string,replacementId:string):RaceCollection{
  const remaining=collection.races.filter(r=>r.id!==id)
  if(remaining.length===collection.races.length)return collection
  const races=remaining.length?remaining:[createRace(replacementId)]
  const activeId=races.some(r=>r.id===collection.activeId)?collection.activeId:races[0].id
  return {races,activeId}
}
