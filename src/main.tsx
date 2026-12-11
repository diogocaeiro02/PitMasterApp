import {isPlausibleLapMs} from './pace.ts'
import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { createPortal } from 'react-dom'
import {
  Activity, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, CalendarDays, Check, ChevronDown, CircleHelp, ClipboardList, GripVertical, Archive,
  Expand, Flag, FlagTriangleRight, Focus, Gauge, History,
  Link2, Pause, Play, Radio, Settings2, ShieldAlert, Timer, Unplug,
  X, Zap, Layers3, AlertTriangle, Volume2, BarChart3, PartyPopper, LockKeyhole, SlidersHorizontal, UserRound, Users, Menu
} from 'lucide-react'
import { emptyTiming, type TimingState } from './apex'
import {passageNeighbors} from './trackProximity'
import {timingHealth,timingAgeLabel} from './timingHealth'
import { paceSummary, lapPerformance } from './pace'
import { paceInsight } from './pacePresentation'
import { compareRivalPace, rivalPaceText } from './rivalPace'
import { stintSummaries } from './stintAnalysis'
import { reconcileRaceNotices } from './incidentSignals'
import { RankingPanel } from './RankingPanel'
import { KartPicker } from './KartPicker'
import {apexFeedLabel} from './apexProtocol'
import { pitOverview } from './pit'
import { formatPitDurationMs } from './pitTime'
import { StrategyPanel } from './StrategyPanel'
import {generatePlan} from './strategy'
import {reconcileCompletedStints,replanRemainingAfterPit} from './strategyLive'
import { directRivalKarts, noticeTypeLabel, parseRaceControl, type RaceNotice } from './raceControl'
import demoRaceControl from './palmelaRaceControl.json'
import { EMPTY_RULES, restoreStrategy, validateStrategy, type PlannedStint } from './strategy'
import palmela from './palmela.json'
import { RaceSetup } from './RaceSetup'
import { RACES_STORE, WORKSPACE_PREFIX, createRace, restoreRaces, removeRaceFromCollection, updateProfile, type RaceProfile } from './races'
import { restoreWorkspace, newWorkspace } from './raceWorkspace'
import { connectTiming, type TimingConnection } from './timing/connection'
import { importTimingJSON } from './timing/importer'
import { PROVIDERS } from './timing/types'
import { createSimulation, advanceSimulation, setSimulationScenario, triggerSimulationIncident, triggerSimulationPit, simulatedNow, type Simulation, type SimulationScenario, type SimulationSpeed } from './simulator'
import { comparePitWindows } from './oracle'
import { PaceTrendGraph, LapRankTrendGraph, StintPaceGraph, RivalBarGraph, PitDurationGraph, OracleWindowGraph } from './IntelligenceCharts'
import { computeStintHud } from './stintHud'
import { StintHUD } from './PersistentStintBar'
import { buildProjection, neighboringProjected, categoryProjectedNeighbors, projectedGap, type ProjectionSettings } from './projection'
import { VirtualRivals } from './VirtualRivals'
import { parseLapTime } from './pace'
import {QualificationPanel} from './QualificationPanel'
import {readPhases,PHASES,type PhaseConfig, type RacePhase} from './racePhases'
import {activeRacePhase,qualifyingSnapshotPhase} from './sessionPhase'
import { palmelaSprintRules, palmelaSprintPhases } from './sprintPreset'
import {medianRaceLap,stintAlertStage,stintStagePriority,type StintAlertStage} from './stintAlerts'
import {pitTransition,type PitObservation} from './pitAutomation'
import {projectRaceStints,proposedDriver,shouldAutoStartTurn,pitCountAdvanced,stopOpenTurnsAtFinish,finishStorageKey,parseFinishAt} from './autoStints'
import {shouldCelebrate} from './finishCelebration'
import {resumeAfterSimulation, type SessionOrigin} from './simulatorSession'
import {buildCopilot, type CopilotActionKind} from './copilot'
import {analyzeTraffic} from './traffic'
import {archiveSession,removeArchivedRace, type ArchivePayload} from './sessionArchive'
import {calculatePaceRank} from './paceRank'
import {MobilePitWall} from './MobilePitWall'
import {CloudPanel} from './cloud/CloudPanel'
import {TeamHub} from './cloud/TeamHub'
import {TeamLineup} from './cloud/TeamLineup'
import {DriverIntelligencePanel} from './DriverIntelligencePanel'
import {TrackLibrary} from './TrackLibrary'
import {listTracks,type TrackCatalogEntry} from './cloud/tracks'
import {TeamSync,type TeamPayload} from './cloud/TeamSync'
import {TEAM_SELECTED_PREFIX,listTeams,listTeamRaces,createTeam,addTeamMember,createTeamRace,removeTeamRace,canManageTeam,updateTeamMember,updateTeamIdentity,transferTeamOwnership,uploadTeamLogo,removeTeamLogo,signedTeamLogoUrl,type Team,type TeamMembership,type TeamPilot,type TeamRole} from './cloud/team'
import {AuthShell} from './cloud/AuthShell'
import {lapOverview} from './lapOverview'
import type {SharedSnapshot} from './cloud/snapshot'
import {RaceControlDesktop} from './RaceControlDesktop'
import {makeLocalBackup,restoreLocalBackup,saveBackupFile} from './localBackup'
import {RaceExtrasPanel} from './RaceExtrasPanel'
import {ADDONS_PREFIX,addonsKey,restoreAddons,categoryRank,availableClasses,assignClassFromStandings,type RaceAddons} from './raceAddons'
import {sessionOpsKey,restoreSessionOps,makeSessionOps,SESSION_OPS_PREFIX} from './sessionOps'
import {SessionArchivePanel} from './SessionArchivePanel'
import {DASHBOARD_LAYOUT_STORE,HERO_LAYOUT_STORE,readHeroOrder,readDashboardOrder,reorderDashboard,moveDashboard,type DashboardItem,type HeroItem} from './dashboardLayout'
import {RACE_CONTROL_PREFS_KEY,readRaceControlPrefs,DEFAULT_RACE_CONTROL_PREFS,type RaceControlPrefs} from './raceControlPrefs'
import {CopilotPanel} from './CopilotPanel'
import {RaceLibrary} from './RaceLibrary'
import {RaceCalendar} from './RaceCalendar'
import {isRacePage,type AppPage} from './raceNavigation'
import {UNIVERSAL_PREFIX,restoreUniversalRace,planSession,moveSession,deleteSession,editSession,activateSession,effectiveSessionKind,type SessionKind,type UniversalSession} from './domain/universalRace'
import './pitmaster.css'
import './pitmaster-v034.css'
import './pitmaster-v035.css'
import './pitmaster-v036.css'
import './pitmaster-v037.css'
import './pitmaster-v038.css'
import './pitmaster-v039.css'
import './pitmaster-v040.css'
import './pitmaster-v041.css'
import './pitmaster-v042.css'
import './pitmaster-v043.css'
import './pitmaster-v044.css'
import './pitmaster-v045.css'
import './pitmaster-v046.css'
import './pitmaster-v047.css'
import './pitmaster-v049.css'

type Turn = { driver: string; startedAt: number; endedAt?: number; accountId?: string }
type DriverData = { names: string[]; turns: Turn[]; maxMinutes: number | null; accountLinks?: Record<string,string> }
type RaceFlash = { id: string; type: 'warning' | 'penalty'; message: string; kart: string; ours: boolean }
const PROJECTION_STORE = 'pitmaster-projection-race-'
const PHASES_STORE='pitmaster-phases-'
const QUAL_SNAPSHOTS_STORE='pitmaster-qual-snapshots-'
const CELEBRATED_STORE='pitmaster-celebrated-'

