import { parseRaceControl } from './raceControl'
import { parseLapTime, isPlausibleLapMs } from './pace'
import { emptyTiming } from './timing/types'
import type { Racer, TimingState } from './timing/types'
import {apexCommands} from './apexProtocol'
export { emptyTiming } from './timing/types'
export type { Racer, Passage, TimingState } from './timing/types'

/**
 * The Apex snapshot arrives as `grid||<tbody>...</tbody>`, i.e. NOT valid
 * standalone HTML. DOMParser silently discards TR elements in this case.
 * Restore the required TABLE parent in a detached inert document.
 */
function gridDocument(html:string):Document {
  const normalized=html.trim()
  return new DOMParser().parseFromString(
    /^\s*<table(?:\s|>)/i.test(normalized)?normalized:`<table>${normalized}</table>`,
    'text/html'
  )
}
function text(node:Element|null|undefined):string {return (node?.textContent||'').trim()}
function columns(header:Element):Record<string,string> {
  const found:Record<string,string>={}
  Array.from(header.querySelectorAll(':scope > td')).forEach((td,index)=>{
    const column=td.getAttribute('data-id')||`c${index+1}`
    const kind=td.getAttribute('data-type')||''
    if(/^c\d+$/.test(column))found[column]=kind
  })
  return found
}
function parseGrid(grid:string):{racers:Racer[];colTypes:Record<string,string>} {
  const doc=gridDocument(grid)
  const header=doc.querySelector('tr.head')
  if(!header)return {racers:[],colTypes:{}}
  const colTypes=columns(header)
  const headerCells=Array.from(header.querySelectorAll(':scope > td'))
  const types=headerCells.map(td=>td.getAttribute('data-type')||'')
  const racers=Array.from(doc.querySelectorAll('tr[data-id]'))
    .filter(tr=>tr!==header&&/^r\d+$/.test(tr.getAttribute('data-id')||''))
    .map(tr=>{
      const cells=Array.from(tr.querySelectorAll(':scope > td'))
      const get=(type:string)=>{
        const index=types.indexOf(type)
        return index<0?'':text(cells[index])
      }
      const rawPosition=types.includes('rk')?get('rk'):(tr.getAttribute('data-pos')||'')
      const position=/^\d+$/.test(rawPosition)&&Number(rawPosition)>0?Number(rawPosition):null
      const count=get('tlp')
      return {
        id:tr.getAttribute('data-id')||'',position,
        kart:get('no'),name:get('dr'),gap:get('gap'),interval:get('int'),
        lastLap:get('llp'),bestLap:get('blp'),onTrack:get('otr'),pits:get('pit'),pitCount:/^\d+$/.test(get('pit'))?Number(get('pit')):undefined,
        laps:count!==''&&/^\d+$/.test(count)?Number(count):null,
        sectors:[get('s1'),get('s2'),get('s3')] as [string,string,string]
      }
    }).filter(r=>r.id&&r.kart)
  return {racers,colTypes}
}

/** The first integer in a META marker is the completed lap, in milliseconds.
 * Apex sometimes includes a second, track-specific integer after it; that
 * field is NOT a second completed lap and must not be added to history.
 * Examples actually observed: `r4972|*|49807|`, `r36|*|81891|26659`.
 */
export function apexMetaLapMs(raw:string):number|null {
  const match=raw.trim().match(/^(\d{4,7})(?:\|\d+)*\|?$/)
  if(!match)return null
  const durationMs=Number(match[1])
  return isPlausibleLapMs(durationMs)?durationMs:null
}
function displayLapMs(ms:number):string {
  const seconds=Math.floor(ms/1000)
  const millisecond=String(ms%1000).padStart(3,'0')
  const minute=Math.floor(seconds/60)
  return minute?`${minute}:${String(seconds%60).padStart(2,'0')}.${millisecond}`:`${seconds}.${millisecond}`
}

