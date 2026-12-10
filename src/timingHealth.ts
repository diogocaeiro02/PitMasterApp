export const FEED_STALE_AFTER_MS=45_000
export type TimingMode='demo'|'live'|'sim'|'import'|'empty'
export type TimingHealthState='fresh'|'waiting'|'stale'|'offline'|'simulation'|'archive'|'no-feed'
export function timingHealth(mode:TimingMode,connected:boolean,lastReceivedAt:number|null,now:number,participants:number){
 const ageMs=lastReceivedAt===null?null:Math.max(0,now-lastReceivedAt)
 const fresh=mode==='live' && connected && ageMs!==null && ageMs<=FEED_STALE_AFTER_MS
 const status:TimingHealthState=mode==='sim'?'simulation':mode==='demo'||mode==='import'?'archive':mode==='empty'?'no-feed':
   !connected?'offline':ageMs===null?'waiting':!fresh?'stale':participants===0?'waiting':'fresh'
 return {ageMs,fresh,status,mayUseLivePosition:fresh && participants>0}
}
export function timingAgeLabel(ageMs:number|null){
 if(ageMs===null)return 'Sem pacote recebido'
 const seconds=Math.floor(Math.max(0,ageMs)/1000)
 if(seconds<60)return `Último pacote há ${seconds} s`
 return `Último pacote há ${Math.floor(seconds/60)} min ${String(seconds%60).padStart(2,'0')} s`
}
