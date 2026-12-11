export type OperationsAction='timing'|'notices'|'strategy'
export type OperationsAlert={id:string;level:'critical'|'warning';title:string;description:string;action:OperationsAction;actionLabel:string}
export type OperationsInput={mode:'demo'|'live'|'sim'|'import'|'empty';liveFresh:boolean;penalties:number;warnings:number;pitActive:boolean;stintRemaining:string|null}

/** Converts a runtime-only stint clock HH:MM:SS or MM:SS into seconds. Invalid clocks are never interpreted as an emergency. */
export function remainingClockSeconds(value:string|null):number|null{
 if(!value||!/^(\d{1,2}:)?\d{1,2}:\d{2}$/.test(value))return null
 const parts=value.split(':').map(Number)
 if(parts.some(n=>!Number.isFinite(n))||parts[parts.length-1]>=60||parts.length===3&&parts[1]>=60)return null
 return parts.length===3?parts[0]*3600+parts[1]*60+parts[2]:parts[0]*60+parts[1]
}
/** Priorities are operational prompts, not official decisions or automatic penalties. */
export function operationsAlerts(input:OperationsInput):OperationsAlert[]{
 if(input.mode==='sim'||input.mode==='demo'||input.mode==='import')return []
 const result:OperationsAlert[]=[]
 if(input.mode==='live'&&!input.liveFresh)result.push({id:'stale',level:'critical',title:'Feed sem dados recentes',description:'Não uses os intervalos ou posições para decidir.',action:'timing',actionLabel:'Ver ligação'})
 if(input.penalties>0)result.push({id:'penalties',level:'critical',title:`${input.penalties} penalização(ões) por verificar`,description:'Confirma a decisão oficial do Race Control.',action:'notices',actionLabel:'Ver ocorrências'})
 const seconds=remainingClockSeconds(input.stintRemaining)
 if(!input.pitActive&&seconds!==null&&seconds<=300)result.push({id:'stint',level:seconds<=60?'critical':'warning',title:seconds<=60?'Limite de stint iminente':'Preparar próxima troca',description:`Restam ${input.stintRemaining} até ao limite configurado.`,action:'strategy',actionLabel:'Ver estratégia'})
 if(input.warnings>0&&input.penalties===0)result.push({id:'warnings',level:'warning',title:`${input.warnings} aviso(s) a consultar`,description:'Verifica se dizem respeito ao teu kart.',action:'notices',actionLabel:'Race Control'})
 return result
}