function qualificationKey(raceId:string,sessionId:string|null){return QUAL_SNAPSHOTS_STORE+raceId+(sessionId?':'+sessionId:'')}
function loadQualificationSnapshots(raceId:string,sessionId:string|null):Partial<Record<RacePhase,TimingState>>{
  try {const value=JSON.parse(localStorage.getItem(qualificationKey(raceId,sessionId))||'{}');return value && typeof value==='object'?value:{}}catch{return {}}
}
function readRaceSessionOps(raceId:string){
  const u=restoreUniversalRace(localStorage.getItem(UNIVERSAL_PREFIX+raceId),raceId)
  return restoreSessionOps(localStorage.getItem(sessionOpsKey(raceId,u.activeSessionId)),raceId,u.activeSessionId)
}
function savedProjection(raceId:string):ProjectionSettings {
  try {const p=JSON.parse(localStorage.getItem(PROJECTION_STORE+raceId)||'{}');return {remainingMinutes:Number.isFinite(p.remainingMinutes)&&p.remainingMinutes>0?p.remainingMinutes:null,pitLossSeconds:Number.isFinite(p.pitLossSeconds)&&p.pitLossSeconds>0?p.pitLossSeconds:null}}catch{return {remainingMinutes:null,pitLossSeconds:null}}
}
function formatDelta(ms:number|null){return ms===null?'—':`${ms>=0?'+':'−'}${(Math.abs(ms)/1000).toFixed(3)} s`}
const demo: TimingState = {
  ...emptyTiming,
  title: '7H XMAS RACE', session: 'Final', track: 'KIP Palmela',
  racers: palmela.map(p => ({ ...p, sectors: ['', '', ''] as [string, string, string] })),
  passages: [], raceControl: parseRaceControl(demoRaceControl)
}
const DEFAULT_WS = '' // cada pista pode utilizar uma porta/endpoint diferente
function clock(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(seconds / 3600)
  return `${hours ? `${String(hours).padStart(2, '0')}:` : ''}${String(Math.floor(seconds / 60) % 60).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}
function value(v?: string | number | null) { return v === null || v === undefined || v === '' ? '—' : String(v) }
function shortTeam(name: string, max = 24) { return name.length > max ? name.slice(0, max - 1) + '…' : name }
function rankText(rank?: number | null) { return rank ? `${rank}º` : '—' }

function App({onProfileOpen,onProfileClose,profileOpen,displayName,userId,profileAvatarUrl,isAdmin}:{onProfileOpen:()=>void;onProfileClose:()=>void;profileOpen:boolean;displayName:string;userId:string;profileAvatarUrl:string|null;isAdmin:boolean}) {
  const [collection, setCollection] = useState(() => {
    try { return restoreRaces(localStorage.getItem(RACES_STORE)) } catch { return restoreRaces(null) }
  })
  const activeRace = collection.races.find(r => r.id === collection.activeId) || collection.races[0]
  const [teams,setTeams]=useState<Team[]>([])
  const [teamMembers,setTeamMembers]=useState<TeamMembership[]>([])
  const [teamPilots,setTeamPilots]=useState<TeamPilot[]>([])
  const [selectedTeam,setSelectedTeam]=useState(()=>localStorage.getItem(TEAM_SELECTED_PREFIX+userId)||'personal')
  const [pilotStatsFocus,setPilotStatsFocus]=useState(userId)
  function openDriverIntelligence(pilotId=userId){setPilotStatsFocus(pilotId);setToolsOpen(false);setRaceOptionsOpen(false);setView('drivers')}
  const [teamBusy,setTeamBusy]=useState(false)
  const [teamError,setTeamError]=useState('')
  const [teamLogoUrl,setTeamLogoUrl]=useState<string|null>(null)
  const [teamLogoVersion,setTeamLogoVersion]=useState(0)
  const [tracks,setTracks]=useState<TrackCatalogEntry[]>([])
  const [tracksError,setTracksError]=useState('')
  const [trackReturn,setTrackReturn]=useState<'races'|'setup'>('races')
  async function reloadTracks(){try{setTracks(await listTracks());setTracksError('')}catch(e){setTracksError(e instanceof Error?e.message:'A biblioteca de pistas não está disponível.')}}
  useEffect(()=>{void reloadTracks();const timer=window.setInterval(()=>{void reloadTracks()},60000);return ()=>window.clearInterval(timer)},[userId])
  const [brandWatermark,setBrandWatermark]=useState(()=>localStorage.getItem('pitmaster:brand:watermark')!=='off')
  const [raceControlPrefs,setRaceControlPrefs]=useState(()=>readRaceControlPrefs(localStorage.getItem(RACE_CONTROL_PREFS_KEY)))
  useEffect(()=>{try{localStorage.setItem('pitmaster:brand:watermark',brandWatermark?'on':'off')}catch{}},[brandWatermark])
  function updateRaceControlPreferences(patch:Partial<RaceControlPrefs>){
    setRaceControlPrefs(old=>{
      const next={...old,...patch}
      try{localStorage.setItem(RACE_CONTROL_PREFS_KEY,JSON.stringify(next));window.dispatchEvent(new Event('pitmaster:race-control-prefs'))}catch{}
      return next
    })
  }
  const teamLogoPath=teams.find(item=>item.id===selectedTeam)?.logo_path||null
  useEffect(()=>{
    let active=true
    setTeamLogoUrl(null)
    const refresh=()=>{
      if(teamLogoPath)void signedTeamLogoUrl(teamLogoPath).then(url=>{if(active)setTeamLogoUrl(url)}).catch(()=>{})
    }
    refresh()
    // Os links privados expiram em 60 min: manter o logo durante provas longas.
    const ticker=window.setInterval(refresh,45*60*1000)
    return ()=>{active=false;window.clearInterval(ticker)}
  },[teamLogoPath,teamLogoVersion,userId])
  async function doUploadTeamLogo(file:File){
    if(selectedTeam==='personal')return
    setTeamBusy(true);setTeamError('')
    try{await uploadTeamLogo(selectedTeam,file);setTeamLogoVersion(v=>v+1);await refreshTeamWorkspace()}
    catch(e){setTeamError(e instanceof Error?e.message:'Não foi possível carregar o logo.')}
    finally{setTeamBusy(false)}
  }
  async function doRemoveTeamLogo(){
    if(selectedTeam==='personal')return
    setTeamBusy(true);setTeamError('')
    try{await removeTeamLogo(selectedTeam);setTeamLogoUrl(null);setTeamLogoVersion(v=>v+1);await refreshTeamWorkspace()}
    catch(e){setTeamError(e instanceof Error?e.message:'Não foi possível remover o logo.');await refreshTeamWorkspace()}
    finally{setTeamBusy(false)}
  }
  const canEditTeam=selectedTeam==='personal'||canManageTeam(teamMembers,selectedTeam,userId)
  const canEditActiveRace=!activeRace.teamId||canManageTeam(teamMembers,activeRace.teamId,userId)
  function selectTeam(value:string, goToRaces=true){setSelectedTeam(value);localStorage.setItem(TEAM_SELECTED_PREFIX+userId,value);if(goToRaces)setView('races')}
  async function refreshTeamWorkspace(){
    const [context,remote]=await Promise.all([listTeams(),listTeamRaces()])
    setTeams(context.teams);setTeamMembers(context.memberships);setTeamPilots(context.pilots)
    const stored=localStorage.getItem(TEAM_SELECTED_PREFIX+userId)
    if(!stored&&context.teams.length){setSelectedTeam(context.teams[0].id);localStorage.setItem(TEAM_SELECTED_PREFIX+userId,context.teams[0].id)}
    if(stored&&stored!=='personal'&&!context.teams.some(t=>t.id===stored)){setSelectedTeam('personal');localStorage.setItem(TEAM_SELECTED_PREFIX+userId,'personal')}
    setCollection(old=>{
      const personal=old.races.filter(r=>!r.teamId)
      const shared=remote.filter(r=>r.meta&&typeof r.meta==='object'&&typeof r.meta.id==='string'&&r.meta.id===r.id)
        .map(r=>old.activeId===r.id&&old.races.some(item=>item.id===r.id)?old.races.find(item=>item.id===r.id)!:({...r.meta,teamId:r.team_id} as RaceProfile))
      const all=[...personal,...shared].slice(0,200)
      const races=all.length?all:[createRace('legacy')]
      const activeId=races.some(r=>r.id===old.activeId)?old.activeId:races[0].id
      if(JSON.stringify(old.races)===JSON.stringify(races)&&old.activeId===activeId)return old
      return {races,activeId}
    })
  }
  useEffect(()=>{
    const onChanged=()=>{void refreshTeamWorkspace().catch(e=>setTeamError(e instanceof Error?e.message:'Erro a atualizar fotografias.'))}
    window.addEventListener('pitmaster:avatar-changed',onChanged)
    return ()=>window.removeEventListener('pitmaster:avatar-changed',onChanged)
  },[userId])
  useEffect(()=>{
    let live=true
    const load=()=>{void refreshTeamWorkspace().catch(e=>{if(live)setTeamError(e instanceof Error?e.message:'Não foi possível carregar as equipas.')})}
    load();const timer=window.setInterval(load,12000)
    return ()=>{live=false;window.clearInterval(timer)}
  },[userId])
  async function doCreateTeam(name:string){
    setTeamBusy(true);setTeamError('')
    try{const team=await createTeam(name,userId);await refreshTeamWorkspace();selectTeam(team.id,false)}
    catch(e){setTeamError(e instanceof Error?e.message:'Erro ao criar equipa.');throw e}
    finally{setTeamBusy(false)}
  }
  async function doAddMember(email:string,role:TeamRole){
    setTeamBusy(true);setTeamError('')
    try{await addTeamMember(selectedTeam,email,role);await refreshTeamWorkspace()}
    catch(e){setTeamError(e instanceof Error?e.message:'Não foi possível adicionar o membro.');throw e}
    finally{setTeamBusy(false)}
  }
  async function doUpdateTeamMember(targetId:string,changes:{role?:TeamRole;nickname?:string;remove?:boolean}){
    if(selectedTeam==='personal')return
    setTeamBusy(true);setTeamError('')
    try{await updateTeamMember(selectedTeam,targetId,changes);await refreshTeamWorkspace()}
    catch(e){const message=e instanceof Error?e.message:'Erro a alterar o membro.';setTeamError(message);throw e}
    finally{setTeamBusy(false)}
  }
  async function doUpdateTeamIdentity(identity:{name:string;description:string;shortName:string;color:string}){
    if(selectedTeam==='personal')return
    setTeamBusy(true);setTeamError('')
    try{await updateTeamIdentity(selectedTeam,identity);await refreshTeamWorkspace()}
    catch(e){setTeamError(e instanceof Error?e.message:'Erro a alterar a identidade.')}
    finally{setTeamBusy(false)}
  }
  async function doTransferTeamOwner(targetId:string){
    if(selectedTeam==='personal')return
    setTeamBusy(true);setTeamError('')
    try{await transferTeamOwnership(selectedTeam,targetId);await refreshTeamWorkspace()}
    catch(e){setTeamError(e instanceof Error?e.message:'Não foi possível transferir a equipa.')}
    finally{setTeamBusy(false)}
  }
  const visibleRaces={...collection,races:collection.races.filter(r=>selectedTeam==='personal'?!r.teamId:r.teamId===selectedTeam)}

  const [importMessage, setImportMessage] = useState('')
  const [simulation, setSimulation] = useState<Simulation | null>(null)
  const [mode, setMode] = useState<'demo' | 'live' | 'sim' | 'import' | 'empty'>('empty')
  const [data, setData] = useState<TimingState>(emptyTiming)
  const [connected, setConnected] = useState(false)
  const [connectionError, setConnectionError] = useState('')
  const [url, setUrl] = useState(() => activeRace.sourceUrl || DEFAULT_WS)
  const [selectedKart, setSelectedKart] = useState(() => {
    try { return restoreWorkspace(localStorage.getItem(WORKSPACE_PREFIX + activeRace.id), activeRace.id, activeRace.kart).selectedKart || activeRace.kart || '' }
    catch { return activeRace.kart || '' }
  })
  const [drivers, setDrivers] = useState<DriverData>(() => {
    try { const stored = localStorage.getItem(WORKSPACE_PREFIX + activeRace.id)
      const original=stored ? restoreWorkspace(stored, activeRace.id, activeRace.kart).drivers : newWorkspace(activeRace.id, activeRace.kart).drivers
      const ops=readRaceSessionOps(activeRace.id)
      const u=restoreUniversalRace(localStorage.getItem(UNIVERSAL_PREFIX+activeRace.id),activeRace.id)
      return ops?{...original,turns:ops.turns}:u.activeSessionId?{...original,turns:[]}:original
    } catch { return newWorkspace(activeRace.id, activeRace.kart).drivers }
  })
  const [now, setNow] = useState(Date.now())
  const [lastReceivedAt, setLastReceivedAt] = useState<number | null>(null)
  const [nextDriver, setNextDriver] = useState('')
  const [showSwap, setShowSwap] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [toolsOpen,setToolsOpen]=useState(false)
  const [raceOptionsOpen,setRaceOptionsOpen]=useState(false)
  useEffect(()=>{
    if(!toolsOpen)return
    const onEscape=(event:KeyboardEvent)=>{if(event.key==='Escape')setToolsOpen(false)}
    window.addEventListener('keydown',onEscape)
    return ()=>window.removeEventListener('keydown',onEscape)
  },[toolsOpen])
  useEffect(()=>{
    if(!raceOptionsOpen)return
    const close=(event:KeyboardEvent)=>{if(event.key==='Escape')setRaceOptionsOpen(false)}
    document.addEventListener('keydown',close)
    return ()=>document.removeEventListener('keydown',close)
  },[raceOptionsOpen])
  const [archiveOpen,setArchiveOpen]=useState(false)
  const [extrasOpen,setExtrasOpen]=useState(false)
  const [mobileDetails,setMobileDetails]=useState(false)
  const advancedDetails=useRef<HTMLDetailsElement|null>(null)
  useEffect(()=>{if(mobileDetails&&advancedDetails.current)advancedDetails.current.open=true},[mobileDetails])
  const [archiveError,setArchiveError]=useState('')
  const [layoutEditing,setLayoutEditing]=useState(false)
  const [dashboardOrder,setDashboardOrder]=useState(()=>readDashboardOrder(localStorage.getItem(DASHBOARD_LAYOUT_STORE)))
  const dragCard=useRef<DashboardItem|null>(null)
  const heroDragCard=useRef<HeroItem|null>(null)
  const [heroOrder,setHeroOrder]=useState(()=>readHeroOrder(localStorage.getItem(HERO_LAYOUT_STORE)))
  useEffect(()=>{try{localStorage.setItem(HERO_LAYOUT_STORE,JSON.stringify(heroOrder))}catch{}},[heroOrder])
  const archivePending=useRef<ArchivePayload|null>(null)
  useEffect(()=>{try{localStorage.setItem(DASHBOARD_LAYOUT_STORE,JSON.stringify(dashboardOrder))}catch{}},[dashboardOrder])

  const [view, setView] = useState<AppPage>('races')
  const [setupSection,setSetupSection]=useState<'identity'|'sessions'|'rules'|'team'|'timing'|'review'>('identity')
  function openSetup(section:typeof setupSection='identity'){setSetupSection(section);setToolsOpen(false);setRaceOptionsOpen(false);setView('setup')}
  const [phases,setPhases]=useState<PhaseConfig>(()=>readPhases(localStorage.getItem(PHASES_STORE+activeRace.id)))
  const [universal,setUniversal]=useState(()=>restoreUniversalRace(localStorage.getItem(UNIVERSAL_PREFIX+activeRace.id),activeRace.id))
  const [raceAddons,setRaceAddons]=useState<RaceAddons>(()=>{
    const id=universal.activeSessionId
    return restoreAddons(localStorage.getItem(addonsKey(activeRace.id,id)),activeRace.id,id)
  })
  const [qualSnapshots,setQualSnapshots]=useState<Partial<Record<RacePhase,TimingState>>>(()=>loadQualificationSnapshots(activeRace.id,universal.activeSessionId))
  const [rankingMode,setRankingMode] = useState<'official'|'projected'>('official')
  const [projectionSettings,setProjectionSettings] = useState<ProjectionSettings>(()=>savedProjection(activeRace.id))
  const [strategy, setStrategy] = useState(() => {
    try { const stored = localStorage.getItem(WORKSPACE_PREFIX + activeRace.id)
      const original=stored ? restoreWorkspace(stored, activeRace.id).strategy : newWorkspace(activeRace.id).strategy
      const ops=readRaceSessionOps(activeRace.id)
      const sessionRules=universal.activeSessionId?universal.sessions.find(session=>session.id===universal.activeSessionId)?.rules??{...EMPTY_RULES}:original.rules
      return {...original,plan:ops?.plan??(universal.activeSessionId?[]:original.plan),rules:ops?.rules??sessionRules}
    } catch { return newWorkspace(activeRace.id).strategy }
  })
  const [focusMode, setFocusMode] = useState(false)
  const [followedRivals, setFollowedRivals] = useState<string[]>(() => {
    try { const stored = localStorage.getItem(WORKSPACE_PREFIX + activeRace.id)
      return stored ? restoreWorkspace(stored, activeRace.id).followedRivals : []
    } catch { return [] }
  })
  const [rivalToFollow, setRivalToFollow] = useState('')
  const [raceControlOpen, setRaceControlOpen] = useState(false)
  const [raceControlFilter, setRaceControlFilter] = useState<'mine' | 'rivals' | 'all'>('all')
  const [lastMessage, setLastMessage] = useState('')
  const [pitVisits, setPitVisits] = useState(() => {
    try { const stored = localStorage.getItem(WORKSPACE_PREFIX + activeRace.id)
      const ops=readRaceSessionOps(activeRace.id)
      if(ops)return ops.pits
      const u=restoreUniversalRace(localStorage.getItem(UNIVERSAL_PREFIX+activeRace.id),activeRace.id)
      return u.activeSessionId?[]:(stored ? restoreWorkspace(stored, activeRace.id).pitVisits : [])
    } catch { return [] }
  })
  const [pendingManualPitStartAt,setPendingManualPitStartAt]=useState<number|null>(null)
  const [strategySyncWarning,setStrategySyncWarning]=useState('')
  const autoPlanAttempt=useRef<string|null>(null)
  const lastAutoPitSignature=useRef<string>('')
  const lastAutoPitContext=useRef<string|null>(null)
  const [paceOpen, setPaceOpen] = useState(false)
  const [stintsOpen, setStintsOpen] = useState(false)
  const [rivalsOpen, setRivalsOpen] = useState(false)
  const [projectionOpen, setProjectionOpen] = useState(false)
  const [pitsOpen, setPitsOpen] = useState(false)
  const [oracleOpen, setOracleOpen] = useState(false)
  const [raceFlash, setRaceFlash] = useState<RaceFlash | null>(null)
  const [pitConfirmOpen,setPitConfirmOpen]=useState(false)
  const [pitConfirmDriver,setPitConfirmDriver]=useState('')
  const [stintBanner,setStintBanner]=useState<{stage:StintAlertStage;remainingMs:number;lapMs:number|null}|null>(null)
  const [celebration,setCelebration]=useState<{position:number|null;team:string}|null>(null)
  const lastPitObservation=useRef<{raceId:string;session:string;value:PitObservation}|null>(null)
  const lastPitCounter=useRef<{key:string;value:number}|null>(null)
  const [finishRevision,setFinishRevision]=useState(0)
  const stintNotified=useRef<{key:string;priority:number}>({key:'',priority:0})
  const [soundOn, setSoundOn] = useState(()=>{try{return localStorage.getItem('pitmaster-general-sound-v033')!=='false'}catch{return true}})
  const [profileSettingsTarget,setProfileSettingsTarget]=useState<HTMLElement|null>(null)
  const [profileTeamsTarget,setProfileTeamsTarget]=useState<HTMLElement|null>(null)
  useEffect(()=>{
    if(!profileOpen){setProfileSettingsTarget(null);setProfileTeamsTarget(null);return}
    setProfileSettingsTarget(document.getElementById('pitmaster-profile-settings'))
    setProfileTeamsTarget(document.getElementById('pitmaster-profile-teams-entry'))
  },[profileOpen])
  useEffect(()=>{try{localStorage.setItem('pitmaster-general-sound-v033',String(soundOn))}catch{/* storage indisponível */}},[soundOn])
  const soundRef = useRef<AudioContext | null>(null)
  const [noticeAlert, setNoticeAlert] = useState('')
  const knownNotices = useRef<Set<string> | null>(null)
  const raceConnection = useRef<TimingConnection | null>(null)
  const [showRaw, setShowRaw] = useState(false)
  const liveGeneration = useRef(0)
  // A simulação não altera dados reais.
  const simulationOrigin = useRef<SessionOrigin<TimingState>|null>(null)

  // Voltar ao topo ao trocar de página.
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'auto' });setMobileDetails(false);setToolsOpen(false);setRaceOptionsOpen(false) }, [view])

  // Ferramentas: escape must always dismiss the sheet without changing the race.
  useEffect(()=>{
    if(!toolsOpen)return
    const onKey=(event:KeyboardEvent)=>{if(event.key==='Escape')setToolsOpen(false)}
    document.addEventListener('keydown',onKey)
    return ()=>document.removeEventListener('keydown',onKey)
  },[toolsOpen])

  // Impede scroll atrás das janelas abertas.
  const anyDialogOpen = extrasOpen || archiveOpen || settingsOpen || showSwap || stintsOpen || paceOpen || rivalsOpen ||
    projectionOpen || pitsOpen || oracleOpen || raceControlOpen || pitConfirmOpen || !!celebration || toolsOpen || raceOptionsOpen
  useEffect(() => {
    if (!anyDialogOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previous }
  }, [anyDialogOpen])

  // Plan only once when entering Strategy with sufficient real configuration.
  // It never replaces a saved/manual plan or the cloud team's existing plan.
  useEffect(()=>{
    if(view!=='strategy'||mode==='sim'||!canEditActiveRace||strategy.plan.length||drivers.turns.length)return
    const key=[activeRace.id,universal.activeSessionId||'race',...drivers.names,JSON.stringify(strategy.rules)].join('|')
    if(autoPlanAttempt.current===key)return
    if(!drivers.names.length||strategy.rules.raceMinutes===null||strategy.rules.minStintMinutes===null||strategy.rules.maxStintMinutes===null)return
    autoPlanAttempt.current=key
    const generated=generatePlan(strategy.rules,drivers.names)
    if(!generated.error)setStrategy(current=>current.plan.length?current:{...current,plan:generated.plan})
    else setStrategySyncWarning(generated.error)
  },[view,mode,activeRace.id,universal.activeSessionId,canEditActiveRace,strategy.rules,strategy.plan.length,drivers.names,drivers.turns.length])

  // The actual race, including unexpected pits, is authoritative. Never replay a
  // historical cloud snapshot as a "new" pit; only react to live changes.
  useEffect(()=>{
    const context=`${activeRace.id}:${universal.activeSessionId||'race'}`
    const completedPitSignature=pitVisits.filter(p=>p.exitedAt!==undefined).map(p=>`${p.id}:${p.exitedAt}`).join('|')
    if(lastAutoPitContext.current!==context){
      lastAutoPitContext.current=context
      lastAutoPitSignature.current=completedPitSignature
      setStrategy(current=>reconcileCompletedStints(current,drivers.turns,pitVisits))
      return
    }
    if(mode==='sim'||!canEditActiveRace||!drivers.turns.length)return
    const newCompletedPit=completedPitSignature.length>0&&completedPitSignature!==lastAutoPitSignature.current
    lastAutoPitSignature.current=completedPitSignature
    if(newCompletedPit){
      const calculated=replanRemainingAfterPit(strategy,drivers.turns,pitVisits,drivers.names)
      setStrategy(current=>replanRemainingAfterPit(current,drivers.turns,pitVisits,drivers.names).strategy)
      setStrategySyncWarning(calculated.warning||'')
    }else{
      setStrategy(current=>reconcileCompletedStints(current,drivers.turns,pitVisits))
    }
  },[mode,canEditActiveRace,drivers.turns,pitVisits,drivers.names,activeRace.id,universal.activeSessionId])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  useEffect(() => {
    if (mode !== 'sim' || !simulation?.running) return
    let previous = Date.now()
    const id = window.setInterval(() => {
      const current = Date.now()
      const elapsed = Math.min(2000, current - previous)
      previous = current
      setSimulation(old => old?.running ? advanceSimulation(old, elapsed * old.speed) : old)
    }, 250)
    return () => window.clearInterval(id)
  }, [mode, simulation?.running, simulation?.speed])
  useEffect(() => {
    if (mode === 'sim' && simulation) setData(simulation.timing)
  }, [mode, simulation])
  useEffect(()=>{try{localStorage.setItem(PHASES_STORE+activeRace.id,JSON.stringify(phases))}catch{/* storage full */}},[phases,activeRace.id])
  useEffect(()=>{try{localStorage.setItem(qualificationKey(activeRace.id,universal.activeSessionId),JSON.stringify(qualSnapshots))}catch{/* storage full */}},[qualSnapshots,activeRace.id,universal.activeSessionId])
  useEffect(()=>{
    if(mode!=='live'||!data.meta?.sessionId)return
    const session=universal.sessions.find(item=>item.id===universal.activeSessionId)
    const phase=qualifyingSnapshotPhase(session??null,phases.current,data.meta)
    if(!phase)return
    setQualSnapshots(prev=>({...prev,[phase]:{...data,lapHistory:data.lapHistory.slice(-250),passages:data.passages.slice(-150)}}))
  },[mode,data,universal.activeSessionId,universal.sessions,phases.current])
  useEffect(()=>{
    
    if(mode==='sim')return
    try {localStorage.setItem(addonsKey(raceAddons.raceId,raceAddons.sessionId==='unassigned'?null:raceAddons.sessionId),JSON.stringify(raceAddons))}catch{}
  },[raceAddons,mode])
  useEffect(() => {
    try { localStorage.setItem(UNIVERSAL_PREFIX+universal.raceId, JSON.stringify(universal)) } catch {}
  }, [universal])
  useEffect(()=>{
    const sessionId=universal.activeSessionId
    if(!sessionId)return
    setUniversal(current=>{
      const session=current.sessions.find(item=>item.id===sessionId)
      if(!session||JSON.stringify(session.rules)===JSON.stringify(strategy.rules))return current
      return editSession(current,sessionId,{rules:strategy.rules})
    })
  },[strategy.rules,universal.activeSessionId,activeRace.id])
  useEffect(() => {
    try { localStorage.setItem(RACES_STORE, JSON.stringify(collection)) } catch { /* browser quota */ }
  }, [collection])
  useEffect(()=>{try{localStorage.setItem(PROJECTION_STORE+activeRace.id,JSON.stringify(projectionSettings))}catch{/* quota */}},[activeRace.id,projectionSettings])
  useEffect(()=>{
    if(mode==='sim')return
    try {localStorage.setItem(sessionOpsKey(activeRace.id,universal.activeSessionId),JSON.stringify(makeSessionOps(activeRace.id,universal.activeSessionId,drivers.turns,pitVisits,strategy.plan,strategy.rules)))}catch{}
  },[activeRace.id,universal.activeSessionId,drivers.turns,pitVisits,strategy.plan,strategy.rules,mode])
  useEffect(() => {
    
    if(mode === 'sim') return
    try { localStorage.setItem(WORKSPACE_PREFIX + activeRace.id, JSON.stringify({
      raceId: activeRace.id, drivers, strategy, pitVisits, followedRivals, selectedKart
    })) } catch { /* browser quota */ }
  }, [activeRace.id, drivers, strategy, pitVisits, followedRivals, selectedKart, mode])
  useEffect(() => { if (!noticeAlert) return; const id=window.setTimeout(()=>setNoticeAlert(''),9000);return ()=>window.clearTimeout(id) }, [noticeAlert])
  useEffect(() => { if (!raceFlash) return; const id=window.setTimeout(()=>setRaceFlash(null),6500);return ()=>window.clearTimeout(id) }, [raceFlash])
  useEffect(() => () => { raceConnection.current?.disconnect() }, [])

  const selectedSession = universal.sessions.find(s=>s.id===universal.activeSessionId)??null
  const cloudSnapshot=useMemo<SharedSnapshot>(()=>({schema:1,selectedKart,driverNames:drivers.names,driverAccounts:drivers.accountLinks||{},
    turns:drivers.turns,pits:pitVisits,plan:strategy.plan,rules:strategy.rules,
    addons:{classes:raceAddons.classes,kartClasses:raceAddons.kartClasses,penalties:raceAddons.penalties}}),
    [selectedKart,drivers.names,drivers.accountLinks,drivers.turns,pitVisits,strategy.plan,strategy.rules,
     raceAddons.classes,raceAddons.kartClasses,raceAddons.penalties])
  function receiveCloudSnapshot(snapshot:SharedSnapshot){
    if(mode==='sim')return
    setSelectedKart(snapshot.selectedKart)
    setCollection(c=>updateProfile(c,{...activeRace,kart:snapshot.selectedKart}))
    setDrivers(d=>({...d,names:snapshot.driverNames,turns:snapshot.turns,accountLinks:snapshot.driverAccounts||{}}))
    setPitVisits(snapshot.pits)
    setStrategy(s=>({...s,plan:snapshot.plan,rules:snapshot.rules}))
    setRaceAddons(a=>({...a,...snapshot.addons}))
  }
  const sessionKind = effectiveSessionKind(selectedSession, mode==='live' ? data.meta : undefined)
  const finishKey=finishStorageKey(activeRace.id,universal.activeSessionId,mode==='live'?data.meta?.sessionId??null:null)
  const finishAt=useMemo(()=>{try{return parseFinishAt(localStorage.getItem(finishKey))}catch{return null}},[finishKey,finishRevision])
  const officialFinished=mode==='live'&&data.meta?.isFinished===true
  const raceFinished=mode!=='sim'&&(officialFinished||finishAt!==null||selectedSession?.status==='finished'||activeRace.status==='finished')
  // Only an explicit official or user-set finish closes the session; zero on the countdown
  // and a lost connection are NOT a reliable checkered flag.
  useEffect(()=>{
    if(mode==='sim'||!(officialFinished||selectedSession?.status==='finished'||activeRace.status==='finished'))return
    const stamp=finishAt??Date.now()
    if(finishAt===null){try{localStorage.setItem(finishKey,String(stamp))}catch{};setFinishRevision(n=>n+1)}
    setDrivers(previous=>{
      if(!previous.turns.some(t=>t.endedAt===undefined))return previous
      return {...previous,turns:stopOpenTurnsAtFinish(previous.turns,stamp)}
    })
    setStintBanner(null)
    if(officialFinished&&selectedSession?.id&&selectedSession.status!=='finished'){
      setUniversal(current=>editSession(current,selectedSession.id,{status:'finished'}))
    }
  },[mode,officialFinished,activeRace.status,selectedSession?.id,selectedSession?.status,finishAt,finishKey])
  const sessionKindLabel = {unknown:'Formato por identificar',practice:'Treinos', 'time-attack':'Time Attack',qualifying:'Qualificação',superqualifying:'Superqualificação',sprint:'Sprint',endurance:'Endurance',custom:'Personalizada'}[sessionKind]
  const racers = useMemo(() => [...data.racers].sort((a, b) => (a.position ?? 999) - (b.position ?? 999)), [data.racers])
  const mine = racers.find(r => r.kart === selectedKart)
  const paceRank=useMemo(()=>calculatePaceRank(data.lapHistory,selectedKart,racers.map(r=>r.kart)),[data.lapHistory,selectedKart,racers])
  const myCategory=useMemo(()=>categoryRank(racers,selectedKart,raceAddons.kartClasses),[racers,selectedKart,raceAddons.kartClasses])
  const pendingPenalties=raceAddons.penalties.filter(p=>p.kart===selectedKart&&p.status==='pending')
  const projection = useMemo(() => buildProjection(data.meta?.provider==='racefacer' && !data.meta.isEndurance ? emptyTiming : data,
    mode==='sim' ? strategy.rules.minPitStops ?? 6 : strategy.rules.minPitStops,
    mode==='sim' && simulation ? {
      remainingMinutes: Math.max(0.1,(strategy.rules.raceMinutes ?? 420)-simulation.timeMs/60000),
      pitLossSeconds: projectionSettings.pitLossSeconds ?? (strategy.rules.minPitSeconds ?? 60),
    } : projectionSettings,mode==='sim',mode==='sim'?[]:raceAddons.penalties
  ),[data,mode,strategy.rules.minPitStops,strategy.rules.raceMinutes,strategy.rules.minPitSeconds,simulation?.timeMs,projectionSettings,raceAddons.penalties])
  const projectedNeighbors = neighboringProjected(projection.rows,selectedKart)
  const projectedCategory = categoryProjectedNeighbors(projection.rows,selectedKart,raceAddons.kartClasses)
  const projectedRivalKarts = projection.rows.flatMap(r=>projectedNeighbors.ours&&Math.abs(r.predictedPosition-projectedNeighbors.ours.predictedPosition)<=2&&r.kart!==selectedKart?[r.kart]:[])
  const previousLap = data.lapHistory.filter(l=>l.kart===selectedKart && isPlausibleLapMs(l.durationMs)).slice(-2)
  const lastLapDeltaMs = previousLap.length===2? previousLap[1].durationMs-previousLap[0].durationMs : null
  const lastMs = mine?.lastLap ? parseLapTime(mine.lastLap) : null
  const bestMs = mine?.bestLap ? parseLapTime(mine.bestLap) : null
  const lastVsBest = lastMs === null || bestMs === null ? null : lastMs - bestMs
  const feedHealth=timingHealth(mode,connected,lastReceivedAt,now,data.racers.length)
  const liveFresh=feedHealth.fresh
  const lastAge=feedHealth.ageMs
  // Start tracking automatically when the team's kart is first seen in a genuinely live
  // racing session. The receiver's timestamp is a lower bound, NOT the official start.
  useEffect(()=>{
    if(!shouldAutoStartTurn({isLive:mode==='live',finished:raceFinished,fresh:liveFresh,
      racePhase:activeRacePhase(selectedSession,phases.current,data.meta),hasKart:!!mine,
      turns:drivers.turns,pitActive:pitVisits.some(p=>p.exitedAt===undefined)}))return
    const at=Date.now()
    setDrivers(current=>{
      if(current.turns.length)return current
      const suggested=proposedDriver(strategy.plan,current.names,0)
      return {...current,turns:[{driver:suggested.name,startedAt:at,source:'estimated',
        ...(suggested.source!=='unconfirmed'&&current.accountLinks?.[suggested.name]?{accountId:current.accountLinks[suggested.name]}:{})}]}
    })
  },[mode,raceFinished,liveFresh,selectedKart,mine?.kart,selectedSession?.id,phases.current,data.meta?.sessionId,drivers.turns.length,pitVisits,strategy.plan])
  // When the feed exposes only a cumulative pit count, infer a boundary on an
  // observed +1 change. It is not a measured entry/exit or a verified driver swap.
  useEffect(()=>{
    const context=`${activeRace.id}:${universal.activeSessionId??'unassigned'}:${data.meta?.sessionId??''}:${selectedKart}`
    const count=mine?.pitCount
    if(mode!=='live'||raceFinished||!liveFresh||!data.meta?.sessionId||!selectedKart||
       typeof count!=='number'||typeof mine?.inPit==='boolean'){
      lastPitCounter.current=null
      return
    }
    const previous=lastPitCounter.current
    lastPitCounter.current={key:context,value:count}
    // Providers with explicit inPit booleans already use the pit transition flow.
    // Avoid a second synthetic split for the same pit when both signals exist.
    if(typeof mine?.inPit==='boolean'||!previous||previous.key!==context||!pitCountAdvanced(previous.value,count))return
    const at=Date.now()
    setDrivers(previous=>{
      if(!previous.turns.length||!previous.turns.some(t=>t.endedAt===undefined))return previous
      const next=proposedDriver(strategy.plan,previous.names,previous.turns.length)
      return {...previous,turns:[...stopOpenTurnsAtFinish(previous.turns,at),
        {driver:next.name,startedAt:at,source:'estimated',
          ...(next.source!=='unconfirmed'&&previous.accountLinks?.[next.name]?{accountId:previous.accountLinks[next.name]}:{})}]}
    })
  },[mode,raceFinished,liveFresh,activeRace.id,universal.activeSessionId,data.meta?.sessionId,selectedKart,mine?.pitCount,mine?.inPit,strategy.plan])
  // In live mode never show a passage-based gap when the timing feed is stale.
  const proximity = mode==='live'&&!feedHealth.mayUseLivePosition?null:passageNeighbors(data, selectedKart, mode === 'sim' && simulation ? simulatedNow(simulation) : now)
  const rivalKarts = [...new Set([...(projectedRivalKarts.length ? projectedRivalKarts : directRivalKarts(racers,selectedKart,[])),...followedRivals,...(proximity?.ahead?[proximity.ahead.kart]:[]),...(proximity?.behind?[proximity.behind.kart]:[])])]
  const pace = useMemo(() => paceSummary(data.lapHistory, selectedKart, 5), [data.lapHistory, selectedKart])
  const paceReadout = useMemo(() => pace ? paceInsight(pace) : null, [pace])
  const timingNow = mode === 'sim' && simulation ? simulatedNow(simulation) : now
  const traffic=useMemo(()=>mode==='live'||mode==='sim'?analyzeTraffic({laps:data.lapHistory,passages:data.passages,kart:selectedKart,now:timingNow}):null,[data.lapHistory,data.passages,selectedKart,mode,timingNow])
  const lapRank = useMemo(() => mine ? lapPerformance(data.lapHistory, selectedKart, mine, 5) : null, [data.lapHistory, selectedKart, mine])
  const frontPace = proximity?.ahead ? rivalPaceText(compareRivalPace(data.lapHistory, selectedKart, proximity.ahead.kart, timingNow), 'ahead') : null
  const rearPace = proximity?.behind ? rivalPaceText(compareRivalPace(data.lapHistory, selectedKart, proximity.behind.kart, timingNow), 'behind') : null
  
  const previewPlan=useMemo(()=>{
    if(strategy.plan.length)return strategy.plan
    return generatePlan(strategy.rules,drivers.names).plan
  },[strategy.plan,strategy.rules,drivers.names])
  const autoTimeline=useMemo(()=>projectRaceStints({plan:previewPlan,rules:strategy.rules,
    timeLeftSeconds:mode==='live'?data.meta?.timeLeftSeconds??null:null,finished:raceFinished}),
    [previewPlan,strategy.rules,data.meta?.timeLeftSeconds,mode,raceFinished])
  const stintHistory = mode === 'sim' && simulation ? simulation.stints : drivers.turns
  const stintDetails = useMemo(() => stintSummaries(stintHistory, data.lapHistory, selectedKart, timingNow), [stintHistory, data.lapHistory, selectedKart, timingNow])
  const pits = pitOverview(mode === 'sim' && simulation ? simulation.pitVisits : pitVisits, mode === 'sim' && simulation ? simulatedNow(simulation) : now, strategy.rules.minPitSeconds, strategy.rules.minPitStops)
  const oracle = useMemo(() => mode === 'sim' && simulation ? comparePitWindows(simulation) : null, [mode, simulation])
  const myNotices = data.raceControl.filter(notice => notice.kart === selectedKart)
  const rivalNotices = data.raceControl.filter(notice => notice.kart !== selectedKart && notice.kart !== null && rivalKarts.includes(notice.kart))
  const shownNotices = raceControlFilter === 'mine' ? myNotices : raceControlFilter === 'rivals' ? rivalNotices : data.raceControl
  // Não repetir alertas de eventos antigos.
  useEffect(() => {
    const {seen,alert:event} = reconcileRaceNotices(knownNotices.current, data.raceControl, selectedKart, rivalKarts)
    knownNotices.current = seen
    if (!event || (mode !== 'sim' && mode !== 'live')) return
    const ours = event.kart === selectedKart
    setRaceFlash({id:`${event.id}-${Date.now()}`,type:event.type as 'warning'|'penalty',message:event.message,kart:event.kart!,ours})
    setNoticeAlert(`${ours?'NOSSA EQUIPA':(data.racers.find(r=>r.kart===event.kart)?.name||`Kart #${event.kart}`)+` · Kart #${event.kart}`} · ${noticeTypeLabel(event.type)}: ${event.message}`)
    playSignal(event.type as 'warning'|'penalty')
  }, [data.raceControl, selectedKart, rivalKarts.join(','), mode])

  const warningCount = myNotices.filter(notice => notice.type === 'warning').length
  const penaltyCount = myNotices.filter(notice => notice.type === 'penalty').length
  const active = [...drivers.turns].reverse().find(turn => turn.endedAt === undefined)
  const lastTurn=drivers.turns[drivers.turns.length-1]
  const shownTurn=raceFinished?lastTurn:active
  const effectiveStintNow=raceFinished?(finishAt??now):now
  const turnMs = shownTurn ? Math.max(0, (shownTurn.endedAt??effectiveStintNow) - shownTurn.startedAt) : 0
  const maxStint = strategy.rules.maxStintMinutes
  const minStint = strategy.rules.minStintMinutes
  const turnLimitMs = maxStint === null ? null : maxStint * 60_000
  const turnRatio = turnLimitMs && turnLimitMs > 0 ? Math.min(100, (turnMs / turnLimitMs) * 100) : 0
  const remaining = turnLimitMs === null ? null : Math.max(0, turnLimitMs - turnMs)
  const turnWarning = !!active && turnLimitMs !== null && turnLimitMs > 0 && turnRatio >= 90
  const turnExceeded = !!active && turnLimitMs !== null && turnMs > turnLimitMs
  const nextPlanned = strategy.plan[drivers.turns.length]
  
  const simulatedTurn = mode === 'sim' && simulation !== null
  const hudDriver = simulatedTurn ? simulation!.driverNames[simulation!.driverIndex] : (shownTurn?.driver || null)
  const hudElapsed = simulatedTurn ? Math.max(0, simulation!.timeMs - simulation!.driverStartedMs) : turnMs
  const stintStartedAt = simulatedTurn ? simulation!.epochMs+simulation!.driverStartedMs : shownTurn?.startedAt ?? null
  const lapSummary=useMemo(()=>lapOverview(racers,data.lapHistory,selectedKart,stintStartedAt),[racers,data.lapHistory,selectedKart,stintStartedAt])
  const hudStintIndex = simulatedTurn ? simulation!.turnCount - 1 : drivers.turns.length - 1
  const hudPlannedStint = strategy.plan[hudStintIndex]
  const hudPlannedMinutes = hudDriver && hudPlannedStint?.driver === hudDriver ? hudPlannedStint.minutes : null
  const hudResult = computeStintHud({
    driver: hudDriver, elapsedMs: hudElapsed, plannedMinutes: hudPlannedMinutes,
    minMinutes: minStint, maxMinutes: maxStint,
    inPit: Boolean(pits.active),finished:raceFinished,
  })
  const recentOurLaps=data.lapHistory.filter(l=>l.kart===selectedKart).map(l=>l.durationMs)
  const referenceLap=medianRaceLap(recentOurLaps,bestMs)
  const limitLeft = maxStint === null || !hudDriver ? null : maxStint*60_000 - hudElapsed
  const alertStage=stintAlertStage(limitLeft,referenceLap.ms)
  const waitingPit=[...pitVisits].reverse().find(p=>p.source==='live'&&!p.driverConfirmed)
  
  const copilotRules=mode==='sim'?{
    ...strategy.rules,
    raceMinutes:strategy.rules.raceMinutes??420,
    minStintMinutes:strategy.rules.minStintMinutes??15,
    maxStintMinutes:strategy.rules.maxStintMinutes??45,
    minPitStops:strategy.rules.minPitStops??6,
    minPitSeconds:strategy.rules.minPitSeconds??60,
  }:strategy.rules
  
  const copilot = buildCopilot({
    mode, timingFresh:liveFresh, liveAgeMs:lastAge, hasKart:!!mine,
    phase: mode==='sim'?'race':activeRacePhase(selectedSession,phases.current,mode==='live'?data.meta:undefined), rules:copilotRules,
    activeDriver:hudDriver, elapsedMs:hudDriver?hudElapsed:null,
    lapMs:referenceLap.ms,
    raceRemainingMs:mode==='sim' && simulation
      ?Math.max(0,copilotRules.raceMinutes!*60000-simulation.timeMs)
      :mode==='live' && data.meta?.timeLeftSeconds!=null ?data.meta.timeLeftSeconds*1000:null,
    completedPits:pits.completed,pitActive:!!pits.active,pitElapsedMs:pits.active?pits.currentMs:null,
    waitingForDriver:!!waitingPit,
    driverNames:mode==='sim' && simulation?simulation.driverNames:drivers.names,
    turns:stintHistory,
    plannedNextDriver:mode==='sim'&&simulation?simulation.driverNames[(simulation.driverIndex+1)%simulation.driverNames.length]:nextPlanned?.driver||null,
    now:timingNow, penalties:mode==='sim'?penaltyCount:Math.max(penaltyCount,pendingPenalties.length), warnings:warningCount, pace, traffic,
    projection:projection.rows.length?projection:null, selectedKart,lapConfidence:referenceLap.confidence,
    rivalBattles:projectedNeighbors.ours ? ([
      ...(projectedCategory.ours && projectedCategory.ahead?[{side:'ahead' as const,row:projectedCategory.ahead,category:true}]:[]),
      ...(projectedCategory.ours && projectedCategory.behind?[{side:'behind' as const,row:projectedCategory.behind,category:true}]:[]),
      ...(projectedNeighbors.ahead?[{side:'ahead' as const,row:projectedNeighbors.ahead,category:false}]:[]),
      ...(projectedNeighbors.behind?[{side:'behind' as const,row:projectedNeighbors.behind,category:false}]:[])
    ].filter((entry,i,list)=>list.findIndex(other=>other.row.kart===entry.row.kart)===i)
    .map(entry=>({side:entry.side,name:entry.category?`${entry.row.name} (${projectedCategory.category})`:entry.row.name,kart:entry.row.kart,
        position:entry.row.predictedPosition,gap:projectedGap(entry.row,projectedNeighbors.ours!),
        remainingPits:entry.row.remainingPits,
        paceDifferenceMs:compareRivalPace(data.lapHistory,selectedKart,entry.row.kart,timingNow)?.differenceMs??null}))) : []
  })

  // Guarda amostras regularmente, mesmo com mensagens frequentes.
  useEffect(()=>{
    const isTiming=(mode==='live'||mode==='import')&&data.racers.length>0
    const manualActivity=mode==='empty'&&(drivers.turns.length>0||pitVisits.length>0||raceAddons.penalties.length>0)
    if(!isTiming&&!manualActivity){archivePending.current=null;return}
    const sessionId=(selectedSession?.id??'unassigned')+(data.meta?.sessionId?`--${data.meta.sessionId}`:'')
    archivePending.current={raceId:activeRace.id,raceName:activeRace.name,
      sessionId:sessionId==='unassigned'&&manualActivity?'manual':sessionId,
      sessionName:selectedSession?.name||data.session||'Sessão sem nome',
      track:activeRace.track||data.track,source:mode==='live'?'live':mode==='import'?'import':'manual',
      selectedKart,teamName:activeRace.teamName||'',at:Date.now(),
      isFinished:data.meta?.isFinished===true,timing:data,turns:drivers.turns,pits:pitVisits,addonSnapshot:raceAddons}
  },[mode,data,activeRace.id,activeRace.name,activeRace.track,activeRace.teamName,
     selectedSession?.id,selectedSession?.name,selectedKart,drivers.turns,pitVisits,raceAddons])
  useEffect(()=>{
    function flush(){
      const payload=archivePending.current
      if(!payload)return
      archivePending.current=null
      void archiveSession(payload).then(()=>setArchiveError('')).catch((e:unknown)=>setArchiveError(e instanceof Error?e.message:'Falhou o arquivo local.'))
    }
    const interval=window.setInterval(flush,2500)
    return ()=>{window.clearInterval(interval);flush()}
  },[])

  // Cada aviso de stint só toca uma vez.
  useEffect(()=>{
    const key=`${activeRace.id}:${mode}:${simulatedTurn ? simulation?.turnCount : active?.startedAt || 'none'}`
    if(stintNotified.current.key!==key){stintNotified.current={key,priority:0};setStintBanner(null)}
    if(raceFinished||!hudDriver||pits.active||!soundOn && alertStage==='none')return
    const priority=stintStagePriority[alertStage]
    if(priority>stintNotified.current.priority){
      stintNotified.current.priority=priority
      setStintBanner({stage:alertStage,remainingMs:limitLeft??0,lapMs:referenceLap.ms})
      if(mode==='live'||mode==='sim')playSignal(priority>=3?'penalty':'warning')
    }
  },[activeRace.id,mode,simulatedTurn,simulation?.turnCount,active?.startedAt,hudDriver,alertStage,pits.active,referenceLap.ms,limitLeft,raceFinished])

  // O contador de pits não confirma uma entrada.
  useEffect(()=>{
    // A reconnect or a stale feed MUST NOT be interpreted as a fresh pit transition.
    if(mode!=='live'||!liveFresh||raceFinished||!data.meta?.sessionId||!selectedKart){lastPitObservation.current=null;return}
    const racer=data.racers.find(r=>r.kart===selectedKart)
    if(!racer||typeof racer.inPit!=='boolean'||!data.meta.hasPits)return
    const current={kart:racer.kart,inPit:racer.inPit,pitCount:racer.pitCount,lastPassing:racer.lastPassing}
    const previous=lastPitObservation.current
    const action=previous&&previous.raceId===activeRace.id&&previous.session===data.meta.sessionId?pitTransition(previous.value,current):null
    lastPitObservation.current={raceId:activeRace.id,session:data.meta.sessionId,value:current}
    if(!action)return
    const at=Date.now() // reception timestamp; feed has no verified pit entry/exit timestamp
    if(action==='enter'){
      // A manually registered pit is already authoritative: don't duplicate it or end the driver twice.
      if(pits.active)return
      setPitVisits(visits=>visits.some(p=>p.exitedAt===undefined)?visits:[...visits,{id:`rf-${activeRace.id}-${at}`,enteredAt:at,source:'live'}])
      setDrivers(d=>({...d,turns:d.turns.map(t=>t.endedAt===undefined?{...t,endedAt:at}:t)}))
      setPitConfirmDriver(strategy.plan[drivers.turns.length]?.driver||drivers.names.find(n=>n!==active?.driver)||drivers.names[0]||'')
      setPitConfirmOpen(true)
    }else if(action==='exit'){
      const openVisit=[...pitVisits].reverse().find(p=>!p.exitedAt)
      if(openVisit){
        setPitVisits(visits=>visits.map(p=>p.id===openVisit.id?{...p,exitedAt:at}:p))
        if(openVisit.source==='manual'){
          // Manually created visit: never manufacture a replacement driver.
          // Preserve the exit receipt and ask which pilot actually started the new stint.
          setPendingManualPitStartAt(at)
          setNextDriver(strategy.plan[drivers.turns.length]?.driver||drivers.names[0]||'')
          setShowSwap(true)
        }else{
          setDrivers(d=>({...d,turns:[...d.turns,{driver:openVisit.driverConfirmed||'Piloto por confirmar',startedAt:at,...(openVisit.driverConfirmed&&drivers.accountLinks?.[openVisit.driverConfirmed]?{accountId:drivers.accountLinks[openVisit.driverConfirmed]}:{})}]}))
        }
      }
    }
  },[mode,raceFinished,liveFresh,data,selectedKart,activeRace.id])

  // Só celebrar quando o nosso kart terminar.
  useEffect(()=>{
    if(!data.meta?.sessionId||!selectedKart)return
    const hasOurFinishPass=data.meta.newFinishKarts?.includes(selectedKart)===true
    const already=localStorage.getItem(CELEBRATED_STORE+activeRace.id+':'+data.meta.sessionId)==='1'
    if(!shouldCelebrate({sessionFinished:data.meta.isFinished||activeRace.status==='finished',oursCrossed:hasOurFinishPass,alreadyCelebrated:already,live:mode==='live'}))return
    localStorage.setItem(CELEBRATED_STORE+activeRace.id+':'+data.meta.sessionId,'1')
    const our=data.racers.find(r=>r.kart===selectedKart)
    setCelebration({position:our?.position??null,team:our?.name||`Kart #${selectedKart}`})
  },[data,selectedKart,activeRace.id,activeRace.status,mode])
  function confirmLivePit(name:string){
    if(!name||!waitingPit)return
    const visit=waitingPit
    setPitVisits(all=>all.map(p=>p.id===visit.id?{...p,driverConfirmed:name}:p))
    if(visit.exitedAt!==undefined){
      setDrivers(d=>({...d,turns:d.turns.map(t=>t.startedAt===visit.exitedAt&&t.driver==='Piloto por confirmar'?{...t,driver:name,...(d.accountLinks?.[name]?{accountId:d.accountLinks[name]}:{})}:t)}))
    }
    setPitConfirmOpen(false);setPitConfirmDriver('')
  }
  function openExtras(){
    if(mode==='sim'){setNoticeAlert('Sai do simulador para gerir penalizações e categorias reais.');return}
    setExtrasOpen(true)
  }
  function handleCopilotAction(kind:CopilotActionKind){
    if(kind==='confirm'){
      if(!waitingPit)return
      setPitConfirmDriver(waitingPit.driverConfirmed||strategy.plan[drivers.turns.length-1]?.driver||drivers.names[0]||'')
      setPitConfirmOpen(true)
    }else if(kind==='pit')setPitsOpen(true)
    else if(kind==='driver')launchTurn()
    else if(kind==='timing'){
      if(mode==='live')setSettingsOpen(true)
      else openSetup('identity')
    }else if(kind==='plan')setView('strategy')
    else if(kind==='details')setView('strategy')
  }
  function applyCopilotPlan(plan:PlannedStint[]):boolean{
    if(mode==='sim'||!active)return false
    const old=new Set(validateStrategy(strategy,drivers.names))
    const issues=validateStrategy({...strategy,plan},drivers.names).filter(message=>!old.has(message))
    if(issues.length){setNoticeAlert(`Copilot: alteração recusada. ${issues[0]}`);return false}
    setStrategy(s=>({...s,plan}))
    return true
  }

  function openStintFromHud() {
    setView('race')
    setMobileDetails(true)
    setFocusMode(false)
    window.setTimeout(() => document.getElementById('pitmaster-driver-management')?.scrollIntoView({behavior:'smooth',block:'center'}), 40)
  }

  function armAudio() {
    if (soundRef.current) {
      if (soundRef.current.state === 'suspended') void soundRef.current.resume().catch(()=>{})
      return
    }
    try {
      const AudioCtor = window.AudioContext
      if (!AudioCtor) return
      soundRef.current = new AudioCtor()
      void soundRef.current.resume().catch(()=>{})
    } catch { /* Web Audio might not be supported */ }
  }
  function playSignal(kind: 'warning'|'penalty') {
    if (!soundOn || !soundRef.current || soundRef.current.state !== 'running') return
    try {
      const ctx = soundRef.current
      const notes = kind === 'penalty' ? [440,340,440] : [680,570]
      const start = ctx.currentTime + 0.02
      notes.forEach((frequency,index)=>{
        const osc=ctx.createOscillator(), gain=ctx.createGain()
        osc.type = kind === 'penalty' ? 'sawtooth' : 'sine'
        osc.frequency.value = frequency
        const at=start+index*(kind === 'penalty' ? 0.23 : 0.2)
        gain.gain.setValueAtTime(0.0001,at)
        gain.gain.exponentialRampToValueAtTime(kind==='penalty'?0.055:0.035,at+0.022)
        gain.gain.exponentialRampToValueAtTime(0.0001,at+0.17)
        osc.connect(gain);gain.connect(ctx.destination)
        osc.start(at);osc.stop(at+0.19)
      })
    } catch { /* Sound must never interrupt timing */ }
  }

  function disconnect() {
    lastPitObservation.current=null
    liveGeneration.current += 1
    raceConnection.current?.disconnect()
    raceConnection.current = null
    setConnected(false)
  }
  function connect() {
    disconnect()
    knownNotices.current = null
    setData(emptyTiming)
    setSimulation(null)
    setMode('live')
    setLastReceivedAt(null)
    setLastMessage('')
    setConnectionError('')
    const provider = activeRace.provider
    const address = activeRace.sourceUrl.trim()
    const generation = liveGeneration.current
    try {
      raceConnection.current = connectTiming(provider, address, {
        onState: (result, instant, raw) => {
          if (generation !== liveGeneration.current) return
          setLastReceivedAt(instant)
          setLastMessage(raw.slice(0, 1800))
          setData(result)
        },
        onStatus: (isOnline, message) => {
          if (generation !== liveGeneration.current) return
          setConnected(isOnline)
          if(!isOnline)lastPitObservation.current=null
          // A successful connection is a status, never a red error banner.
          setConnectionError(isOnline?'':message||'')
        }
      })
    } catch (error) { setConnectionError(error instanceof Error ? error.message : String(error)) }
  }
  function persistWorkspace() {
    if(mode==='sim') return // sandbox selections never overwrite the real race
    try { localStorage.setItem(WORKSPACE_PREFIX + activeRace.id, JSON.stringify({
      raceId: activeRace.id, drivers, strategy, pitVisits, followedRivals, selectedKart
    })) } catch { /* browser quota */ }
  }
  function selectRace(id: string) {
    setMobileDetails(false)
    simulationOrigin.current=null
    const next = collection.races.find(r => r.id === id)
    if (!next) return
    if (next.id === activeRace.id) { setView('race'); setFocusMode(false); return }
    persistWorkspace()
    disconnect()
    const loaded=restoreWorkspace(localStorage.getItem(WORKSPACE_PREFIX+next.id),next.id,next.kart)
    const u=restoreUniversalRace(localStorage.getItem(UNIVERSAL_PREFIX+id),id)
    const ops=readRaceSessionOps(next.id)
    const sessionRules=u.activeSessionId?u.sessions.find(session=>session.id===u.activeSessionId)?.rules??{...EMPTY_RULES}:loaded.strategy.rules
    setDrivers({...loaded.drivers,turns:ops?.turns??(u.activeSessionId?[]:loaded.drivers.turns)})
    setStrategy({...loaded.strategy,plan:ops?.plan??(u.activeSessionId?[]:loaded.strategy.plan),rules:ops?.rules??sessionRules})
    setPitVisits(ops?.pits??(u.activeSessionId?[]:loaded.pitVisits))
    setPhases(readPhases(localStorage.getItem(PHASES_STORE+id)))
    setRaceAddons(restoreAddons(localStorage.getItem(addonsKey(id,u.activeSessionId)),id,u.activeSessionId))
    setUniversal(u)
    setQualSnapshots(loadQualificationSnapshots(id,u.activeSessionId))
    lastPitObservation.current=null;setPitConfirmOpen(false);setCelebration(null)
    setFollowedRivals(loaded.followedRivals); setSelectedKart(loaded.selectedKart || next.kart)
    setProjectionSettings(savedProjection(id))
    setRankingMode('official')
    setRacesActive(id)
    knownNotices.current = null; setRaceFlash(null)
    setSimulation(null); setData(emptyTiming); setMode('empty'); setImportMessage('')
    setUrl(next.sourceUrl); setLastReceivedAt(null); setConnectionError('')
    setView('race')
  }
  function setRacesActive(id: string) { setCollection(c => ({...c, activeId:id})) }
  async function makeRace() {
    if(selectedTeam!=='personal'&&!canEditTeam){window.alert('Só responsáveis e gestores podem criar provas nesta equipa.');return}
    const next = createRace(`race-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)
    if(selectedTeam!=='personal'){
      try{await createTeamRace(selectedTeam,{...next,teamId:selectedTeam,teamName:teams.find(t=>t.id===selectedTeam)?.name||''},userId)}
      catch(error){window.alert(error instanceof Error?error.message:'Não foi possível publicar esta prova.');return}
      next.teamId=selectedTeam;next.teamName=teams.find(t=>t.id===selectedTeam)?.name||''
    }
    setMobileDetails(false)
    simulationOrigin.current=null
    persistWorkspace()
    disconnect()
    setCollection(c => ({activeId:next.id, races:[...c.races,next]}))
    setProjectionSettings({remainingMinutes:null,pitLossSeconds:null})
    const workspace = newWorkspace(next.id)
    setDrivers(workspace.drivers);setStrategy(workspace.strategy);setPitVisits([]);setPhases(readPhases(null));setRaceAddons(restoreAddons(null,next.id,null));setUniversal(restoreUniversalRace(null,next.id));setQualSnapshots({});lastPitObservation.current=null;setPitConfirmOpen(false);setCelebration(null)
    setFollowedRivals([]);setSelectedKart('')
    knownNotices.current = null; setRaceFlash(null)
    setSimulation(null);setData(emptyTiming);setMode('empty');setImportMessage('');setUrl('')
    setLastReceivedAt(null);setView('race')
  }
  async function duplicateRace() {
    if(activeRace.teamId&&!canEditActiveRace){window.alert('Não tens permissão para duplicar esta prova da equipa.');return}
    simulationOrigin.current=null
    persistWorkspace()
    disconnect()
    const copy={...activeRace,id:`race-${Date.now()}-${Math.random().toString(36).slice(2,8)}`,name:`${activeRace.name} · Cópia`,sourceUrl:'',kart:'',status:'preparation' as const,createdAt:Date.now()}
    if(copy.teamId){
      try{await createTeamRace(copy.teamId,copy,userId)}
      catch(err){window.alert(err instanceof Error?err.message:'Erro ao duplicar prova na cloud.');return}
    }
    const cloned={...newWorkspace(copy.id),drivers:{...drivers,turns:[]},strategy:{rules:{...strategy.rules},plan:[]},selectedKart:'',followedRivals:[]}
    try{localStorage.setItem(WORKSPACE_PREFIX+copy.id,JSON.stringify(cloned))}catch{/* quota */}
    setCollection(c=>({activeId:copy.id,races:[...c.races,copy]}))
    setUniversal({...universal,raceId:copy.id,sessions:universal.sessions.map(session=>({...session,status:'planned',rules:{...session.rules}})),activeSessionId:universal.activeSessionId,changes:[]})
    setRaceAddons({...raceAddons,raceId:copy.id,penalties:[]})
    setDrivers(cloned.drivers);setStrategy(cloned.strategy);setPitVisits([]);setFollowedRivals([]);setPhases(readPhases(null));setQualSnapshots({});lastPitObservation.current=null;setPitConfirmOpen(false);setCelebration(null)
    setSelectedKart(copy.kart);setProjectionSettings({remainingMinutes:null,pitLossSeconds:null})
    setSimulation(null);setData(emptyTiming);setMode('empty');setView('race');setUrl('')
    knownNotices.current=null;setRaceFlash(null);setLastReceivedAt(null)
  }
  // Criar uma fase planeada NUNCA altera a sessão em acompanhamento nem limpa dados live.
  function addUniversalSession(kind:SessionKind|null):string{
    const id=`session-${Date.now()}-${Math.random().toString(36).slice(2,7)}`
    setUniversal(prev=>planSession(prev,id,kind))
    return id
  }
  function moveUniversalSession(id:string,direction:-1|1){setUniversal(prev=>moveSession(prev,id,direction))}
  function removeUniversalSession(id:string){
    const target=universal.sessions.find(s=>s.id===id)
    if(!target||target.id===universal.activeSessionId||target.status!=='planned')return
    if(!window.confirm(`Remover a sessão planeada «${target.name}» da estrutura da prova?`))return
    setUniversal(prev=>deleteSession(prev,id))
  }
  function activateUniversalSession(id:string):boolean{
    if(id===universal.activeSessionId)return true
    const target=universal.sessions.find(s=>s.id===id)
    if(!target||target.status==='finished')return false
    if((mode==='live'||connected||pitVisits.length>0||drivers.turns.length>0) && !window.confirm(`Ativar «${target.name}»?\n\nEsta ação desliga o Live Timing atual e carrega os registos da sessão selecionada. Os dados já registados serão preservados.`))return false
    selectUniversalSession(id)
    return true
  }
  function selectUniversalSession(id:string){
    if(universal.activeSessionId===id)return
    if(mode!=='sim')try {localStorage.setItem(sessionOpsKey(activeRace.id,universal.activeSessionId),JSON.stringify(makeSessionOps(activeRace.id,universal.activeSessionId,drivers.turns,pitVisits,strategy.plan,strategy.rules)))}catch{}
    const ops=restoreSessionOps(localStorage.getItem(sessionOpsKey(activeRace.id,id)),activeRace.id,id)
    setDrivers(d=>({...d,turns:ops?.turns??[]}));setPitVisits(ops?.pits??[]);setStrategy(s=>({...s,plan:ops?.plan??[],rules:ops?.rules??universal.sessions.find(session=>session.id===id)?.rules??{...EMPTY_RULES}}))
    setMobileDetails(false)
    
    disconnect();setSimulation(null);setMode('empty');setData(emptyTiming)
    setLastReceivedAt(null);setConnectionError('')
    setQualSnapshots(loadQualificationSnapshots(activeRace.id,id))
    setRaceAddons(restoreAddons(localStorage.getItem(addonsKey(activeRace.id,id)),activeRace.id,id))
    setUniversal(prev=>activateSession(prev,id))
  }
  function updateUniversalSession(id:string,patch:Partial<Pick<UniversalSession,'name'|'kind'|'status'|'durationMinutes'|'kart'>>){
    setUniversal(prev=>editSession(prev,id,patch))
  }
  function updateRace(profile: RaceProfile) {
    if (profile.id !== activeRace.id) return
    setCollection(c => updateProfile(c, profile))
    setUrl(profile.sourceUrl)
    if (profile.kart !== activeRace.kart) setSelectedKart(profile.kart)
  }
  async function removeRace(id: string) {
    const victim=collection.races.find(r=>r.id===id)
    if(!victim||!window.confirm(`Eliminar a prova «${victim.name}» e os dados locais associados neste dispositivo?\n\nEsta operação é irreversível. Faz um backup antes, se quiseres preservar os resultados.\n\nNota: não elimina automaticamente salas já partilhadas na cloud.`))return
    if(victim.teamId){
      if(!canManageTeam(teamMembers,victim.teamId,userId)){window.alert('Não tens permissão para apagar provas desta equipa.');return}
      try{await removeTeamRace(victim.id)}catch(err){window.alert(err instanceof Error?err.message:'Não foi possível apagar a prova na cloud.');return}
    }
    const deletingCurrent=id===activeRace.id
    if(deletingCurrent){simulationOrigin.current=null;disconnect();archivePending.current=null}
    try { await removeArchivedRace(id) }
    catch(error){window.alert(`Não foi possível apagar o arquivo local. A prova foi mantida. ${error instanceof Error?error.message:''}`);return}
    const updated=removeRaceFromCollection(collection,id,`race-${Date.now()}-nova`)
    const next=updated.races.find(r=>r.id===updated.activeId)!
    try {
      const keys=[WORKSPACE_PREFIX+id,PROJECTION_STORE+id,UNIVERSAL_PREFIX+id,PHASES_STORE+id]
      keys.forEach(key=>localStorage.removeItem(key))
      const prefixes=[addonsKey(id,null).split('--')[0]+'--',SESSION_OPS_PREFIX+encodeURIComponent(id)+'--',QUAL_SNAPSHOTS_STORE+id,CELEBRATED_STORE+id]
      for(let i=localStorage.length-1;i>=0;i--){const key=localStorage.key(i);if(key&&prefixes.some(prefix=>key.startsWith(prefix)))localStorage.removeItem(key)}
      for(let i=sessionStorage.length-1;i>=0;i--){const key=sessionStorage.key(i);if(key?.startsWith(`pitmaster-cloud-room-v2-${id}:`))sessionStorage.removeItem(key)}
    } catch { /* dados locais */ }
    if(!deletingCurrent){setCollection(updated);return}
    const loaded = restoreWorkspace(localStorage.getItem(WORKSPACE_PREFIX + next.id), next.id, next.kart)
    setCollection(updated);setDrivers(readRaceSessionOps(next.id)?{...loaded.drivers,turns:readRaceSessionOps(next.id)!.turns}:loaded.drivers)
    setStrategy(readRaceSessionOps(next.id)?{...loaded.strategy,plan:readRaceSessionOps(next.id)!.plan,rules:readRaceSessionOps(next.id)!.rules??loaded.strategy.rules}:loaded.strategy);setPitVisits(readRaceSessionOps(next.id)?.pits??loaded.pitVisits);setFollowedRivals(loaded.followedRivals)
    setPhases(readPhases(localStorage.getItem(PHASES_STORE+next.id)))
    {const u=restoreUniversalRace(localStorage.getItem(UNIVERSAL_PREFIX+next.id),next.id);setRaceAddons(restoreAddons(localStorage.getItem(addonsKey(next.id,u.activeSessionId)),next.id,u.activeSessionId))}
    setUniversal(restoreUniversalRace(localStorage.getItem(UNIVERSAL_PREFIX+next.id),next.id))
    setQualSnapshots(loadQualificationSnapshots(next.id,restoreUniversalRace(localStorage.getItem(UNIVERSAL_PREFIX+next.id),next.id).activeSessionId))
    lastPitObservation.current=null;setPitConfirmOpen(false);setCelebration(null)
    setSelectedKart(loaded.selectedKart || next.kart);setUrl(next.sourceUrl);setProjectionSettings(savedProjection(next.id))
    knownNotices.current = null; setRaceFlash(null)
    setSimulation(null);setData(emptyTiming);setMode('empty');openSetup('identity')
  }
  async function importFile(file: File) {
    if (file.size > 5_000_000) { setImportMessage('O ficheiro excede 5 MB.'); return }
    try {
      const parsed: unknown = JSON.parse(await file.text())
      const result = importTimingJSON(parsed)
      disconnect();knownNotices.current = null;setRaceFlash(null);setSimulation(null);setData(result.state);setMode('import');setConnected(false)
      setLastReceivedAt(null);setConnectionError('');setView('race')
      setImportMessage(`Importados ${result.state.racers.length} karts, ${result.state.lapHistory.length} voltas. ${result.warnings.slice(0,3).join(' ')}`)
    } catch (error) { setImportMessage(error instanceof Error ? error.message : 'Não foi possível importar o JSON.') }
  }
  function exitSimulation() {
    if (mode !== 'sim') return
    const origin=simulationOrigin.current
    simulationOrigin.current=null
    setSimulation(null)
    setFocusMode(false)
    setStintBanner(null)
    setRaceFlash(null)
    knownNotices.current=null
    setSettingsOpen(false)
    const restored=resumeAfterSimulation(origin)
    setMode(restored.mode)
    setData(restored.data ?? emptyTiming)
    if(restored.kart !== null)setSelectedKart(restored.kart)
    setConnectionError(restored.reconnectRequired?'Simulador fechado. Volta a ligar o Live Timing em Definições para retomar os dados reais.':'')
    setView('race')
  }
  function useSimulation() {
    if(mode!=='sim') simulationOrigin.current={mode,data,kart:selectedKart}
    disconnect()
    const kart = selectedKart && demo.racers.some(r=>r.kart===selectedKart) ? selectedKart : ''
    const simRacers=demo.racers.map(r=>r.kart===kart?{...r,name:activeRace.teamName?.trim()||'Nossa equipa (simulação)'}:r)
    const sim = createSimulation(simRacers, kart, drivers.names)
    knownNotices.current = null
    setRaceFlash(null)
    setSimulation(sim)
    setMode('sim');setData(sim.timing)
    setSelectedKart(kart);setLastReceivedAt(null);setConnectionError('');setSettingsOpen(false);setView('race')
  }
  function setSimScenario(scenario: SimulationScenario) {
    setSimulation(sim=>sim ? setSimulationScenario(sim,scenario) : sim)
  }
  function simIncident(type: 'warning' | 'penalty', target: string) {
    setSimulation(sim=>sim ? triggerSimulationIncident(sim,type,target) : sim)
  }
  function simPit() {
    setSimulation(sim=>sim ? triggerSimulationPit(sim) : sim)
  }
  function enterPit() {
    if(raceFinished)return
    if (mode === 'sim') { simPit(); return }
    if (pits.active) return
    const timestamp=Date.now()
    setPitVisits(visits=>[...visits,{id:`pit-${timestamp}`,enteredAt:timestamp,source:'manual'}])
    setDrivers(current=>({...current,turns:current.turns.map(turn=>turn.endedAt===undefined?{...turn,endedAt:timestamp}:turn)}))
  }
  function exitPit() {
    if(raceFinished)return
    if (mode === 'sim') return
    if (!pits.active) return
    if (pits.minTimeRemainingMs !== null && pits.minTimeRemainingMs > 0 &&
      !window.confirm(`A paragem está abaixo do mínimo regulamentar. Faltam ${formatPitDurationMs(pits.minTimeRemainingMs)}. Confirmar saída?`)) return
    const timestamp=Date.now()
    setPitVisits(visits=>visits.map(p=>p.exitedAt===undefined?{...p,exitedAt:timestamp}:p))
    // Start of following stint is confirmed by the pilot, but anchored to exit time.
    setPendingManualPitStartAt(timestamp)
    setNextDriver(strategy.plan[drivers.turns.length]?.driver||drivers.names[0]||'')
    setShowSwap(true)
  }
  function changeDriver(name: string) {
    if(raceFinished)return
    if (mode === 'sim') return
    if (!name) return
    if (active && minStint !== null && turnMs < minStint * 60_000 && !window.confirm(`O stint mínimo configurado é ${minStint} min. Este piloto só conduziu ${clock(turnMs)}. Confirmar a troca antecipada?`)) return
    const time = pendingManualPitStartAt??Date.now()
    setDrivers(d => ({
      ...d,
      turns: [...d.turns.map(t => t.endedAt === undefined ? { ...t, endedAt: time } : t), { driver: name, startedAt: time, ...(d.accountLinks?.[name]?{accountId:d.accountLinks[name]}:{}) }]
    }))
    setPendingManualPitStartAt(null)
    setShowSwap(false)
    setNextDriver('')
  }
  function finishRaceManually(){
    if(mode==='sim'||raceFinished)return
    if(!window.confirm('Marcar esta sessão como terminada? O tempo do stint fica congelado e os turnos em aberto serão fechados.'))return
    const at=Date.now()
    try{localStorage.setItem(finishKey,String(at))}catch{}
    setFinishRevision(n=>n+1)
    setDrivers(current=>({...current,turns:stopOpenTurnsAtFinish(current.turns,at)}))
    if(selectedSession)setUniversal(current=>editSession(current,selectedSession.id,{status:'finished'}))
    else setCollection(current=>updateProfile(current,{...activeRace,status:'finished'}))
    setStintBanner(null)
  }
  function reopenRace(){
    if(mode==='sim'||!raceFinished)return
    if(!window.confirm('Reabrir esta sessão? O cronómetro não recupera períodos que não foram observados. Os stints já concluídos ficam fechados.'))return
    try{localStorage.removeItem(finishKey)}catch{}
    setFinishRevision(n=>n+1)
    if(selectedSession)setUniversal(current=>editSession(current,selectedSession.id,{status:'live'}))
    setCollection(current=>updateProfile(current,{...activeRace,status:'live'}))
  }
  function finishTurn() {
    if(raceFinished)return
    if (mode === 'sim') return
    if (active && minStint !== null && turnMs < minStint * 60_000 && !window.confirm(`O stint mínimo é ${minStint} min. Confirmar o fim antecipado do turno?`)) return
    const time = Date.now()
    setDrivers(d => ({ ...d, turns: d.turns.map(t => t.endedAt === undefined ? { ...t, endedAt: time } : t) }))
  }
  function launchTurn() {
    if(raceFinished){setStintsOpen(true);return}
    if (mode === 'sim') return
    setNextDriver(nextPlanned?.driver || drivers.names.find(name => name !== active?.driver) || drivers.names[0] || '')
    setShowSwap(true)
  }

  async function exportFullBackup(){
    try { saveBackupFile(await makeLocalBackup(localStorage)) }
    catch(error){window.alert(error instanceof Error?error.message:'Não foi possível exportar o backup.')}
  }
  async function importFullBackup(file:File){
    if(file.size>60_000_000){window.alert('O backup ultrapassa o limite de 60 MB.');return}
    try {
      const raw=JSON.parse(await file.text())
      if(!window.confirm('Restaurar este backup? As provas com o mesmo identificador serão substituídas neste navegador.'))return
      disconnect()
      const result=await restoreLocalBackup(raw,localStorage)
      window.alert(`Backup importado: ${result.keys} registos e ${result.sessions} sessões. A página será atualizada.`)
      window.location.reload()
    } catch(error){window.alert(error instanceof Error?error.message:'Não foi possível restaurar o backup.')}
  }
  function exportData() {
    const bundle = { version: 'pitmaster-0.24', exportedAt: new Date().toISOString(), race: activeRace,
      drivers, strategy, pitVisits, followedRivals, projectionSettings, phases, universal, qualSnapshots, raceAddons,
      timing: { title: data.title, session: data.session, track: data.track,
        racers: data.racers, lapHistory: data.lapHistory, passages: data.passages, raceControl: data.raceControl } }
    const blob=new Blob([JSON.stringify(bundle,null,2)],{type:'application/json'})
    const href=URL.createObjectURL(blob)
    const anchor=document.createElement('a')
    anchor.href=href;anchor.download=`pitmaster-backup-${new Date().toISOString().slice(0,10)}.json`
    document.body.appendChild(anchor);anchor.click();anchor.remove()
    window.setTimeout(()=>URL.revokeObjectURL(href),3000)
  }
  function resetRace() {
    if (!window.confirm('Reiniciar os dados operacionais desta prova? Serão apagados o regulamento, a estratégia, os turnos e o histórico de pits locais. Os nomes dos pilotos serão mantidos.')) return
    setStrategy(restoreStrategy(null))
    setDrivers(d => ({ ...d, turns: [] }))
    setFollowedRivals([])
    setPitVisits([])
    setPitConfirmOpen(false);setStintBanner(null);setCelebration(null)
  }
  function watchKart(kart: string) {
    setSelectedKart(kart)
    if (mode === 'sim') setSimulation(sim => sim ? { ...sim, selectedKart: kart } : sim)
    if(mode!=='sim') setCollection(c => updateProfile(c, { ...activeRace, kart }))
  }
  function stageDriver(name: string) {
    setNextDriver(name)
    setView('race')
    setShowSwap(true)
  }

  const insideRace = isRacePage(view)
  function collectSessionData(raceId:string):Record<string,string>{
    const prefixes=[SESSION_OPS_PREFIX+encodeURIComponent(raceId)+'--',ADDONS_PREFIX+encodeURIComponent(raceId)+'--']
    const result:Record<string,string>={}
    for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i)
      if(key&&prefixes.some(p=>key.startsWith(p))){const value=localStorage.getItem(key);if(value&&value.length<170000)result[key]=value}
    }
    return result
  }
  const teamPayload:TeamPayload={schema:1,universal,phases,drivers,strategy,pitVisits,raceAddons,selectedKart,followedRivals,
    sessionStorageData:collectSessionData(activeRace.id)}
  function applyTeamPayload(profile:RaceProfile,payload:TeamPayload){
    if(profile.id!==activeRace.id||!profile.teamId)return
    const validPrefixes=[SESSION_OPS_PREFIX+encodeURIComponent(profile.id)+'--',ADDONS_PREFIX+encodeURIComponent(profile.id)+'--']
    for(const [key,value] of Object.entries(payload.sessionStorageData||{})){
      if(typeof value==='string'&&value.length<170000&&validPrefixes.some(p=>key.startsWith(p))){try{localStorage.setItem(key,value)}catch{}}
    }
    const original=restoreWorkspace(JSON.stringify({raceId:profile.id,drivers:payload.drivers,strategy:payload.strategy,pitVisits:payload.pitVisits,selectedKart:payload.selectedKart,followedRivals:payload.followedRivals}),profile.id,profile.kart)
    const u=restoreUniversalRace(JSON.stringify(payload.universal),profile.id)
    const sid=u.activeSessionId
    setCollection(c=>updateProfile(c,profile))
    setUniversal(u);setPhases(readPhases(JSON.stringify(payload.phases)))
    const ops=restoreSessionOps(localStorage.getItem(sessionOpsKey(profile.id,sid)),profile.id,sid)
    setDrivers({...original.drivers,turns:ops?.turns??original.drivers.turns})
    setStrategy({...original.strategy,plan:ops?.plan??original.strategy.plan,rules:ops?.rules??original.strategy.rules})
    setPitVisits(ops?.pits??original.pitVisits)
    setRaceAddons(restoreAddons(JSON.stringify(payload.raceAddons),profile.id,sid))
    setFollowedRivals(original.followedRivals);setSelectedKart(original.selectedKart||profile.kart)
    setUrl(profile.sourceUrl)
  }
  function goToHub(destination: 'races' | 'calendar') {
    if (mode === 'sim') exitSimulation()
    setFocusMode(false);setMobileDetails(false)
    setView(destination)
  }
  function openRace(id: string) {
    selectRace(id)
    const item = collection.races.find(r => r.id === id)
    setView(item?'race':'races')
    setFocusMode(false)
  }

  const dashboardControls=(id:DashboardItem,label:string)=><div className="dashModuleTools" aria-label={`Organizar ${label}`}>
    <span className="dashDragGrip"><GripVertical size={17}/> {label} · arrastar</span>
    <div><button type="button" aria-label={`Subir ${label}`} disabled={dashboardOrder.indexOf(id)===0} onClick={()=>setDashboardOrder(v=>moveDashboard(v,id,-1))}><ArrowUp size={15}/></button>
    <button type="button" aria-label={`Descer ${label}`} disabled={dashboardOrder.indexOf(id)===dashboardOrder.length-1} onClick={()=>setDashboardOrder(v=>moveDashboard(v,id,1))}><ArrowDown size={15}/></button></div>
  </div>
  const heroProps=(id:HeroItem)=>({
    style:{order:heroOrder.indexOf(id)},draggable:layoutEditing,
    onDragStart:(e:DragEvent<HTMLElement>)=>{heroDragCard.current=id;e.stopPropagation();e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',id)},
    onDragOver:(e:DragEvent<HTMLElement>)=>{if(layoutEditing){e.stopPropagation();e.preventDefault()}},
    onDrop:(e:DragEvent<HTMLElement>)=>{e.preventDefault();e.stopPropagation();const source=heroDragCard.current;if(layoutEditing&&source){const next=heroOrder.filter(x=>x!==source);next.splice(next.indexOf(id),0,source);setHeroOrder(next)}heroDragCard.current=null},
    onDragEnd:(e:DragEvent<HTMLElement>)=>{e.stopPropagation();heroDragCard.current=null}
  })
  const cardProps=(id:DashboardItem)=>({
    className:`dashSortableModule ${layoutEditing?'isEditing':''}`,
    style:{order:dashboardOrder.indexOf(id)},draggable:layoutEditing,
    onDragStart:(e:DragEvent<HTMLElement>)=>{dragCard.current=id;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',id)},
    onDragOver:(e:DragEvent<HTMLElement>)=>{if(layoutEditing)e.preventDefault()},
    onDrop:(e:DragEvent<HTMLElement>)=>{e.preventDefault();const source=dragCard.current;if(layoutEditing&&source)setDashboardOrder(v=>reorderDashboard(v,source,id));dragCard.current=null},
    onDragEnd:()=>{dragCard.current=null}
  })

  return <div className={`app ${focusMode && view === 'race' ? 'focus-mode' : ''} ${!insideRace ? 'app--hub' : ''} ${view==='race'?'app--race':''} ${mobileDetails?'mobile-details-open':''} ${insideRace && (view==='race'||view==='strategy') && !!hudDriver ? 'app--has-stint' : ''}`} onPointerDownCapture={()=>{if(soundOn)armAudio()}} onKeyDownCapture={()=>{if(soundOn)armAudio()}}>
    <div className="ambient" aria-hidden="true"/>
    {teamLogoUrl&&brandWatermark&&insideRace&&!profileOpen&&<div className="pm34TeamBackdrop" aria-hidden="true"><img src={teamLogoUrl} alt=""/></div>}
    {insideRace && raceFlash && <><div key={raceFlash.id} className={`raceFlashScreen ${raceFlash.type}`} aria-hidden="true"/>
      <div className={`raceFlashBanner ${raceFlash.type}`} role="alert">
        <ShieldAlert size={23}/><div><strong>{raceFlash.type==='penalty'?'PENALIZAÇÃO!':'WARNING!'} · {raceFlash.ours?'A NOSSA EQUIPA':`${racers.find(r=>r.kart===raceFlash.kart)?.name||`Kart #${raceFlash.kart}`} · Kart #${raceFlash.kart}`}</strong><p>{raceFlash.message}</p></div><button type="button" aria-label="Fechar aviso" onClick={()=>setRaceFlash(null)}><X size={19}/></button>
      </div></>}

    <header className="topbar">
      <div className="brand" aria-label="Pitmaster">
        <div className="brandMark"><Flag size={22} strokeWidth={2.8}/><span className="markPulse"/></div>
        <div className="brandType"><strong>PIT<span>MASTER</span><span className="brandPeriod">.</span></strong><small>RACE INTELLIGENCE</small></div>
        <span className="version">BETA / 0.49</span>
      </div>
      <nav className={`pageNav pm34Nav ${insideRace ? 'raceNav' : 'hubNav'}`} aria-label="Navegação principal">
        <button type="button" className={view==='races'?'selected':''} onClick={()=>goToHub('races')}><Flag size={17}/> Provas</button>
        {!insideRace&&<button type="button" className={view==='calendar'?'selected':''} onClick={()=>{setToolsOpen(false);setView('calendar')}}><CalendarDays size={17}/> Calendário</button>}
        {!insideRace&&<button type="button" className={view==='teams'?'selected':''} onClick={()=>{setToolsOpen(false);setView('teams')}}><Users size={17}/> Equipas</button>}
        {!insideRace&&<button type="button" className={view==='drivers'?'selected':''} onClick={()=>openDriverIntelligence()}><Activity size={17}/> Pilotos</button>}
        {insideRace&&<>
          <button type="button" className={view==='race'?'selected':''} onClick={()=>setView('race')}><Radio size={17}/> Ao vivo</button>
          {(universal.sessions.some(session=>['practice','qualifying','superqualifying','time-attack'].includes(session.kind||''))||phases.practice||phases.superqualifying||phases.current==='qualifying'||view==='qualifying')&&<button type="button" className={view==='qualifying'?'selected':''} onClick={()=>setView('qualifying')}><FlagTriangleRight size={17}/> Qualificação</button>}
          <button type="button" className={view==='strategy'?'selected':''} onClick={()=>setView('strategy')}><ClipboardList size={17}/> Estratégia</button>
          <button type="button" className={view==='ranking'?'selected':''} onClick={()=>setView('ranking')}><BarChart3 size={17}/> Análise</button>
          <button type="button" className={view==='setup'?'selected':''} onClick={()=>openSetup('identity')}><Settings2 size={17}/> Preparar</button>
        </>}
        <button type="button" className={(insideRace?raceOptionsOpen:toolsOpen)?'selected':''} onClick={()=>insideRace?setRaceOptionsOpen(open=>!open):setToolsOpen(open=>!open)} aria-expanded={insideRace?raceOptionsOpen:toolsOpen} aria-controls={insideRace?'pm37-race-options-panel':'pm34-tools-panel'}><Menu size={17}/> Mais</button>
      </nav>
      {insideRace && <div className="topright">
        <span className={`connectionBadge ${mode !== 'live' ? 'isDemo' : liveFresh ? 'isConnected' : 'isOffline'}`}>
          <i/>{mode === 'sim' ? 'DADOS SIMULADOS' : mode === 'demo' ? 'DADOS HISTÓRICOS' : mode === 'import' ? 'DADOS IMPORTADOS' : mode === 'empty' ? 'SEM CRONOMETRAGEM' : liveFresh && data.racers.length>0 ? 'CLASSIFICAÇÃO EM DIRETO' : connected ? 'LIGADO · SEM CLASSIFICAÇÃO' : 'TIMING OFFLINE'}
        </span>
        {!activeRace.teamId&&<CloudPanel key={`${activeRace.id}:${universal.activeSessionId||'unassigned'}`}
          raceId={activeRace.id} raceName={activeRace.name} sessionId={universal.activeSessionId||'unassigned'}
          value={cloudSnapshot} onApply={receiveCloudSnapshot} disabled={mode==='sim'||mode==='demo'}/>}
        <button className="iconBtn" onClick={openExtras} title="Categorias e penalizações" aria-label="Categorias e penalizações"><ShieldAlert size={20}/></button>
        <button className="iconBtn" onClick={() => setSettingsOpen(true)} title="Ligação ao Live Timing" aria-label="Ligação ao Live Timing"><Radio size={21}/></button>
      </div>}
      <button type="button" className="pm29AccountButton pm37AccountButton" aria-label="Abrir perfil de utilizador" title={`Perfil · ${displayName}`} onClick={onProfileOpen}>{profileAvatarUrl?<img src={profileAvatarUrl} alt=""/>:<UserRound size={20}/>}<span>{displayName}</span></button>
    </header>
    {activeRace.teamId&&insideRace&&<TeamSync key={activeRace.id} profile={activeRace} payload={teamPayload}
      canEdit={canEditActiveRace} disabled={mode==='sim'} onApply={applyTeamPayload}/>}
    <nav className="pm29BottomNav pm34BottomNav" aria-label={insideRace?"Navegação da corrida":"Menu principal da equipa"}>
      {insideRace ? <>
        <button type="button" className={view==='races'?'isActive':''} onClick={()=>goToHub('races')}><Flag size={19}/><span>Provas</span></button>
        <button type="button" className={view==='race'?'isActive':''} onClick={()=>setView('race')}><Radio size={19}/><span>Corrida</span></button>
        <button type="button" className={view==='strategy'?'isActive':''} onClick={()=>setView('strategy')}><ClipboardList size={19}/><span>Estratégia</span></button>
        <button type="button" className={view==='ranking'?'isActive':''} onClick={()=>setView('ranking')}><BarChart3 size={19}/><span>Análise</span></button>
      </> : <>
        <button type="button" className={view==='races'?'isActive':''} onClick={()=>goToHub('races')}><Flag size={19}/><span>Provas</span></button>
        <button type="button" className={view==='calendar'?'isActive':''} onClick={()=>setView('calendar')}><CalendarDays size={19}/><span>Calendário</span></button>
        <button type="button" className={view==='teams'?'isActive':''} onClick={()=>setView('teams')}><Users size={19}/><span>Equipa</span></button>
        <button type="button" className={view==='drivers'?'isActive':''} onClick={()=>openDriverIntelligence()}><Activity size={19}/><span>Pilotos</span></button>
      </>}
      <button type="button" className={(insideRace?raceOptionsOpen:toolsOpen)?'isActive':''} onClick={()=>insideRace?setRaceOptionsOpen(open=>!open):setToolsOpen(open=>!open)} aria-expanded={insideRace?raceOptionsOpen:toolsOpen} aria-controls={insideRace?'pm37-race-options-panel':'pm34-tools-panel'}><Menu size={19}/><span>Mais</span></button>
    </nav>
    {toolsOpen&&<div className="pm29ToolsOverlay" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)setToolsOpen(false)}}>
      <section id="pm34-tools-panel" className="pm29ToolsSheet" role="dialog" aria-modal="true" aria-label="Ferramentas da Pitmaster">
        <header><div><span>PITMASTER / GLOBAL</span><h2>Mais opções</h2></div><button type="button" aria-label="Fechar ferramentas" onClick={()=>setToolsOpen(false)}><X size={21}/></button></header>
        <div className="pm29ToolsGrid pm37GlobalMenu">
          <div className="pm42MenuHint">Configurações gerais · independentes da prova</div>
          <button type="button" onClick={()=>{setToolsOpen(false);setTrackReturn('races');setView('tracks')}}><FlagTriangleRight size={19}/><span>Biblioteca de pistas <small>Traçados e ligações conhecidas</small></span><ArrowRight size={17}/></button>
          <button type="button" onClick={()=>{setToolsOpen(false);onProfileOpen()}}><UserRound size={19}/><span>Perfil e definições <small>Conta, fotografia, som e backups</small></span><ArrowRight size={17}/></button>
        </div>
      </section>
    </div>}
    {insideRace && <div className="activeRaceStrip" role="group" aria-label="Prova e etapa atuais">
      <div className="activeRaceName"><span>PROVA SELECIONADA</span><strong>{activeRace.name}</strong><small>{activeRace.teamName ? `${activeRace.teamName} · ${activeRace.track||'Pista por definir'}` : activeRace.track || 'Pista por definir'}</small></div>
      <div className="activeRaceStage"><label htmlFor="rc25-session">SESSÃO EM ACOMPANHAMENTO · {sessionKindLabel}</label><select id="rc25-session" value={universal.activeSessionId||''} onChange={event=>{if(event.target.value)activateUniversalSession(event.target.value)}} disabled={!universal.sessions.length}><option value="">Sem sessão definida</option>{universal.sessions.map(session=><option key={session.id} value={session.id}>{session.name}</option>)}</select></div>
      <button type="button" className="activeRaceConfig" onClick={()=>openSetup('sessions')}><Settings2 size={15}/> Gerir sessões</button>
    </div>}

    {raceOptionsOpen&&createPortal(<div className="pm37RaceOptionsOverlay" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)setRaceOptionsOpen(false)}}>
      <section id="pm37-race-options-panel" className="pm37RaceOptionsSheet" role="dialog" aria-modal="true" aria-label="Opções da corrida">
        <header><div><span>PROVA · {activeRace.name}</span><h2>Opções da corrida</h2></div><button type="button" aria-label="Fechar opções da corrida" onClick={()=>setRaceOptionsOpen(false)}><X size={20}/></button></header>
        <div className="pm37RaceOptionsItems">
          <button onClick={()=>{setRaceOptionsOpen(false);openSetup('sessions')}}><FlagTriangleRight size={18}/><span>Gerir sessões <small>Adicionar, editar e ativar fases</small></span><ArrowRight size={16}/></button>
          <button onClick={()=>{setRaceOptionsOpen(false);openSetup('identity')}}><Settings2 size={18}/><span>Preparar prova <small>Pista, regulamento e pilotos</small></span><ArrowRight size={16}/></button>
          <button onClick={()=>{setRaceOptionsOpen(false);setView('qualifying')}}><FlagTriangleRight size={18}/><span>Acompanhar qualificação <small>Melhores voltas e classificação</small></span><ArrowRight size={16}/></button>
          <button onClick={()=>{setRaceOptionsOpen(false);setArchiveOpen(true)}}><Archive size={18}/><span>Histórico <small>Sessões guardadas da prova</small></span><ArrowRight size={16}/></button>
          <button onClick={()=>{setRaceOptionsOpen(false);openExtras()}}><ShieldAlert size={18}/><span>Penalizações <small>Race Control</small></span><ArrowRight size={16}/></button>
          <button onClick={()=>{setRaceOptionsOpen(false);setSettingsOpen(true)}}><Radio size={18}/><span>Live Timing <small>Fonte de cronometragem da prova</small></span><ArrowRight size={16}/></button>
          <button onClick={()=>{setRaceOptionsOpen(false);useSimulation()}}><Layers3 size={18}/><span>Abrir simulador <small>Experimentar cenários com dados fictícios</small></span><ArrowRight size={16}/></button>
          <button onClick={()=>{setRaceOptionsOpen(false);setMobileDetails(v=>!v)}}><Activity size={18}/><span>{mobileDetails?'Ocultar indicadores técnicos':'Vista técnica'} <small>Indicadores avançados</small></span><ArrowRight size={16}/></button>
        </div>
      </section>
    </div>,document.body)}
    {insideRace&&stintBanner&&hudDriver&&!pits.active&&<div className={`stintWarningRibbon alert-${stintBanner.stage}`} role="alert"><AlertTriangle size={21}/><div><strong>{stintBanner.stage==='limit'?'STINT MÁXIMO ATINGIDO':stintBanner.stage==='one'?'BOX URGENTE':stintBanner.stage==='two'?'BOX IMINENTE':'PREPARAR BOX'}</strong><span>{stintBanner.stage==='limit'?'Confirma a entrada na box.':`~${stintBanner.stage==='four'?4:stintBanner.stage==='two'?2:1} volta(s) até ao limite · ${clock(Math.max(0,limitLeft??0))}`}</span></div><button onClick={()=>setStintBanner(null)} aria-label="Dispensar aviso"><X size={18}/></button></div>}
    {insideRace&&pendingManualPitStartAt!==null&&!showSwap&&<button className="pitConfirmNudge" onClick={()=>setShowSwap(true)}><LockKeyhole size={17}/> Confirmar o piloto que saiu das boxes <ArrowRight size={15}/></button>}
    {insideRace&&waitingPit&&!pitConfirmOpen&&<button className="pitConfirmNudge" onClick={()=>{setPitConfirmDriver(waitingPit.driverConfirmed||strategy.plan[drivers.turns.length-1]?.driver||drivers.names[0]||'');setPitConfirmOpen(true)}}><LockKeyhole size={17}/> Confirmar o piloto que entrou no pit <ArrowRight size={15}/></button>}
    {insideRace && (view==='race'||view==='strategy') && !!hudDriver && <StintHUD driver={hudDriver} result={hudResult} simulated={simulatedTurn} paused={simulatedTurn && !simulation!.running} onManage={openStintFromHud}/>}

    <main key={view} className={`workspace workspace--${view}`}>
      {view === 'races' ? <><TeamHub raceCount={visibleRaces.races.length} nextRaceName={visibleRaces.races.find(r=>r.status==='preparation'&&r.name!=='Nova prova')?.name} userId={userId} teams={teams} memberships={teamMembers} pilots={teamPilots} selected={selectedTeam} busy={teamBusy} error={teamError} logoUrl={teamLogoUrl} onUploadLogo={doUploadTeamLogo} onRemoveLogo={doRemoveTeamLogo} onSelect={selectTeam} onCreate={doCreateTeam} onAddMember={doAddMember} onOpenSettings={()=>{setToolsOpen(false);setView('teams')}} onCalendar={()=>setView('calendar')} onRefresh={()=>{void refreshTeamWorkspace().catch(e=>setTeamError(e instanceof Error?e.message:'Erro ao atualizar.'))}}/>
        {selectedTeam!=='personal'&&teams.some(team=>team.id===selectedTeam)&&<TeamLineup key={selectedTeam} team={teams.find(team=>team.id===selectedTeam)!} memberships={teamMembers} pilots={teamPilots} logoUrl={teamLogoUrl} userId={userId} onManage={()=>setView('teams')} onOpenProfile={onProfileOpen} onOpenMember={openDriverIntelligence}/>}
        <RaceLibrary collection={visibleRaces} onCreate={()=>{void makeRace()}} onOpen={openRace} onDelete={id=>{void removeRace(id)}} onCalendar={()=>setView('calendar')} canCreate={canEditTeam} canDelete={canEditTeam} shared={selectedTeam!=='personal'}/></>
      : view === 'teams' ? <div className="pm36TeamPage"><div className="pm36TeamPageTop"><div><span className="hubKicker"><Users size={15}/> ESPAÇO DA EQUIPA</span><h1>Gestão da equipa<span>.</span></h1><p>Gerir os membros, cargos, alcunhas, identidade e histórico da equipa ativa.</p></div><button type="button" className="quietBtn" onClick={()=>setView('races')}><ArrowLeft size={17}/> Voltar às provas</button></div><TeamHub managementOnly raceCount={visibleRaces.races.length} userId={userId} teams={teams} memberships={teamMembers} pilots={teamPilots} selected={selectedTeam} busy={teamBusy} error={teamError} logoUrl={teamLogoUrl} onUploadLogo={doUploadTeamLogo} onRemoveLogo={doRemoveTeamLogo} onSelect={value=>selectTeam(value,false)} onCreate={doCreateTeam} onAddMember={doAddMember} onUpdateMember={doUpdateTeamMember} onUpdateIdentity={doUpdateTeamIdentity} onTransferOwner={doTransferTeamOwner} onOpenInvite={onProfileOpen} onRefresh={()=>{void refreshTeamWorkspace().catch(e=>setTeamError(e instanceof Error?e.message:'Erro ao atualizar.'))}} /></div>
      : view === 'drivers' ? <DriverIntelligencePanel key={selectedTeam} userId={userId} initialPilotId={pilotStatsFocus} selectedTeam={selectedTeam} teams={teams} memberships={teamMembers} pilots={teamPilots} races={collection.races} onBack={()=>setView('races')}/>
      : view === 'tracks' ? <>{tracksError&&<p className="pmTeamError" role="alert">{tracksError}</p>}<TrackLibrary tracks={tracks} isAdmin={isAdmin} userId={userId} onClose={()=>setView(trackReturn)} onSaved={()=>{void reloadTracks()}} onChoose={trackReturn==='setup'?(track=>{updateRace({...activeRace,trackId:track.id,track:track.name,provider:track.provider,sourceUrl:track.source_url});openSetup('identity')}):undefined}/></>
      : view === 'calendar' ? <RaceCalendar collection={visibleRaces} onOpen={openRace} onCreate={()=>{void makeRace()}}/>
      : view === 'setup' ? <><RaceSetup collection={collection} active={activeRace}
        universal={universal} onSessionAdd={addUniversalSession} onSessionActivate={activateUniversalSession} onSessionMove={moveUniversalSession} onSessionRemove={removeUniversalSession} onSessionUpdate={updateUniversalSession} focusStep={setupSection}
        drivers={drivers.names} planCount={strategy.plan.length} tracks={tracks} onOpenTrackLibrary={()=>{setTrackReturn('setup');setView('tracks')}} eligiblePilots={teamPilots.filter(p=>p.id===userId||(activeRace.teamId&&teamMembers.some(m=>m.team_id===activeRace.teamId&&m.user_id===p.id)))} driverAccounts={drivers.accountLinks||{}} onLinkDriver={(name,id)=>setDrivers(d=>{const links={...d.accountLinks};if(id&&Object.entries(links).some(([driver,account])=>driver!==name&&account===id))return d;if(id)links[name]=id;else delete links[name];return {...d,accountLinks:links}})} rules={strategy.rules} onRulesChange={rules=>setStrategy(s=>({...s,rules}))}
        onAddDriver={name=>setDrivers(d=>({...d,names:d.names.includes(name)?d.names:[...d.names,name]}))} onRemoveDriver={name=>setDrivers(d=>({...d,names:d.names.filter(n=>n!==name),accountLinks:Object.fromEntries(Object.entries(d.accountLinks||{}).filter(([driver])=>driver!==name))}))}
        timingConnected={liveFresh} timingParticipants={feedHealth.mayUseLivePosition} timingKartConfirmed={feedHealth.mayUseLivePosition&&!!mine}
        onReuseRules={id=>{
          const source=collection.races.find(r=>r.id===id)
          if(!source||source.id===activeRace.id||(source.teamId||'')!==(activeRace.teamId||''))return false
          const raw=localStorage.getItem(WORKSPACE_PREFIX+id)
          if(!raw&&!readRaceSessionOps(id)?.rules)return false
          const fromOps=readRaceSessionOps(id)?.rules
          const ruleSource=fromOps??restoreWorkspace(raw,id,source.kart).strategy.rules
          if(!Object.values(ruleSource).some(value=>value!==null))return false
          setStrategy(prev=>({...prev,rules:{...ruleSource}}))
          return true
        }}
        onDuplicate={duplicateRace} onCreate={makeRace} onSelect={selectRace} onRemove={removeRace}
        onUpdate={updateRace} onViewRace={()=>setView('race')} onViewStrategy={()=>setView('strategy')} onViewQualifying={()=>{setView('qualifying');if(!selectedSession)setPhases(p=>({...p,current:'qualifying'}))}} phaseLabel={selectedSession?sessionKindLabel:PHASES.find(p=>p.value===phases.current)?.label||'Preparação'}
        onPalmelaSprintPreset={()=>{
          const today=new Date().toLocaleDateString('sv-SE')
          const existing=activeRace
          updateRace({...existing,name:existing.name==='Primeira prova'||existing.name==='Nova prova'?'Palmela · Qualificação 10 + Corrida 30':existing.name,track:'KIP Palmela',date:existing.date||today,status:'preparation'})
          setStrategy(prev=>({...prev,rules:palmelaSprintRules(prev.rules),plan:[]}))
          setPhases(prev=>palmelaSprintPhases(prev))
        }}
        onImport={importFile} importMessage={importMessage}/>
      <div className="extrasSetupEntry"><button type="button" onClick={openExtras}><ShieldAlert size={18}/> Gerir categorias e penalizações <ArrowRight size={17}/></button><span>Opcional · AM / PRO, penalizações cumpridas em box e histórico manual</span></div></>
      : view === 'qualifying' ? <QualificationPanel config={{...phases,current:activeRacePhase(selectedSession,phases.current,mode==='live'?data.meta:undefined)}}
        onChange={next=>setPhases(next)} sessions={universal.sessions} activeSessionId={universal.activeSessionId} onSelectSession={activateUniversalSession} onConfigureSessions={()=>openSetup('sessions')}
        data={qualSnapshots[qualifyingSnapshotPhase(selectedSession,phases.current,mode==='live'?data.meta:undefined)||'qualifying']||emptyTiming} selectedKart={selectedKart} onRace={()=>{const endurance=universal.sessions.find(session=>session.kind==='endurance');if(endurance&&!activateUniversalSession(endurance.id))return;setPhases(p=>({...p,current:'race'}));setView('race')}} activeSource={PROVIDERS[activeRace.provider].label}/>
      : view === 'ranking' ? <RankingPanel categoryAssignments={raceAddons.kartClasses} categoryOptions={availableClasses(raceAddons)} canEditCategories={canEditActiveRace&&mode!=='sim'&&mode!=='demo'} onAssignCategory={(kart,category)=>{if(!canEditActiveRace||mode==='sim'||mode==='demo')return;setRaceAddons(current=>assignClassFromStandings(current,kart,category))}} onManageCategories={openExtras} racers={racers} selectedKart={selectedKart} onSelectKart={watchKart} onBack={()=>setView('race')} source={PROVIDERS[activeRace.provider].label} mode={mode} projection={projection} projectionMode={rankingMode} onProjectionMode={setRankingMode} settings={projectionSettings} onSettings={setProjectionSettings} minPits={strategy.rules.minPitStops} onGoRules={()=>openSetup('rules')}/>
      : view === 'race' ? <>
      <MobilePitWall logoUrl={teamLogoUrl} lapSummary={lapSummary} race={activeRace.name} team={activeRace.teamName||''} kart={selectedKart} karts={racers.map(r=>({kart:r.kart,name:r.name,position:r.position}))} racers={racers} proximity={proximity} paceAhead={proximity?.ahead?compareRivalPace(data.lapHistory,selectedKart,proximity.ahead.kart,timingNow):null} paceBehind={proximity?.behind?compareRivalPace(data.lapHistory,selectedKart,proximity.behind.kart,timingNow):null} onSelectKart={watchKart}
        mode={mode} liveFresh={liveFresh} feedAgeMs={lastAge} rank={paceRank} position={mine?.position??null} category={mode==='sim'?null:myCategory}
        lastLap={mine?.lastLap||null} currentDriver={hudDriver} pitActive={!!pits.active} pitTime={formatPitDurationMs(pits.currentMs)} pitCount={pits.completed} pitMinimum={strategy.rules.minPitStops}
        stintRemaining={limitLeft===null?null:clock(Math.max(0,limitLeft))} stintUrgent={alertStage!=='none'} pendingPenalties={mode==='sim'?[]:pendingPenalties} feedPenalties={mode==='sim'?0:penaltyCount} warnings={warningCount}
        action={copilot.action} onAction={handleCopilotAction} onOpenPenalties={openExtras} onOpenRaceControl={()=>{setRaceControlFilter('mine');setRaceControlOpen(true)}} onOpenArchives={()=>setArchiveOpen(true)} onOpenRanking={()=>setView('ranking')} onOpenQualification={()=>setView('qualifying')} onOpenStrategy={()=>setView('strategy')}
        onOpenSetup={()=>openSetup('identity')} onPitAction={mode==='sim'?simPit:pits.active?exitPit:enterPit} onShowMore={()=>setMobileDetails(v=>!v)} advancedOpen={mobileDetails}
        onSimulation={useSimulation} onExitSimulation={exitSimulation}/>
      <div className="raceHeader">
        <div className="raceIdentity">
          <div className="overline"><span className="limeDot"/> CORRIDA / {feedHealth.mayUseLivePosition?'EM DIRETO':'PAINEL'} <span className="headerSlash">/</span> {mode === 'sim' ? 'SIMULAÇÃO' : mode === 'demo' ? 'REPLAY' : mode === 'import' ? 'IMPORTAÇÃO' : mode === 'empty' ? 'SEM FEED' : 'LIVE TIMING'}</div>
          <h1>{mode==='sim'?'Laboratório de simulação':activeRace.name || 'A aguardar corrida'}</h1>
          <p><FlagTriangleRight size={15}/>{value(activeRace.track || data.track)}<span className="separator">/</span>{mode==='sim'?'Dados fictícios — não pertencem a esta prova':mode==='live'?value(data.session):mode==='import'?'Importação de dados': 'A aguardar cronometragem da prova'}</p>
        </div>
        <div className="raceControls">
          <span className="selectTitle">A ACOMPANHAR</span>
          <KartPicker value={selectedKart} options={racers.map(r=>({kart:r.kart,name:r.name,position:r.position}))} onChange={watchKart} onOpenTiming={()=>setSettingsOpen(true)}/>
          <button type="button" className={`pm44RaceFocus ${focusMode?'active':''}`} aria-pressed={focusMode} onClick={()=>setFocusMode(v=>!v)}>{focusMode?<Expand size={17}/>:<Focus size={17}/>} {focusMode?'Vista normal':'Modo foco'}</button>
          {mode==='sim'&&<button type="button" className="pm44RaceFocus active" onClick={exitSimulation}><X size={17}/> Sair da simulação</button>}
          <button className="linkSettings" onClick={() => openSetup('timing')}><Radio size={15}/> {PROVIDERS[activeRace.provider].label} · Configurar ligação</button>
        </div>
      </div>

      {mode==='live'&&<div className={`pm39FeedAge ${feedHealth.mayUseLivePosition?'ok':'unsafe'}`} role="status" aria-live="polite"><Radio size={16}/><span><strong>{feedHealth.mayUseLivePosition?'Classificação recebida':apexFeedLabel(connected,lastReceivedAt!==null,data.racers.length)}</strong> · {timingAgeLabel(lastAge)} · {data.racers.length} karts no último estado</span>{!feedHealth.mayUseLivePosition&&<button type="button" onClick={()=>setSettingsOpen(true)}>Ver ligação <ArrowRight size={14}/></button>}</div>}
      {connectionError && <div className="alert"><ShieldAlert size={19}/><span>{connectionError}</span><button onClick={() => setConnectionError('')} aria-label="Fechar alerta"><X size={16}/></button></div>}


      <RaceControlDesktop logoUrl={teamLogoUrl} racers={racers} kart={selectedKart} lapSummary={lapSummary} pace={paceRank} category={mode==='sim'?null:myCategory} lapRank={lapRank?{rank:lapRank.rank,total:lapRank.total}:null}
        action={copilot.action} mode={mode} liveFresh={liveFresh} feedAgeMs={lastAge} observedLaps={data.lapHistory.length} observedPassages={data.passages.length} pitActive={!!pits.active} pitTime={formatPitDurationMs(pits.currentMs)} pitCount={pits.completed} pitMinimum={strategy.rules.minPitStops}
        stintDriver={hudDriver} stintElapsed={hudDriver?clock(hudElapsed):null} stintRemaining={raceFinished?null:limitLeft===null?null:clock(Math.max(0,limitLeft))}
        raceFinished={raceFinished} canReopenRace={!officialFinished} stintAutomatic={shownTurn?.source==='estimated'} autoTimeline={autoTimeline} recordedStints={drivers.turns.length} onFinishRace={finishRaceManually} onReopenRace={reopenRace} onStints={()=>setStintsOpen(true)}
        penalties={mode==='sim'?0:pendingPenalties.length} warnings={warningCount} proximity={proximity} paceAhead={proximity?.ahead?compareRivalPace(data.lapHistory,selectedKart,proximity.ahead.kart,timingNow):null} paceBehind={proximity?.behind?compareRivalPace(data.lapHistory,selectedKart,proximity.behind.kart,timingNow):null} notices={data.raceControl.map(n=>({kart:n.kart,type:n.type}))} onSelectKart={watchKart} onPace={()=>setPaceOpen(true)} onRanking={()=>setView('ranking')}
        onStrategy={()=>setView('strategy')} onPit={raceFinished?()=>setStintsOpen(true):mode==='sim'?simPit:pits.active?exitPit:enterPit} onCopilot={handleCopilotAction} onPenalties={openExtras}
        onSetup={()=>setSettingsOpen(true)} onArchive={()=>setArchiveOpen(true)}/>
      <details ref={advancedDetails} className="rc25Advanced"><summary>Vista avançada e ferramentas de corrida <ChevronDown size={18}/></summary><div className="rc25Legacy">
      {mode === 'empty' || (mode === 'live' && !racers.length) ? <section className="raceAwaiting" aria-label="A aguardar dados desta corrida">
        <div className="raceAwaitingIcon"><Radio size={30}/></div>
        <span className="hubKicker">{mode==='live'?'A AGUARDAR EQUIPAS E TEMPOS DA CRONOMETRAGEM':'ESTA PROVA AINDA NÃO TEM DADOS DE LIVE TIMING'}</span>
        <h2>{activeRace.name}</h2>
        <p>As voltas, posições, rivais e projeções só aparecem quando houver dados desta prova. Não usamos resultados de outras corridas para preencher os cartões.</p>
        <div className="raceAwaitingActions"><button className="solidBtn" onClick={()=>{setSettingsOpen(true)}}><Radio size={17}/> Configurar Live Timing</button><button className="quietBtn" onClick={useSimulation}><Layers3 size={17}/> Testar com dados fictícios</button></div>
        <div className="raceAwaitingManual"><div><b>Operação manual</b><span>{active?.driver || 'Ainda sem piloto registado'}{pits.active?` · Em box ${formatPitDurationMs(pits.currentMs)}`:''}</span></div><div className="raceManualActions"><button className="quietBtn" onClick={launchTurn}><Timer size={17}/> {active?'Trocar piloto':'Iniciar turno'}</button><button className="quietBtn" onClick={pits.active?exitPit:enterPit}><Flag size={17}/> {pits.active?'Registar saída da box':'Registar entrada na box'}</button></div></div><div className="raceAwaitingSteps"><span><Check size={16}/> Prova: {activeRace.name}</span><span>{selectedKart?`Kart da equipa: #${selectedKart}`:'Kart da equipa: por definir'}</span><span>Fonte: {PROVIDERS[activeRace.provider].label}</span></div>
      </section> : <>
      {mode === 'sim' && simulation && <section className="simConsole" aria-label="Simulador de corrida">
        <div className="simHead"><div><div className="overline">RACE LAB · SIMULAÇÃO 100% FICTÍCIA</div><h2><Layers3 size={19}/> Race Simulator <span className="simClock">{clock(simulation.timeMs)}</span></h2><p>Alterações não afetam pilotos, provas nem paragens reais.</p></div>
          <div className="simButtons"><button className="solidBtn" onClick={()=>setSimulation(old=>old?{...old,running:!old.running}:old)}>{simulation.running?<Pause size={15}/>:<Play size={15}/>} {simulation.running?'Pausar':'Continuar'}</button>
          <select className="simSelect" aria-label="Velocidade da simulação" value={simulation.speed} onChange={e=>setSimulation(old=>old?{...old,speed:Number(e.target.value) as SimulationSpeed}:old)}>{[1,5,20,60].map(v=><option key={v} value={v}>{v}×</option>)}</select>
          <button className="quietBtn" onClick={useSimulation}>Reiniciar</button><button className="simLeaveBtn" onClick={exitSimulation}><X size={16}/> Sair do simulador</button></div></div>
        <details className="simAdvanced"><summary><SlidersHorizontal size={15}/> Cenários e eventos de teste <ChevronDown size={16}/></summary><div className="simScenario"><span>CONDIÇÕES:</span>{([['normal','Normal'],['slow-track','Pista lenta'],['slow-us','A nossa equipa lenta'],['push','Ataque']] as const).map(([id,label])=><button key={id} className={simulation.scenario===id?'isActive':''} onClick={()=>setSimScenario(id)}>{label}</button>)}</div>
        <div className="simEvents"><span>PROVOCAR:</span><button disabled={!selectedKart} onClick={()=>simIncident('warning',selectedKart)}>Warning nosso</button><button disabled={!selectedKart} onClick={()=>simIncident('penalty',selectedKart)}>Penalização nossa</button><button onClick={()=>simIncident('warning',rivalKarts[0] || racers.find(r=>r.kart!==selectedKart)?.kart || selectedKart)}>Warning rival</button><button disabled={!selectedKart} onClick={simPit}>Entrada nas boxes</button></div>
        <div className="simLog">{simulation.log.slice(0,3).map(e=><span key={e.id}><b>{clock(e.atMs)}</b> {e.text}</span>)}</div></details>
      </section>}
      {layoutEditing&&<div className="dashboardOrganizeBar" role="status"><span><GripVertical size={16}/> Modo organização: arrasta ou usa as setas dos cartões.</span><button type="button" onClick={()=>setLayoutEditing(false)}>Concluir organização</button></div>}
      <div className="raceSortableBoard">
      <section {...cardProps('lap')}>
      {layoutEditing&&dashboardControls('lap','Lap Performance')}
      <button className={`lapSpotlight ${lapRank ? 'hasRank' : 'isWaiting'}`} type="button" onClick={()=>setPaceOpen(true)}>
        <span className="lapSpotlightIcon"><Zap size={21}/></span>
        <span className="lapSpotlightTitle"><b>LAP PERFORMANCE</b><small>{lapRank ? (lapRank.projected ? 'Volta projetada · setores' : 'Volta concluída · classificação por ritmo') : 'Ainda sem voltas comparáveis desta prova'}</small></span>
        <strong>{lapRank?`TOP ${lapRank.rank} / ${lapRank.total}`:'—'}</strong>
        <span className="lapSpotlightOpen">Analisar <ArrowRight size={15}/></span>
      </button>
      </section>
      <section {...cardProps('timing')}>
      {layoutEditing&&dashboardControls('timing','Indicadores principais')}
      {layoutEditing&&<div className="heroReorderBar"><span>Indicadores individuais</span>{heroOrder.map((id,i)=><div key={id}><b>{({position:'Posição',laps:'Voltas',projection:'Projeção'} as const)[id]}</b><button type="button" disabled={i===0} onClick={()=>setHeroOrder(v=>{const out=[...v];[out[i-1],out[i]]=[out[i],out[i-1]];return out})} aria-label={`Mover ${id} para a esquerda`}><ArrowLeft size={14}/></button><button type="button" disabled={i===heroOrder.length-1} onClick={()=>setHeroOrder(v=>{const out=[...v];[out[i],out[i+1]]=[out[i+1],out[i]];return out})} aria-label={`Mover ${id} para a direita`}><ArrowRight size={14}/></button></div>)}</div>}
      <div className="heroMetrics">
        <section {...heroProps('position')} className={`metric positionMetric ${layoutEditing?'heroDraggable':''}`}>
          <div className="metricLabel">POSIÇÃO OFICIAL</div>
          <div className="positionValue">{mine?.position ?? '—'}<span>{mine?.position ? 'º' : ''}</span><small>/ {racers.length || '—'}</small></div>
          <div className="metricSub"><span className="tinyAccent"/> KART #{value(mine?.kart)} <span className="muted">· {shortTeam(mine?.name || 'Seleciona o kart', 18)}</span></div>
          <div className="metricSub topGapLine">GAP OFICIAL PARA P1 <strong>{value(mine?.gap)}</strong></div>
        </section>
        <button type="button" {...heroProps('laps')} className={`metric doubleLapMetric lapMetricButton ${layoutEditing?'heroDraggable':''}`} onClick={()=>setPaceOpen(true)} aria-label="Abrir evolução de tempos de volta">
          <div className="metricLabel">TEMPOS DE VOLTA</div>
          <div className="lapTimes">
            <div className="lapTimeLine"><span>ÚLTIMA</span><strong>{value(mine?.lastLap)}</strong></div>
            <div className="lapTimeLine best"><span>MELHOR</span><strong>{value(mine?.bestLap)}</strong></div>
          </div><div className="lapMetricInsight"><span>{lastLapDeltaMs===null?'Sem volta anterior para comparar':`${lastLapDeltaMs<=0?'Melhorou':'Piorou'} ${formatDelta(lastLapDeltaMs)} face à anterior`}</span><small>{lastVsBest===null?'Sem melhor volta':`${formatDelta(lastVsBest)} da melhor volta`}</small></div>
        </button>
        <button type="button" {...heroProps('projection')} className={`metric projectedHeroMetric ${layoutEditing?'heroDraggable':''}`} onClick={()=>setProjectionOpen(true)}>
          <div className="metricLabel">FINAL PROJETADO <ArrowRight size={15}/></div>
          <div className="projectedHeroValue">{projectedNeighbors.ours?`P${projectedNeighbors.ours.predictedPosition}`:'—'}</div>
          <div className="metricSub">{projectedNeighbors.ours&&mine?.position?`${mine.position>projectedNeighbors.ours.predictedPosition?'↑':mine.position<projectedNeighbors.ours.predictedPosition?'↓':'='} ${Math.abs(mine.position-projectedNeighbors.ours.predictedPosition)} posições`:'Aguarda dados e hipóteses'}</div>
          <span className="projectedHeroNote">{projection.reasons.length?'Configurar previsão':'Estimativa · confiança '+projection.confidence}</span>
        </button>
      </div>

      </section>
      <section {...cardProps('copilot')}>
      {layoutEditing&&dashboardControls('copilot','Copilot')}
      <CopilotPanel analysis={copilot} rules={copilotRules} plan={strategy.plan}
        mode={mode} currentDriver={hudDriver} completedTurns={mode==='sim' ? simulation?.stints.filter(t=>t.endedAt!==undefined).length||0 : drivers.turns.filter(t=>t.endedAt!==undefined).length}
        elapsedMs={hudDriver?hudElapsed:null}
        onAction={handleCopilotAction} onApply={applyCopilotPlan}/>

      </section>
      <section {...cardProps('proximity')}>
      {layoutEditing&&dashboardControls('proximity','Proximidade e rivais')}
      <div className="dashboardGrid">
        {<section className="card trackCard">
          <div className="cardHeading"><div><div className="overline">TRACK INTELLIGENCE</div><h2><Gauge size={21}/> Quem está à tua volta</h2><p>Ordem estimada pelas passagens no mesmo ponto</p></div><span className="sectionTag">{proximity ? `PONTO ${proximity.mine.marker}` : 'SEM MEDIÇÃO'}</span></div>
          <div className="trackNeighbors">
            <div className="neighbor front">
              <div className="neighborTitle"><ArrowUp size={17}/> À TUA FRENTE</div>
              <div className="neighborMain"><div className="neighborTeam"><strong>{proximity?.ahead ? `#${proximity.ahead.kart}` : '—'}</strong><span>{proximity?.ahead ? shortTeam(proximity.ahead.name, 25) : 'Sem passagem comparável'}</span></div><div className="neighborGap">{proximity?.ahead ? `−${proximity.ahead.seconds.toFixed(3)}` : '—'}<small>{proximity?.ahead ? 'SEGUNDOS' : 'AGUARDA DADOS'}</small></div></div>
              <div className={`neighborPace ${proximity?.ahead ? frontPace?.tone || 'unknown' : 'unavailable'}`}><Activity size={15}/><strong>{proximity?.ahead ? (frontPace?.title || 'Ritmo por comparar') : 'Ritmo indisponível'}</strong><span>{proximity?.ahead ? (frontPace?.detail || 'Aguarda dados de ritmo') : 'Aguarda passagens válidas'}</span></div>
            </div>
            <div className="trajectory" aria-hidden="true"><span className="rail"/><span className="railDash"/><span className="dotStart"/><span className="carIndicator"><FlagTriangleRight size={16}/></span><span className="dotEnd"/></div>
            <div className="neighbor mineNeighbor"><div className="neighborTitle"><span className="pulse"/> TU NA PISTA <span className="mineTime">{proximity ? `Medido ${new Date(proximity.mine.receivedAt).toLocaleTimeString('pt-PT')}` : 'Sem telemetria de posição'}</span></div><div className="mineInfo"><div className="mineNumber">#{value(mine?.kart)}</div><div><strong>{mine?.name || 'Escolhe um kart'}</strong><small>{mine ? `POSIÇÃO ${rankText(mine.position)} · ${value(mine.laps)} VOLTAS` : 'SEM EQUIPA SELECIONADA'}</small></div><Activity size={24}/></div></div>
            <div className="trajectory" aria-hidden="true"><span className="rail"/><span className="railDash"/><span className="dotStart"/><span className="carIndicator"><FlagTriangleRight size={16}/></span><span className="dotEnd"/></div>
            <div className="neighbor behind"><div className="neighborTitle"><ArrowDown size={17}/> ATRÁS DE TI</div><div className="neighborMain"><div className="neighborTeam"><strong>{proximity?.behind ? `#${proximity.behind.kart}` : '—'}</strong><span>{proximity?.behind ? shortTeam(proximity.behind.name, 25) : 'Sem passagem comparável'}</span></div><div className="neighborGap">{proximity?.behind ? `+${proximity.behind.seconds.toFixed(3)}` : '—'}<small>{proximity?.behind ? 'SEGUNDOS' : 'AGUARDA DADOS'}</small></div></div><div className={`neighborPace ${proximity?.behind ? rearPace?.tone || 'unknown' : 'unavailable'}`}><Activity size={15}/><strong>{proximity?.behind ? (rearPace?.title || 'Ritmo por comparar') : 'Ritmo indisponível'}</strong><span>{proximity?.behind ? (rearPace?.detail || 'Aguarda dados de ritmo') : 'Aguarda passagens válidas'}</span></div></div>
          </div>
          <div className="signalNote"><CircleHelp size={17}/><span>{mode === 'sim' ? 'Separações fictícias por pontos de passagem. O indicador «mais rápido/lento» compara as últimas 5 voltas válidas e não mede a distância física.' : mode !== 'live' ? 'Este conjunto não tem passagens de pista validadas; por isso não mostramos distâncias inventadas.' : 'Intervalos por passagem no setor/meta. «Mais rápido/lento» utiliza as últimas 5 voltas válidas; atenção a dobragens, latência e dados antigos.'}</span></div>
        </section>}

        {mode === 'sim' && simulation ? <section id="pitmaster-driver-management" className="card stintCard"><div className="cardHeading"><div><div className="overline">DRIVER MANAGEMENT · SIMULAÇÃO</div><h2><Timer size={21}/> Piloto simulado</h2><p>Os teus registos reais permanecem intactos.</p></div><span className="sectionTag">FICTÍCIO</span></div><div className="stintDetails"><div><span className="stintLabel">PILOTO</span><div className="driverName">{simulation.driverNames[simulation.driverIndex]}</div></div><div className="turnClock"><span>STINT FICTÍCIO</span><strong>{clock(simulation.timeMs-simulation.driverStartedMs)}</strong></div></div><p className="hint">O piloto muda automaticamente no fim do pit stop simulado. Turnos realizados: {simulation.turnCount}.</p><button className="stintExtraLink" onClick={()=>setStintsOpen(true)}><BarChart3 size={16}/> Analisar stints simulados <ArrowRight size={14}/></button><button className="quietBtn" onClick={simPit} disabled={!selectedKart || simulation.participants.find(p=>p.kart===selectedKart)?.pitUntilMs!=null}>Simular troca nas boxes</button></section> : <>
        <section id="pitmaster-driver-management" className={`card stintCard ${turnWarning ? 'stintWarning' : ''} ${turnExceeded ? 'stintExceeded' : ''}`}>
          <div className="cardHeading"><div><div className="overline">DRIVER MANAGEMENT</div><h2><Timer size={21}/> Piloto em pista</h2><p>Controlo manual do turno</p></div><span className={`sectionTag ${active ? 'liveTag' : ''}`}>{active ? 'TURNO ATIVO' : 'SEM TURNO'}</span></div>
          <div className="stintDetails"><div><span className="stintLabel">PILOTO ATUAL</span><div className="driverName">{active?.driver || 'Nenhum piloto ativo'}</div></div><div className="turnClock"><span>TEMPO DE CONDUÇÃO</span><strong>{clock(turnMs)}</strong></div></div>
          <div className="stintProgress"><div className="stintProgressBar"><span style={{ width: `${turnRatio}%` }}/></div><div className="stintProgressLabels"><span>{active ? turnExceeded ? 'LIMITE MÁXIMO EXCEDIDO' : turnWarning ? 'Atenção: perto do limite máximo' : remaining === null ? 'Sem máximo definido' : `${clock(remaining)} até ao máximo` : 'Pronto para iniciar'}</span><span>{maxStint === null ? 'MÁXIMO POR DEFINIR' : `MÁXIMO ${maxStint} MIN`}</span></div>
          <div className="stintStrategyStrip"><span>{minStint === null ? 'Mínimo por definir' : turnMs < minStint * 60_000 && active ? `Mínimo: faltam ${clock(minStint * 60_000 - turnMs)}` : `Mínimo: ${minStint} min ✓`}</span><span>{nextPlanned ? `Próximo: ${nextPlanned.driver}` : 'Sem próximo piloto planeado'}</span></div></div>
          <div className="stintActions"><button className="solidBtn" onClick={launchTurn}><Zap size={19}/>{active ? 'Trocar piloto' : 'Iniciar turno'}<ArrowRight size={17}/></button>{active && <button className="quietBtn" onClick={finishTurn}><Pause size={16}/> Terminar turno</button>}<button className="quietBtn settingsStint" onClick={() => setView('strategy')}><ClipboardList size={17}/> Estratégia</button><button className="stintExtraLink" onClick={()=>setStintsOpen(true)}><BarChart3 size={16}/> Detalhes por stint <ArrowRight size={14}/></button></div>
        </section>

        </>}

        <VirtualRivals projection={projection} selectedKart={selectedKart} history={data.lapHistory} now={timingNow} onDetails={()=>setRivalsOpen(true)} onSetup={()=>{setRankingMode('projected');setView('ranking')}}/>
      </div>

      </section>
      <section {...cardProps('pits')}>
      {layoutEditing&&dashboardControls('pits','Pits')}
      <div className="intelligenceGrid">
        <div className={`intelTile pitTile ${pits.active ? 'pitActive' : ''}`}>
          <span className="intelEyebrow"><Timer size={15}/> PIT STOP INTELLIGENCE</span>
          <strong>{pits.active ? formatPitDurationMs(pits.currentMs) : `${pits.completed} PIT${pits.completed === 1 ? '' : 'S'}`}</strong>
          <small>{pits.active ? pits.minTimeRemainingMs === null ? 'Paragem a decorrer' : pits.minTimeRemainingMs === 0 ? 'Mínimo cumprido' : `Mínimo: faltam ${formatPitDurationMs(pits.minTimeRemainingMs)}` : strategy.rules.minPitStops === null ? 'Mínimo de paragens por definir' : `Faltam ${pits.remaining} paragens regulamentares`}</small>
          <button className="pitAction" disabled={mode==='sim' && (!selectedKart || !!simulation?.participants.find(p=>p.kart===selectedKart)?.pitUntilMs)} title="Registo manual de reserva quando não há evento fiável do Live Timing" onClick={mode==='sim'?simPit:pits.active?exitPit:enterPit}>{mode==='sim' ? 'SIMULAR PIT' : pits.active ? 'REGISTAR SAÍDA' : 'REGISTAR ENTRADA'} <ArrowRight size={14}/></button><button type="button" className="pitDetailsBtn" onClick={()=>setPitsOpen(true)}><BarChart3 size={15}/> Ver gráfico das paragens</button>
        </div>
      </div>
      </section>
      </div>
      {pits.shortVisits.length > 0 && <div className="pitNotice"><AlertTriangle size={16}/> {pits.shortVisits.length} paragem(ns) registada(s) abaixo do mínimo configurado. Verifica o regulamento.</div>}
      <details className="raceAnalyticsDisclosure" aria-label="Análise aprofundada">
        <summary><span><BarChart3 size={20}/><strong>Análise avançada</strong><small>Pace Intelligence, ORACLE e Race Control</small></span><ChevronDown size={20}/></summary>
      <section className={`paceSpotlight ${paceReadout ? `pace-${paceReadout.tone}` : ''}`} aria-label="Pace Intelligence: comparação do ritmo com o pelotão">
        <div className="paceSpotlightTitle"><div className="overline"><Activity size={16}/> PACE INTELLIGENCE · RITMO VS PELOTÃO</div><h2>Estamos realmente mais rápidos ou lentos?</h2><p>Comparamos as últimas 5 voltas válidas da nossa equipa com o ritmo recente dos outros karts.</p></div>
        {pace && paceReadout ? <>
          <div className="paceMainReadout"><small>{paceReadout.label}</small><strong>{paceReadout.headline}</strong><span>{paceReadout.detail}</span></div>
          <div className="paceQuickCompare"><div><span>NÓS</span><strong>{(pace.ownMedianMs/1000).toFixed(3)}s</strong></div><span className="paceVs">VS</span><div><span>PELOTÃO</span><strong>{(pace.fieldMedianMs/1000).toFixed(3)}s</strong></div><small>{paceReadout.comparison}</small></div>
        </> : <div className="paceWaiting"><strong>SEM VOLTAS PARA COMPARAR</strong><span>{mode==='demo'?'O arquivo de Palmela só inclui o estado final. Não tem o histórico completo das voltas.':'São necessárias pelo menos duas voltas válidas nossas e dos adversários.'}</span>{mode!=='sim'&&<button className="paceTrySim" onClick={useSimulation}><Play size={15}/> Experimentar com corrida simulada</button>}</div>}
        <button type="button" className="paceDetailsLink" onClick={()=>setPaceOpen(true)}>COMO FUNCIONA <ArrowRight size={15}/></button>
      </section>


      <section className="oracleCard" aria-label="Pitmaster ORACLE">
        <div className="oracleHeader"><div><div className="overline">PITMASTER ORACLE · PIT WINDOW INTELLIGENCE</div><h2><Zap size={20}/> Parar agora ou esperar?</h2></div><span className="sectionTag">{mode==='sim'?'MODELO EXPERIMENTAL':'AGUARDA SIMULAÇÃO'}</span></div>
        {mode === 'sim' && oracle ? <><div className="oracleOptions">{[oracle.now,oracle.later].map((w,i)=><div className={`oracleOption ${oracle.advantageSeconds>1.5 ? (i===1?'preferred':'') : oracle.advantageSeconds< -1.5 && i===0?'preferred':''}`} key={i}><span>{i===0?'PIT AGORA':'PIT EM 2 VOLTAS'}</span><strong>{w.trafficCostSeconds.toFixed(1)} s</strong><small>Custo de tráfego simulado</small><p>À frente: {w.aheadKart?`${racers.find(r=>r.kart===w.aheadKart)?.name||`Kart #${w.aheadKart}`} · #${w.aheadKart} · ${w.aheadSeconds?.toFixed(1)} s`:'—'}</p><p>Atrás: {w.behindKart?`${racers.find(r=>r.kart===w.behindKart)?.name||`Kart #${w.behindKart}`} · #${w.behindKart} · ${w.behindSeconds?.toFixed(1)} s`:'—'}</p></div>)}</div><div className="oracleVerdict"><Zap size={16}/><strong>{oracle.recommendation}</strong><span>Diferença estimada: {Math.abs(oracle.advantageSeconds).toFixed(1)} s</span></div><button type="button" className="pitDetailsBtn" onClick={()=>setOracleOpen(true)}><BarChart3 size={15}/> Comparar janelas em gráfico <ArrowRight size={14}/></button><p className="oracleFoot">Simulação ilustrativa: ritmo congelado, pit de 55 s e uma penalização heurística por tráfego. Não representa previsão real, classificação projetada ou recomendação regulamentar.</p></>
        : <p className="hint">Abre o simulador para comparar janelas fictícias. Dados Apex ou RaceFacer não são suficientes para apresentar esta previsão como fiável.</p>}
      </section>

      <section className="card rcCard" aria-label="Race Control Intelligence">
        <div className="rcCol rcMine">
          <div className="rcHeader"><div className="overline">RACE CONTROL INTELLIGENCE</div><button className="rcMore" onClick={() => { setRaceControlFilter('mine'); setRaceControlOpen(true) }}>Ver histórico <ArrowRight size={14}/></button></div>
          <div className="rcTitle"><ShieldAlert size={21}/><strong>As nossas ocorrências</strong><span className="rcKartBadge">#{selectedKart || '—'}</span></div>
          <div className="rcCounts">
            <div className={`rcCount ${warningCount ? 'hasWarning' : ''}`}><span>WARNINGS</span><strong>{warningCount}</strong></div>
            <div className={`rcCount ${penaltyCount ? 'hasPenalty' : ''}`}><span>PENALIZAÇÕES</span><strong>{penaltyCount}</strong></div>
          </div>
          {myNotices.length ? <div className="rcLast">
            <span className={`rcMarker ${myNotices[0].type}`}>{noticeTypeLabel(myNotices[0].type)}</span>
            <span className="rcLastText">{myNotices[0].message}</span><time>{myNotices[0].time || '—'}</time>
          </div> : <div className="rcEmpty">Sem warnings ou penalizações comunicados no feed disponível.</div>}
        </div>
        <div className="rcCol rcRivals">
          <div className="rcHeader"><div className="overline">CONCORRENTES DIRETOS</div><button className="rcMore" onClick={() => { setRaceControlFilter('rivals'); setRaceControlOpen(true) }}>Ver todos <ArrowRight size={14}/></button></div>
          <div className="rcTitle"><FlagTriangleRight size={20}/><strong>Rivais em atenção</strong><span className="rcKartBadge">{rivalKarts.length} karts</span></div>
          <div className="rcRivalEvents">
            {rivalNotices.slice(0, 2).map(notice => <div className="rcRivalEvent" key={notice.id}>
              <span className="rcEventKart">{racers.find(r=>r.kart===notice.kart)?.name||`Kart #${notice.kart}`} · #{notice.kart}</span><span className={`rcMarker ${notice.type}`}>{noticeTypeLabel(notice.type)}</span>
              <span className="rcLastText">{notice.message}</span><time>{notice.time || '—'}</time>
            </div>)}
            {rivalNotices.length === 0 && <div className="rcEmpty">Sem comunicações para os rivais acompanhados.</div>}
          </div>
          <div className="rcFollow">
            <span>{projection.rows.length?'Rivais projetados ±2 + próximos em pista.':'Rivais oficiais ±2 + próximos em pista (sem projeção).'}</span>
            <label className="srOnly" htmlFor="rc-add-rival">Seguir kart adicional</label>
            <select id="rc-add-rival" value={rivalToFollow} onChange={event => setRivalToFollow(event.target.value)}><option value="">Outro kart…</option>{racers.filter(r => r.kart !== selectedKart && !followedRivals.includes(r.kart)).map(r => <option key={r.id} value={r.kart}>#{r.kart} · {shortTeam(r.name, 21)}</option>)}</select>
            <button className="rcAdd" disabled={!rivalToFollow} onClick={() => { setFollowedRivals(current => [...new Set([...current, rivalToFollow])]); setRivalToFollow('') }}>Seguir</button>
          </div>
          {followedRivals.length > 0 && <div className="rcPinned">{followedRivals.map(kart => <button key={kart} onClick={() => setFollowedRivals(rivals => rivals.filter(k => k !== kart))} title={`Deixar de seguir #${kart}`}>#{kart} <X size={12}/></button>)}</div>}
        </div>
      </section>
      </details>


      </>}
      </div></details>
      </> : <StrategyPanel
        strategy={strategy} onChange={setStrategy} drivers={drivers.names}
        turns={drivers.turns} pitVisits={pitVisits} now={now} syncWarning={strategySyncWarning}
        onAddDriver={name => setDrivers(d => ({ ...d, names: d.names.includes(name) ? d.names : [...d.names, name] }))}
        onRemoveDriver={name => setDrivers(d => ({ ...d, names: d.names.filter(n => n !== name) }))}
        onSelectNext={stageDriver} onResetRace={resetRace} onBack={() => setView('race')}
      />}
      <footer className="footer"><span>PITMASTER <b>© 2026</b> · FEITO PARA DECIDIR MAIS DEPRESSA</span><span>{drivers.turns.length} TURNOS REGISTADOS · DADOS DE PILOTOS GUARDADOS NESTE DISPOSITIVO</span></footer>
    </main>

    {extrasOpen&&<div className="overlay raceExtrasOverlay" onMouseDown={e=>{if(e.target===e.currentTarget)setExtrasOpen(false)}}><div role="dialog" aria-modal="true" aria-label="Categorias e penalizações" className="raceExtrasDialog"><RaceExtrasPanel value={raceAddons} onChange={setRaceAddons} ownKart={selectedKart} karts={racers.map(r=>({kart:r.kart,name:r.name}))} onClose={()=>setExtrasOpen(false)}/></div></div>}
    {archiveOpen&&<SessionArchivePanel raceId={activeRace.id} onClose={()=>setArchiveOpen(false)}/>}
    {archiveError&&insideRace&&<p className="archiveWarning" role="status">Atenção: arquivo de sessões indisponível neste dispositivo: {archiveError}</p>}
    {projectionOpen && <div className="overlay" onMouseDown={event=>{if(event.target===event.currentTarget)setProjectionOpen(false)}}>
      <div className="modal analyticsModal" role="dialog" aria-modal="true" aria-labelledby="projection-card-title">
        <div className="modalHead"><div><div className="overline">PITMASTER / PROJECTED FINISH</div><h2 id="projection-card-title">Posição final projetada</h2></div><button className="iconBtn" onClick={()=>setProjectionOpen(false)} aria-label="Fechar"><X size={20}/></button></div>
        {projection.reasons.length>0?<div className="projectionEmpty"><CircleHelp size={20}/><div><h3>Faltam dados para projetar a chegada</h3>{projection.reasons.map((reason,i)=><p key={i}>{reason}</p>)}</div></div>:
        <><div className="projectionDrawerNumbers"><div><span>POSIÇÃO OFICIAL</span><strong>P{mine?.position??'—'}</strong></div><ArrowRight size={23}/><div><span>FINAL PROJETADO</span><strong>P{projectedNeighbors.ours?.predictedPosition??'—'}</strong></div></div>
        <div className="projectionDrawerRivals"><h3>Disputa provável na chegada</h3>{[projectedNeighbors.ahead,projectedNeighbors.ours,projectedNeighbors.behind].filter((r):r is NonNullable<typeof r>=>!!r).map(r=><div key={r.kart}><strong>P{r.predictedPosition} · {r.name}</strong><span>Kart #{r.kart} · {r.remainingPits} pits restantes · {projectedNeighbors.ours&&r.kart!==selectedKart?projectedGap(r,projectedNeighbors.ours):'Nossa equipa'}</span></div>)}</div>
        <RivalBarGraph rows={[projectedNeighbors.ahead,projectedNeighbors.ours,projectedNeighbors.behind].filter((r):r is NonNullable<typeof r>=>!!r).map(r=>({kart:r.kart,name:r.name,ms:r.typicalLapMs,ours:r.kart===selectedKart}))}/>
        <p className="hint">Simulação de ritmo constante, pit stops obrigatórios e tempo restante. Não constitui resultado oficial nem tem em conta tráfego ou incidentes inesperados.</p></>}
        <button className="solidBtn full" onClick={()=>{setProjectionOpen(false);setRankingMode('projected');setView('ranking');setFocusMode(false)}}>Abrir classificação virtual completa <ArrowRight size={16}/></button>
      </div>
    </div>}
    {stintsOpen && <div className="overlay" onMouseDown={event=>{if(event.target===event.currentTarget)setStintsOpen(false)}}>
      <div className="modal stintAnalysisModal" role="dialog" aria-modal="true" aria-labelledby="stints-title">
        <div className="modalHead"><div><div className="overline">DRIVER INTELLIGENCE · {mode==='sim'?'DADOS FICTÍCIOS':'DADOS DA PROVA'}</div><h2 id="stints-title">Análise por stint</h2></div><button className="iconBtn" onClick={()=>setStintsOpen(false)} aria-label="Fechar"><X size={20}/></button></div>
        <p className="stintAnalysisIntro">Detalhe para consulta: piloto, duração, voltas e ritmo relativo ao pelotão no mesmo período. Os resultados dependem das voltas disponíveis na fonte de dados.</p>
        <StintPaceGraph stints={stintDetails} />
        <div className="stintReportScroll"><table className="stintReport"><thead><tr><th>STINT</th><th>PILOTO</th><th>INÍCIO / FIM</th><th>DURAÇÃO</th><th>VOLTAS</th><th>MÉDIA TÍPICA*</th><th>VS PELOTÃO</th></tr></thead><tbody>
          {stintDetails.map(item=><tr key={`${item.number}-${item.startedAt}`}><td>#{item.number}</td><td><strong>{item.driver}</strong>{item.endedAt===null&&<small>Em curso</small>}</td><td>{new Date(item.startedAt).toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'})} – {item.endedAt===null?'Agora':new Date(item.endedAt).toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'})}</td><td>{clock(item.durationMs)}</td><td>{item.laps || '—'}</td><td>{item.medianMs===null?'—':`${(item.medianMs/1000).toFixed(3)} s`}</td><td><span className={`stintPaceTag ${item.deltaToFieldMs===null?'unknown':item.deltaToFieldMs<=-150?'positive':item.deltaToFieldMs>=150?'danger':'similar'}`}>{item.deltaToFieldMs===null?'Sem comparação':Math.abs(item.deltaToFieldMs)<=150?'Ritmo semelhante':`${Math.abs(item.deltaToFieldMs/1000).toFixed(2)}s ${item.deltaToFieldMs<0?'mais rápido':'mais lento'}`}</span></td></tr>)}
          {!stintDetails.length&&<tr><td colSpan={7} className="stintNoData">Ainda não foi registado nenhum stint.</td></tr>}
        </tbody></table></div>
        <p className="hint">*Utiliza a mediana das voltas válidas, não a média aritmética. Diferenças vs pelotão calculadas no mesmo intervalo de tempo, quando há pelo menos duas voltas por adversário. Voltas de boxes podem exigir exclusão manual.</p>
        <button className="quietBtn full" onClick={()=>setStintsOpen(false)}>Voltar à corrida</button>
      </div>
    </div>}
    {paceOpen && <div className="overlay" onMouseDown={event=>{ if(event.target===event.currentTarget) setPaceOpen(false) }}>
      <div className="modal paceModal" role="dialog" aria-modal="true" aria-labelledby="pace-title">
        <div className="modalHead"><div><div className="overline">PITMASTER / PACE INTELLIGENCE</div><h2 id="pace-title">Ritmo relativo e ranking de volta</h2></div><button className="iconBtn" onClick={()=>setPaceOpen(false)} aria-label="Fechar"><X size={20}/></button></div>
        <div className="paceHowTo"><strong>Como ler esta métrica?</strong><p>Não basta uma volta ser lenta. Se todos abrandarem, podes continuar competitivo. O Pitmaster compara o teu ritmo com o pelotão e mostra se estás a ganhar ou perder tempo <em>relativamente aos outros</em>.</p></div>
        {pace && paceReadout ? <>
          <div className={`paceVerdict ${paceReadout.tone}`}><small>{paceReadout.label}</small><strong>{paceReadout.headline}</strong><p>{paceReadout.comparison}</p><p>{paceReadout.detail}</p></div>
          <div className="paceNumbers">
            <div><small>NÓS · MEDIANA DAS ÚLTIMAS 5</small><strong>{(pace.ownMedianMs/1000).toFixed(3)} s</strong><span>Menor tempo = mais rápido</span></div>
            <div><small>OUTROS · RITMO RECENTE</small><strong>{(pace.fieldMedianMs/1000).toFixed(3)} s</strong><span>Mediana por kart, depois do pelotão</span></div>
            <div><small>DIFERENÇA ATUAL</small><strong>{(Math.abs(pace.deltaMs)/1000).toFixed(3)} s</strong><span>{Math.abs(pace.deltaMs)<=150?'Ritmo semelhante':pace.deltaMs<0?'Somos mais rápidos':'Somos mais lentos'}</span></div>
          </div>
          <div className="paceEvolution"><h3>O que mudou desde o período anterior?</h3><strong>{paceReadout.change}</strong><p>{paceReadout.conditionNote || (pace.trendMs===null?'Ainda não há duas amostras completas para avaliar evolução.':'Compara a mudança do nosso tempo com a mudança do pelotão, não apenas o tempo absoluto.')}</p></div>
          <p className="hint">Amostra atual: {pace.sampleOwn} voltas da equipa e {pace.sampleKarts} karts adversários. Voltas de 40–240 s; a identificação de voltas de box ainda depende dos dados disponíveis. A análise sugere tendências, não comprova causas.</p>
        </> : <div className="paceEmptyExplain"><strong>Ainda não há comparação disponível.</strong><p>{mode==='demo'?'O arquivo histórico de Palmela contém a classificação final, mas não o histórico de cada volta. Experimenta o simulador para veres esta análise em funcionamento.':'Precisamos de várias voltas válidas da nossa equipa e dos restantes karts.'}</p>{mode!=='sim'&&<button className="solidBtn" onClick={()=>{setPaceOpen(false);useSimulation()}}><Play size={16}/> Testar no simulador</button>}</div>}
        <div className="intelligenceGraphs"><PaceTrendGraph laps={data.lapHistory} kart={selectedKart}/><LapRankTrendGraph laps={data.lapHistory} kart={selectedKart}/></div>
        <div className="paceMiniHead"><h3>Ranking da volta atual</h3><strong>{lapRank ? `P${lapRank.rank}/${lapRank.total}` : 'Sem ranking'}</strong></div>
        <p className="hint">{lapRank ? `${lapRank.projected ? `Projeção pelo ${lapRank.checkpoint}` : 'Última volta concluída'}: ${(lapRank.seconds).toFixed(3)} s · confiança ${lapRank.confidence}. Comparação com a mediana recente dos rivais presentes na amostra.` : 'O ranking é calculado após haver histórico suficiente de setores e voltas dos participantes.'}</p>
        <div className="paceMiniHead"><h3>Últimas voltas recebidas da equipa</h3><span>{data.lapHistory.filter(l=>l.kart===selectedKart).length} voltas</span></div>
        <div className="paceLaps">{data.lapHistory.filter(l=>l.kart===selectedKart).slice(-10).reverse().map(l=><div key={l.id}><span>Volta {l.lap ?? '—'}</span><strong>{(l.durationMs/1000).toFixed(3)} s</strong></div>)}{!data.lapHistory.some(l=>l.kart===selectedKart)&&<span>Sem histórico de voltas recebido nesta sessão.</span>}</div>
        <button className="quietBtn full" onClick={()=>setPaceOpen(false)}>Voltar à corrida</button>
      </div>
    </div>}
    {rivalsOpen && <div className="overlay" onMouseDown={event=>{if(event.target===event.currentTarget)setRivalsOpen(false)}}>
      <div className="modal analyticsModal" role="dialog" aria-modal="true" aria-labelledby="rivals-title">
        <div className="modalHead"><div><div className="overline">PITMASTER / RIVAIS</div><h2 id="rivals-title">Comparação com os rivais virtuais</h2></div><button className="iconBtn" onClick={()=>setRivalsOpen(false)} aria-label="Fechar"><X size={20}/></button></div>
        <p className="hint">O gráfico compara o ritmo típico das equipas vizinhas na classificação virtual. A projeção não representa a ordem física atual nem é um resultado garantido.</p>
        <RivalBarGraph rows={[
          ...(projectedNeighbors.ahead ? [{kart:projectedNeighbors.ahead.kart,name:projectedNeighbors.ahead.name,ms:projectedNeighbors.ahead.typicalLapMs}] : []),
          {kart:selectedKart,name:mine?.name || 'Nossa equipa',ms:projectedNeighbors.ours?.typicalLapMs ?? null,ours:true},
          ...(projectedNeighbors.behind ? [{kart:projectedNeighbors.behind.kart,name:projectedNeighbors.behind.name,ms:projectedNeighbors.behind.typicalLapMs}] : []),
        ]}/>
        <div className="analysisExplanations"><span>À frente (virtual): {projectedNeighbors.ahead?`${projectedNeighbors.ahead.name} · #${projectedNeighbors.ahead.kart}`:'—'}</span><span>Atrás (virtual): {projectedNeighbors.behind?`${projectedNeighbors.behind.name} · #${projectedNeighbors.behind.kart}`:'—'}</span></div>
        <button className="solidBtn full" onClick={()=>{setRivalsOpen(false);setRankingMode('projected');setView('ranking')}}>Ver classificação virtual completa <ArrowRight size={15}/></button><button className="quietBtn full" onClick={()=>setRivalsOpen(false)}>Voltar à corrida</button>
      </div>
    </div>}
    {pitsOpen && <div className="overlay" onMouseDown={event=>{if(event.target===event.currentTarget)setPitsOpen(false)}}>
      <div className="modal analyticsModal" role="dialog" aria-modal="true" aria-labelledby="pits-chart-title">
        <div className="modalHead"><div><div className="overline">PITMASTER / PIT STOP INTELLIGENCE</div><h2 id="pits-chart-title">Histórico das paragens</h2></div><button className="iconBtn" onClick={()=>setPitsOpen(false)} aria-label="Fechar"><X size={20}/></button></div>
        <PitDurationGraph visits={mode==='sim'&&simulation?simulation.pitVisits:pitVisits} minSeconds={strategy.rules.minPitSeconds} now={timingNow}/>
        <p className="hint">Paragens registadas pelo gestor ou pelo simulador, não necessariamente o contador oficial do sistema de cronometragem.</p>
        <button className="quietBtn full" onClick={()=>setPitsOpen(false)}>Voltar à corrida</button>
      </div>
    </div>}
    {oracleOpen && oracle && mode==='sim' && <div className="overlay" onMouseDown={event=>{if(event.target===event.currentTarget)setOracleOpen(false)}}>
      <div className="modal analyticsModal" role="dialog" aria-modal="true" aria-labelledby="oracle-chart-title">
        <div className="modalHead"><div><div className="overline">PITMASTER ORACLE · SIMULAÇÃO</div><h2 id="oracle-chart-title">Comparação visual de janelas</h2></div><button className="iconBtn" onClick={()=>setOracleOpen(false)} aria-label="Fechar"><X size={20}/></button></div>
        <OracleWindowGraph now={oracle.now.trafficCostSeconds} later={oracle.later.trafficCostSeconds}/>
        <p className="hint">O modelo assume ritmos constantes e usa aproximações. Não o utilizes para decisões reais sem validação.</p>
        <button className="quietBtn full" onClick={()=>setOracleOpen(false)}>Voltar à corrida</button>
      </div>
    </div>}
    {raceControlOpen && <div className="overlay" onMouseDown={event => { if (event.target === event.currentTarget) setRaceControlOpen(false) }}><div className="modal rcModal" role="dialog" aria-modal="true" aria-labelledby="rc-history-title">
      <div className="modalHead"><div><div className="overline">RACE CONTROL / {PROVIDERS[activeRace.provider].label.toUpperCase()}</div><h2 id="rc-history-title">Histórico de ocorrências</h2></div><button className="iconBtn" onClick={() => setRaceControlOpen(false)} aria-label="Fechar"><X size={20}/></button></div>
      <div className="rcFilters"><button className={raceControlFilter === 'mine' ? 'selected' : ''} onClick={() => setRaceControlFilter('mine')}>A nossa equipa ({myNotices.length})</button><button className={raceControlFilter === 'rivals' ? 'selected' : ''} onClick={() => setRaceControlFilter('rivals')}>Rivais ({rivalNotices.length})</button><button className={raceControlFilter === 'all' ? 'selected' : ''} onClick={() => setRaceControlFilter('all')}>Todos ({data.raceControl.length})</button></div>
      <div className="rcHistory">{shownNotices.map((notice: RaceNotice) => <div key={notice.id} className="rcHistoryRow"><div className="rcHistoryMeta"><time>{notice.time || '—'}</time><strong>{notice.kart ? `${racers.find(r=>r.kart===notice.kart)?.name||`Kart #${notice.kart}`} · Kart #${notice.kart}` : 'Geral'}</strong><span className={`rcMarker ${notice.type}`}>{noticeTypeLabel(notice.type)}</span></div><p>{notice.message}</p></div>)}{!shownNotices.length && <div className="rcEmpty">Não existem ocorrências deste tipo na informação recebida.</div>}</div>
      <p className="rcDisclaimer">Fonte: comunicados disponíveis no feed. O Pitmaster não assume que uma penalização foi cumprida, cancelada ou aplicada à classificação sem confirmação expressa. Correções são apresentadas separadamente.</p>
    </div></div>}
    {pitConfirmOpen&&waitingPit&&<div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setPitConfirmOpen(false)}}><div className="modal pitQuickConfirm" role="dialog" aria-modal="true" aria-labelledby="pit-confirm-title"><div className="modalHead"><div><div className="overline">LIVE TIMING · PIT AUTOMÁTICO</div><h2 id="pit-confirm-title">Quem entrou no kart?</h2></div><button className="iconBtn" onClick={()=>setPitConfirmOpen(false)} aria-label="Fechar, confirmar depois"><X size={20}/></button></div><div className="pitDetected"><Check size={22}/><div><strong>Pit registado automaticamente · Kart #{selectedKart}</strong><small>{waitingPit.exitedAt?'Saída da box detetada':'Aguardar saída da box'} · Hora de receção do sinal</small></div></div><label className="inputLabel" htmlFor="pit-confirm-driver">PILOTO QUE ENTROU</label><select id="pit-confirm-driver" className="formInput" value={pitConfirmDriver} onChange={e=>setPitConfirmDriver(e.target.value)}><option value="">Escolher piloto…</option>{drivers.names.map(n=><option key={n}>{n}</option>)}</select><button className="solidBtn full" disabled={!pitConfirmDriver} onClick={()=>confirmLivePit(pitConfirmDriver)}><Check size={19}/> CONFIRMAR {pitConfirmDriver.toUpperCase()}</button><p className="hint">A confirmação não altera os timestamps reais guardados. Se fechares esta janela, fica uma ação pendente no ecrã.</p></div></div>}
    {celebration&&<div className="overlay victoryOverlay"><div className="confettiArea" aria-hidden="true">{Array.from({length:48},(_,i)=><i key={i} style={{left:`${(i*37)%100}%`,background:['#FF6A22','#FFE07A','#36F2E0','#FF4C61'][i%4],animationDelay:`${(i%13)*0.11}s`,animationDuration:`${2+(i%5)*0.31}s`}}/>)}</div><div className="modal victoryModal" role="dialog" aria-modal="true" aria-labelledby="victory-title"><PartyPopper size={48} color="#FF6A22"/><div className="overline">A NOSSA EQUIPA CRUZOU A META</div><h2 id="victory-title">BANDEIRA DE XADREZ!</h2><h3>{celebration.team} · Kart #{selectedKart}</h3><p>Conseguimos, equipa! Grande trabalho em pista e nas boxes. Mais uma sessão concluída.</p><div className="victoryPosition">{celebration.position?`P${celebration.position} · classificação provisória`:'Classificação final por confirmar'}</div><button className="solidBtn full" onClick={()=>{setCelebration(null);setView('ranking')}}>VER RESULTADOS <ArrowRight size={17}/></button><button className="quietBtn full" onClick={()=>setCelebration(null)}>Fechar</button></div></div>}
    {showSwap && <div className="overlay" onMouseDown={event => { if (event.target === event.currentTarget) setShowSwap(false) }}><div className="modal" role="dialog" aria-modal="true" aria-labelledby="swap-title"><div className="modalHead"><div><div className="overline">DRIVER CHANGE</div><h2 id="swap-title">{active ? 'Troca de piloto' : 'Iniciar turno'}</h2></div><button className="iconBtn" onClick={() => setShowSwap(false)} aria-label="Fechar"><X size={20}/></button></div><p className="modalCopy">{active ? `Terminar o turno de ${active.driver} e iniciar o do próximo piloto.` : 'Seleciona o piloto que vai começar a conduzir.'}</p><label className="inputLabel" htmlFor="driver-next">PRÓXIMO PILOTO</label><select id="driver-next" className="formInput" value={nextDriver} onChange={event => setNextDriver(event.target.value)}><option value="">Selecionar piloto…</option>{drivers.names.map(name => <option key={name} value={name}>{name}</option>)}</select><button className="solidBtn full" disabled={!nextDriver} onClick={() => changeDriver(nextDriver)}><Check size={18}/> Confirmar {active ? 'troca' : 'início'}<ArrowRight size={17}/></button></div></div>}
    {profileOpen&&profileTeamsTarget&&createPortal(<div className="pm36ProfileTeamLink"><div><strong><Users size={17}/> Gestão de equipas</strong><small>Equipas, membros, permissões e logótipos num espaço separado das definições da aplicação.</small></div><button type="button" className="authSecondarySubmit" onClick={()=>{onProfileClose();setToolsOpen(false);setView('teams')}}><Users size={16}/> Abrir gestão de equipas <ArrowRight size={16}/></button><button type="button" className="authSecondarySubmit pm41ProfileStats" onClick={()=>{onProfileClose();openDriverIntelligence(userId)}}><Activity size={16}/> Ver as minhas estatísticas <ArrowRight size={16}/></button></div>,profileTeamsTarget)}
    {profileOpen&&profileSettingsTarget&&createPortal(<div className="pm33GeneralSettings">
      <div className="pm33SettingRow"><div><strong><Volume2 size={17}/> Alertas sonoros</strong><small>Som de avisos de stint, warnings e penalizações neste dispositivo.</small></div><button type="button" className={`pm33Toggle ${soundOn?'on':''}`} aria-pressed={soundOn} aria-label={soundOn?'Desativar alertas sonoros':'Ativar alertas sonoros'} onClick={()=>{if(!soundOn)armAudio();setSoundOn(v=>!v)}}>{soundOn?'Ligado':'Desligado'}</button></div>
      <button type="button" className="authSecondarySubmit pm33SettingAction" disabled={!soundOn} onClick={()=>{armAudio();window.setTimeout(()=>playSignal('warning'),120)}}><Volume2 size={16}/> Testar alerta sonoro</button>
      <div className="pm33SettingRow"><div><strong><GripVertical size={17}/> Organização do dashboard</strong><small>Escolhe a ordem dos cartões no painel da corrida.</small></div></div>
      <button type="button" className="authSecondarySubmit pm33SettingAction" onClick={()=>{setLayoutEditing(true);setView('race');onProfileClose()}}><GripVertical size={16}/> Organizar cartões</button>
      <button type="button" className="authSecondarySubmit pm33SettingAction" onClick={()=>{if(window.confirm('Repor a ordem original dos cartões neste dispositivo?')){setDashboardOrder(readDashboardOrder(null));setHeroOrder(readHeroOrder(null))}}}>Repor disposição original</button>
      <div className="pm33SettingRow"><div><strong><Layers3 size={17}/> Identidade da equipa</strong><small>Mostra o logo de forma discreta no fundo. Podes alterá-lo em Gestão de equipas.</small></div><button type="button" className={`pm33Toggle ${brandWatermark?'on':''}`} aria-pressed={brandWatermark} onClick={()=>setBrandWatermark(v=>!v)}>{brandWatermark?'Visível':'Oculto'}</button></div>
      <div className="pm33SettingRow"><div><strong><Gauge size={17}/> Preferências do Race Control</strong><small>Personaliza apenas os indicadores secundários. O alerta prioritário permanece sempre visível.</small></div></div>
      <label className="pm34ProfileCheck"><input type="checkbox" checked={raceControlPrefs.showTable} onChange={event=>updateRaceControlPreferences({showTable:event.target.checked})}/><span>Mostrar rivais na classificação</span></label>
      <label className="pm34ProfileCheck"><input type="checkbox" checked={raceControlPrefs.showPits} onChange={event=>updateRaceControlPreferences({showPits:event.target.checked})}/><span>Mostrar contadores de paragens</span></label>
      <label className="pm34ProfileCheck"><input type="checkbox" checked={raceControlPrefs.reverseColumns} onChange={event=>updateRaceControlPreferences({reverseColumns:event.target.checked})}/><span>Inverter os painéis de decisão e piloto</span></label>
      <button type="button" className="authSecondarySubmit pm33SettingAction" onClick={()=>updateRaceControlPreferences(DEFAULT_RACE_CONTROL_PREFS)}>Repor preferências do Race Control</button>
      <div className="pm33SettingRow"><div><strong><History size={17}/> Cópias de segurança</strong><small>Provas privadas, sessões e dados locais deste navegador. As provas de equipa mantêm-se sincronizadas.</small></div></div>
      <button type="button" className="authSecondarySubmit pm33SettingAction" onClick={exportFullBackup}>Exportar backup completo (.json)</button>
      <label className="pm33SettingImport">Restaurar backup (.json)<input type="file" accept=".json,application/json" onChange={event=>{const file=event.target.files?.[0];if(file)void importFullBackup(file);event.currentTarget.value=''}}/></label>
      <button type="button" className="authSecondarySubmit pm33SettingAction" onClick={exportData}>Exportar apenas a prova atual</button>
      <p className="pm33SettingHelp">A fonte Live Timing, os pilotos, as regras e a estratégia são configurados dentro de cada prova.</p>
    </div>,profileSettingsTarget)}
    {settingsOpen && <div className="overlay" onMouseDown={event => { if (event.target === event.currentTarget) setSettingsOpen(false) }}><div className="modal settingsModal" role="dialog" aria-modal="true" aria-labelledby="settings-title"><div className="modalHead"><div><div className="overline">CRONOMETRAGEM DA PROVA</div><h2 id="settings-title">Ligação ao Live Timing</h2></div><button className="iconBtn" onClick={() => setSettingsOpen(false)} aria-label="Fechar"><X size={20}/></button></div>
      <div className="modalSection"><div className="settingsTitle"><Link2 size={19}/> Fonte de cronometragem · {PROVIDERS[activeRace.provider].label}</div><div className="pm44ProviderQuick" role="group" aria-label="Selecionar fonte Live Timing">{Object.values(PROVIDERS).map(provider=><button type="button" key={provider.id} className={activeRace.provider===provider.id?'active':''} aria-pressed={activeRace.provider===provider.id} onClick={()=>{if(activeRace.provider!==provider.id){setCollection(c=>updateProfile(c,{...activeRace,provider:provider.id,sourceUrl:''}));setUrl('')}}}>{provider.label}</button>)}</div><label className="inputLabel" htmlFor="ws-url">{activeRace.provider === 'apex' ? 'ENDEREÇO WEBSOCKET (WSS)' : 'LINK DA PISTA RACEFACER'}</label><input id="ws-url" className="formInput" value={url} onChange={event => {setUrl(event.target.value);setCollection(c=>updateProfile(c,{...activeRace,sourceUrl:event.target.value}))}} placeholder={activeRace.provider === 'apex' ? 'wss://servidor:porta/' : 'https://live.racefacer.com/...'} autoComplete="off"/><p className="hint">{activeRace.provider==='apex'?'O conector Apex é experimental e pode ser recusado pelo servidor. Usa apenas um endereço autorizado.':activeRace.provider==='racefacer'?'Conector Socket.IO experimental baseado em mensagens observadas. A subscrição da pista e o acesso a partir deste navegador ainda não foram validados.':'Utiliza importação de snapshots normalizados.'}</p><div className="modalActions"><button className="solidBtn" disabled={activeRace.provider==='manual'} onClick={connect}><Radio size={17}/> Ligar {PROVIDERS[activeRace.provider].label}</button><button className="quietBtn" onClick={useSimulation}><Layers3 size={17}/> Race Simulator</button>{connected && <button className="quietBtn" onClick={disconnect}><Unplug size={17}/> Desligar</button>}</div><button className="textButton" onClick={() => setShowRaw(s => !s)}>{showRaw ? 'Ocultar' : 'Ver'} última mensagem recebida</button>{showRaw && <pre className="rawBox">{lastMessage || 'Ainda sem mensagens'}</pre>}</div>
      <button className="quietBtn full" onClick={() => {setSettingsOpen(false);openSetup('timing')}}>Configurar prova e fonte</button><button className="quietBtn full" onClick={() => setSettingsOpen(false)}>Fechar ligação</button>
    </div></div>}
  </div>
}

createRoot(document.getElementById('root')!).render(<AuthShell>{(openProfile,displayName,userId,profileOpen,closeProfile,avatarUrl,isAdmin)=><App onProfileOpen={openProfile} onProfileClose={closeProfile} profileOpen={profileOpen} displayName={displayName} userId={userId} profileAvatarUrl={avatarUrl} isAdmin={isAdmin}/>}</AuthShell>)
