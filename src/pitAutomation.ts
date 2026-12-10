export type PitObservation = {kart:string;inPit?:boolean;pitCount?:number;lastPassing?:number}
export type PitTransition='enter'|'exit'|null
/** A change in the official in-pit flag is evidence, not the timestamp of the event.
 * Reconnects/stale snapshots must establish a new baseline outside this helper. */
export function pitTransition(previous:PitObservation|null,current:PitObservation|null):PitTransition {
  if(!previous||!current||current.kart!==previous.kart)return null
  if(typeof previous.inPit!=='boolean'||typeof current.inPit!=='boolean')return null
  // Counters rolling backwards indicate a restart, reset or different session.
  if(previous.pitCount!==undefined && current.pitCount!==undefined && Number.isFinite(previous.pitCount)&&Number.isFinite(current.pitCount)&&current.pitCount<previous.pitCount)return null
  if(previous.lastPassing!==undefined && current.lastPassing!==undefined && Number.isFinite(previous.lastPassing)&&Number.isFinite(current.lastPassing)&&current.lastPassing<previous.lastPassing)return null
  if(previous.inPit===false&&current.inPit===true)return 'enter'
  if(previous.inPit===true&&current.inPit===false)return 'exit'
  return null
}