export class ApexParser {
  private colTypes:Record<string,string>={}
  private state:TimingState=structuredClone(emptyTiming)
  private sessionMode=''
  private finishSignal=false
  private finished=false
  private timeLeftSeconds:number|null=null
  private recentMeta=new Map<string,{receivedAt:number;durationMs:number;lapAtMeta:number|null;recordId:string}>()
  private recordLap(racer:Racer,timestamp:number,evidence:'passage'|'lap-counter',confirmedDurationMs:number|null=null):string|null {
    const durationMs=confirmedDurationMs??parseLapTime(racer.lastLap)
    if(durationMs===null||!isPlausibleLapMs(durationMs))return null
    const lap=racer.laps
    const match=this.state.lapHistory.findIndex(item=>item.kart===racer.kart && (
      lap!==null
        ? item.lap===lap
        : item.lap===null && item.durationMs===durationMs && Math.abs(item.receivedAt-timestamp)<=3_000
    ))
    const id=match>=0?this.state.lapHistory[match].id:`${racer.id}-${lap??'sem-volta'}-${timestamp}-${durationMs}`
    const item={id,kart:racer.kart,lap,durationMs,
      receivedAt:timestamp,sectors:racer.sectors.map(s=>parseLapTime(s)) as [number|null,number|null,number|null],evidence}
    if(match>=0){
      // A raw META time is more authoritative than a lap-counter estimate
      // made using an older Last lap cell. Repeated frames do not create laps.
      if(evidence==='passage'&&this.state.lapHistory[match].evidence!=='passage')this.state.lapHistory[match]=item
      return id
    }
    this.state.lapHistory.push(item)
    this.state.lapHistory=this.state.lapHistory.slice(-5000)
    return id
  }
  private reconcileCounterAfterMeta(racer:Racer,previous:number,timestamp:number):boolean {
    // Apex may emit META and increment the lap-count cell in separate frames.
    // The later counter increment must relabel the already registered finish,
    // rather than create a duplicate using the now-stale Last lap cell.
    const recent=this.recentMeta.get(racer.kart)
    if(!recent||recent.lapAtMeta!==previous||timestamp-recent.receivedAt>5_000||timestamp<recent.receivedAt)return false
    const found=this.state.lapHistory.findIndex(item=>item.id===recent.recordId)
    if(found<0)return false
    const existing=this.state.lapHistory.findIndex((item,i)=>i!==found&&item.kart===racer.kart&&item.lap===racer.laps)
    if(existing>=0){
      // Preserve the timestamp/duration observed at the actual finish.
      this.state.lapHistory.splice(existing,1)
    }
    const lapRecord=this.state.lapHistory.find(item=>item.id===recent.recordId)
    if(!lapRecord)return false
    lapRecord.lap=racer.laps
    this.recentMeta.delete(racer.kart)
    return true
  }
  public reset(){this.colTypes={};this.state=structuredClone(emptyTiming);this.sessionMode='';this.finishSignal=false;this.finished=false;this.timeLeftSeconds=null;this.recentMeta.clear()}
  public snapshot():TimingState{return {...this.state,racers:this.state.racers.map(r=>({...r,sectors:[...r.sectors] as [string,string,string]})),passages:[...this.state.passages],lapHistory:[...this.state.lapHistory],raceControl:[...this.state.raceControl]}}
  public apply(raw:string,timestamp=Date.now()):TimingState {
    const commands=apexCommands(raw)
    if(commands.some(cmd=>cmd.key==='init'))this.reset()
    const beforeLaps=new Map(this.state.racers.map(r=>[r.kart,r.laps]))
    for(const {key,style,value} of commands){
      if(key==='init')this.sessionMode=style
      else if(key==='light'&&style==='lf')this.finishSignal=true
      else if(key==='grid') {
        const grid=parseGrid(value)
        // A new grid within the SAME session is a ranking refresh, not a
        // session reset. Older code wiped passages and lap history here,
        // causing lost stint statistics whenever Apex resent the full table.
        // The actual session reset happens on `init` above.
        if(Object.keys(grid.colTypes).length){
          const previousByKart=new Map(this.state.racers.map(r=>[r.kart,r]))
          for(const racer of grid.racers){
            const previous=previousByKart.get(racer.kart)
            if(previous?.lastEvent)racer.lastEvent=previous.lastEvent
          }
          this.colTypes=grid.colTypes
          this.state.racers=grid.racers
        }
      } else if(key==='title1')this.state.title=value
      else if(key==='title2')this.state.session=value
      else if(key==='track')this.state.track=value
      else if(key==='com'){
        this.state.raceControl=parseRaceControl(value)
        // A new init can contain old notices; only the live finish signal
        // followed by a chequered event marks this session as complete.
        if(this.finishSignal&&/data-flag=["']chequered["']/i.test(value))this.finished=true
      }
      else if(key==='dyn1'&&(style==='countdown'||style==='count')) {
        // Apex countdown is observed as milliseconds; display mm:ss,
        // never as the unformatted integer sent in the wire protocol.
        const ms=Number(value)
        if(/^\d+$/.test(value)&&Number.isSafeInteger(ms)) {
          const seconds=Math.max(0,Math.floor(ms/1000))
          this.timeLeftSeconds=seconds
          this.state.counter=`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`
        }else {this.timeLeftSeconds=null;this.state.counter=value}
      } else if(key==='dyn1'&&style==='text'){
        // During or after the chequered flag Apex also sends a formatted clock.
        const match=value.trim().match(/^(?:(\d+):)?([0-5]?\d):([0-5]\d)$/)
        this.state.counter=value.trim()
        this.timeLeftSeconds=match?(Number(match[1]||0)*3600+Number(match[2])*60+Number(match[3])):null
      } else {
        const cell=key.match(/^(r\d+)(c\d+)$/)
        if(cell){
          const racer=this.state.racers.find(r=>r.id===cell[1]);if(!racer)continue
          const field=this.colTypes[cell[2]]
          if(field==='rk')racer.position=/^\d+$/.test(value)&&Number(value)>0?Number(value):null
          else if(field==='no')racer.kart=value
          else if(field==='dr')racer.name=value
          else if(field==='gap')racer.gap=value
          else if(field==='int')racer.interval=value
          else if(field==='llp')racer.lastLap=value
          else if(field==='blp')racer.bestLap=value
          else if(field==='pit'){racer.pits=value;racer.pitCount=/^\d+$/.test(value)?Number(value):undefined}
          else if(field==='otr')racer.onTrack=value
          else if(field==='tlp')racer.laps=/^\d+$/.test(value)?Number(value):null
          else if(field==='s1')racer.sectors[0]=value
          else if(field==='s2')racer.sectors[1]=value
          else if(field==='s3')racer.sectors[2]=value
        }else if(/^r\d+$/.test(key)&&style==='#'){
          const racer=this.state.racers.find(r=>r.id===key)
          if(racer)racer.position=/^\d+$/.test(value)&&Number(value)>0?Number(value):null
        }else if(/^r\d+$/.test(key)&&style==='*out'){
          // Out/finished is a state marker, not a sector or an extra lap.
          const racer=this.state.racers.find(r=>r.id===key)
          if(racer)racer.lastEvent='FORA'
        }else if(/^r\d+$/.test(key)&&['*','*i1','*i2'].includes(style)){
          const racer=this.state.racers.find(r=>r.id===key)
          if(!racer)continue
          const marker=style==='*'?'META':style==='*i1'?'S1':style==='*i2'?'S2':style
          let eventMs:number|null=null
          let durationMs:number|null=null
          if(marker==='META'){
            eventMs=apexMetaLapMs(value)
            if(eventMs!==null){
              // Measured completion time wins over any earlier grid cell.
              racer.lastLap=displayLapMs(eventMs)
            }
            durationMs=eventMs??parseLapTime(racer.lastLap)
            const prior=this.recentMeta.get(racer.kart)
            // Avoid counting retransmitted META frames as extra laps OR passages.
            if(durationMs!==null && prior?.durationMs===durationMs && timestamp-prior.receivedAt<=3_000 && timestamp>=prior.receivedAt)continue
          }
          racer.lastEvent=marker
          this.state.passages.push({id:`${timestamp}-${key}-${this.state.passages.length}`,kart:racer.kart,name:racer.name,marker,receivedAt:timestamp,lap:racer.laps})
          this.state.passages=this.state.passages.slice(-1200)
          if(marker==='META'){
            const recordId=this.recordLap(racer,timestamp,'passage',eventMs)
            if(recordId&&durationMs!==null)this.recentMeta.set(racer.kart,{receivedAt:timestamp,durationMs,lapAtMeta:racer.laps,recordId})
          }
        }
      }
    }
    // Some Apex tracks publish updated last-lap + lap-count cells but omit
    // META events. Capture a real reported duration on a counter increment,
    // without synthesizing millisecond checkpoint gaps or past laps at init.
    for(const racer of this.state.racers){
      const previous=beforeLaps.get(racer.kart)
      if(previous!==null&&previous!==undefined&&racer.laps!==null&&racer.laps>previous){
        if(!this.reconcileCounterAfterMeta(racer,previous,timestamp))this.recordLap(racer,timestamp,'lap-counter')
      }
    }
    // Session identity is attached to each frame so Race 36 and Race 37
    // never share an archive key. Do not equate an Apex session with the
    // Pitmaster session configured by the team.
    const kindList=Object.values(this.colTypes)
    this.state.meta={provider:'apex',sessionId:this.state.session||'por-identificar',
      status:this.finished?'finished':'live',isFinished:this.finished,
      rankingKey:this.sessionMode==='p'?'by_time':'by_position',
      isEndurance:false,hasPits:kindList.includes('pit'),hasStint:false,
      timeLeftSeconds:this.timeLeftSeconds,
      numberOfSectors:['s1','s2','s3'].filter(kind=>kindList.includes(kind)).length||null,
      newFinishKarts:[]}
    return this.snapshot()
  }
}
export {passageNeighbors} from './trackProximity.ts'
