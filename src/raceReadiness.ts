export type ReadinessStep='identity'|'rules'|'team'|'timing'|'review'
export type ReadinessInput={
 hasTrack:boolean;hasKart:boolean;hasDrivers:boolean;validRules:boolean;hasPlan:boolean;
 provider:'apex'|'racefacer'|'manual';hasTimingAddress:boolean;timingConnected:boolean;hasParticipants:boolean;hasKartInFeed:boolean
}
export function raceReadiness(input:ReadinessInput){
 const checks:{id:string;title:string;ready:boolean;step:ReadinessStep;requiredForLive:boolean}[]=[
  {id:'track',title:'Pista identificada',ready:input.hasTrack,step:'identity',requiredForLive:false},
  {id:'kart',title:'Kart da equipa identificado',ready:input.hasKart,step:'identity',requiredForLive:true},
  {id:'drivers',title:'Pilotos identificados',ready:input.hasDrivers,step:'team',requiredForLive:true},
  {id:'rules',title:'Regulamento validado',ready:input.validRules,step:'rules',requiredForLive:true},
  {id:'plan',title:'Estratégia inicial calculada',ready:input.hasPlan,step:'review',requiredForLive:false},
  {id:'timing-address',title:'Fonte de cronometragem configurada',ready:input.provider!=='manual'&&input.hasTimingAddress,step:'timing',requiredForLive:true},
  {id:'connected',title:'Live Timing ligado (confirmação da sessão)',ready:input.timingConnected,step:'timing',requiredForLive:true},
  {id:'participants',title:'Participantes recebidos do Live Timing',ready:input.hasParticipants,step:'timing',requiredForLive:true},
  {id:'our-kart',title:'Nosso kart identificado no feed',ready:input.hasKartInFeed,step:'timing',requiredForLive:true},
 ]
 const critical=checks.filter(c=>c.requiredForLive&&!c.ready)
 const missing=checks.filter(c=>!c.ready)
 return {
  checks, critical,missing,readyForLive:critical.length===0,
  title:critical.length?'Preparação por confirmar':'Condições mínimas de operação verificadas',
  detail:critical.length?'Podes consultar a prova, mas não uses o painel para decisões reais até confirmares as condições em falta.':'Verifica ainda a sessão oficial e o regulamento da prova antes de tomar decisões.'
 }
}
