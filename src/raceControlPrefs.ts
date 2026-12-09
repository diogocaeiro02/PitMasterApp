export type RaceControlPrefs={showTable:boolean;showPits:boolean;reverseColumns:boolean}
export const RACE_CONTROL_PREFS_KEY='pitmaster-race-control-layout-v1'
export const DEFAULT_RACE_CONTROL_PREFS:RaceControlPrefs={showTable:true,showPits:true,reverseColumns:false}
export function readRaceControlPrefs(raw:string|null):RaceControlPrefs {
  if(!raw)return {...DEFAULT_RACE_CONTROL_PREFS}
  try {
    const value=JSON.parse(raw) as Partial<RaceControlPrefs>
    return {
      showTable:typeof value.showTable==='boolean'?value.showTable:true,
      showPits:typeof value.showPits==='boolean'?value.showPits:true,
      reverseColumns:typeof value.reverseColumns==='boolean'?value.reverseColumns:false,
    }
  }catch{return {...DEFAULT_RACE_CONTROL_PREFS}}
}
