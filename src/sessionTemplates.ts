import type {SessionKind,UniversalSession} from './domain/universalRace.ts'
export type SessionTemplate='qual-endurance'|'full-endurance'|'superqual-endurance'
export const SESSION_TEMPLATES:Record<SessionTemplate,{label:string;description:string;kinds:SessionKind[]}>= {
 'qual-endurance':{label:'Qualificação + endurance',description:'Duas fases, com dados independentes.',kinds:['qualifying','endurance']},
 'full-endurance':{label:'Treinos + qualificação + endurance',description:'Preparação, qualificação e corrida.',kinds:['practice','qualifying','endurance']},
 'superqual-endurance':{label:'Qualificação + superqualificação + endurance',description:'Inclui a fase opcional de superqualificação.',kinds:['qualifying','superqualifying','endurance']}
}
/** Nunca duplica automaticamente uma fase ao aplicar um modelo rápido. */
export function missingSessionKinds(sessions:Pick<UniversalSession,'kind'>[],template:SessionTemplate):SessionKind[]{
 const existing=new Set(sessions.map(s=>s.kind))
 return SESSION_TEMPLATES[template].kinds.filter(kind=>!existing.has(kind))
}
