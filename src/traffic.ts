/** Race traffic detector: provisional timing-based hints, NOT GPS or a causal diagnosis.
 * It never authorises a pit or claims to know that a kart is physically blocked.
 */
import type { TimedLap } from './pace.ts'
import { median } from './pace.ts'
import type { Passage } from './timing/types.ts'

export type TrafficInsight = {
  state: 'insufficient'|'clear'|'approaching'|'suspected'
  confidence: 'indisponivel'|'baixa'|'moderada'
  headline: string
  explanation: string
  aheadKarts: string[]
  paceLossMs: number | null
  estimatedLossTwoLapsMs: number | null
  sampleOwn: number
  samplePeers: number
}

const validLap = (lap:TimedLap) => Number.isFinite(lap.durationMs) && lap.durationMs>=20_000 && lap.durationMs<=240_000
const med = (v:number[]) => median(v) ?? 0
const unique = (laps:TimedLap[]) => {
  const seen=new Set<string>()
  return laps.filter(l=>{if(seen.has(l.id))return false;seen.add(l.id);return true})
}

export function analyzeTraffic(input:{
  laps:TimedLap[]; passages:Passage[]; kart:string; now:number
}):TrafficInsight {
  const noData=(reason:string):TrafficInsight=>({state:'insufficient',confidence:'indisponivel',headline:'Tráfego por avaliar',explanation:reason,aheadKarts:[],paceLossMs:null,estimatedLossTwoLapsMs:null,sampleOwn:0,samplePeers:0})
  if(!input.kart)return noData('Seleciona o kart da equipa para comparar ritmo e passagens.')
  const laps=unique(input.laps).filter(validLap)
  const own=laps.filter(l=>l.kart===input.kart).slice(-10)
  if(own.length<7)return {...noData('Precisamos de pelo menos sete voltas válidas para comparar ritmo anterior e recente.'),sampleOwn:own.length}
  const recent=own.slice(-3), baseline=own.slice(-7,-3)
  const nowReference=recent.at(-1)!.receivedAt
  // Compare each rival's recent window with its own preceding laps; do not
  // interpret a global track slowdown as a traffic jam affecting our kart only.
  const byKart=new Map<string,TimedLap[]>()
  for(const lap of laps){if(lap.kart===input.kart)continue;const a=byKart.get(lap.kart)??[];a.push(lap);byKart.set(lap.kart,a)}
  const peerChanges:number[]=[]
  for(const peer of byKart.values()){
    const valid=peer.slice(-7)
    if(valid.length<6)continue
    if(Math.abs(valid.at(-1)!.receivedAt-nowReference)>180_000)continue
    peerChanges.push(med(valid.slice(-3).map(l=>l.durationMs))-med(valid.slice(0,-3).map(l=>l.durationMs)))
  }
  const ownChange=med(recent.map(l=>l.durationMs))-med(baseline.map(l=>l.durationMs))
  const relativeLoss=peerChanges.length>=2?Math.max(0,ownChange-med(peerChanges)):null
  const ownBase=med(baseline.map(l=>l.durationMs))

  // These are NOT GPS coordinates. Require same checkpoint, near-synchronous
  // passage and lap parity to reduce false physical-neighbour claims.
  const ourPass=[...input.passages].reverse().find(p=>p.kart===input.kart&&['META','S1','S2'].includes(p.marker)&&input.now-p.receivedAt<=120_000)
  const aheadKarts:string[]=[]
  if(ourPass){
    const closest=new Map<string,Passage>()
    for(const pass of input.passages){
      if(pass.kart===input.kart||pass.marker!==ourPass.marker)continue
      const gap=ourPass.receivedAt-pass.receivedAt
      if(gap<=0||gap>12_000)continue
      if(ourPass.lap!==null&&pass.lap!==null&&Math.abs(pass.lap-ourPass.lap)>1)continue
      const existing=closest.get(pass.kart)
      if(!existing||pass.receivedAt>existing.receivedAt)closest.set(pass.kart,pass)
    }
    for(const pass of [...closest.values()].sort((a,b)=>b.receivedAt-a.receivedAt)){
      const peer=byKart.get(pass.kart)?.slice(-3)
      if(peer?.length===3 && med(peer.map(l=>l.durationMs))>=ownBase+350)aheadKarts.push(pass.kart)
    }
  }
  const peers=peerChanges.length
  const loss=relativeLoss!==null && relativeLoss>=700 && ownChange>=800 ?relativeLoss:null
  const slowing=loss!==null
  const pack=aheadKarts.length>=2
  const state:TrafficInsight['state']=pack&&slowing?'suspected':pack?'approaching':'clear'
  const confidence:TrafficInsight['confidence']=state==='suspected'&&peers>=3?'moderada':state==='clear'?'baixa':'baixa'
  const estimatedLossTwoLapsMs=slowing?Math.round(Math.min(6000,loss)*2):null
  const headline=state==='suspected'?'Possível perda de ritmo por tráfego':state==='approaching'?'Grupo de karts mais lentos à frente':'Sem pelotão lento confirmado'
  const explanation= state==='suspected'
    ?`O nosso ritmo caiu ${(loss!/1000).toFixed(2)} s/volta face à evolução de ${peers} rivais; ${aheadKarts.length} karts com ritmo inferior passaram recentemente antes de nós no mesmo ponto. Pode ser tráfego, mas não confirma bloqueio físico.`
    :state==='approaching'
      ?`${aheadKarts.length} karts com ritmo inferior passaram à nossa frente no mesmo ponto de cronometragem. Há risco de aproximação, mas sem GPS não sabemos a distância em pista nem se serão ultrapassados.`
      :`Não há sinais conjuntos suficientes de pelotão lento. ${peers<2?'É necessário mais histórico dos adversários.':'A perda relativa de ritmo ou a proximidade não está confirmada.'}`
  return {state,confidence,headline,explanation,aheadKarts,paceLossMs:loss,estimatedLossTwoLapsMs,sampleOwn:own.length,samplePeers:peers}
}
