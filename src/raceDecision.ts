import type {CopilotAction, CopilotActionKind} from './copilot.ts'

export type DecisionTone='neutral'|'info'|'attention'|'critical'
export type DecisionAction='setup'|'select-kart'|'penalties'|'copilot'|'ranking'|'strategy'|'pit'
export type RaceDecision={tone:DecisionTone;eyebrow:string;title:string;description:string;button:string;action:DecisionAction;source:string;copilotKind:CopilotActionKind|null}
export type DecisionInput={
 mode:'demo'|'live'|'sim'|'import'|'empty';liveFresh:boolean;hasFeed:boolean;selectedKart:boolean;
 penaltyCount:number;pitActive:boolean;action:CopilotAction
}

/** A mesma hierarquia de urgência é usada no desktop e mobile.
 * Não recomenda decisões a partir de uma fonte de dados ausente, histórica ou desatualizada.
 */
export function raceDecision(p:DecisionInput):RaceDecision{
 const safe=(eyebrow:string,title:string,description:string,button:string,action:DecisionAction,source:string,tone:DecisionTone='info'):RaceDecision=>({eyebrow,title,description,button,action,source,tone,copilotKind:null})
 if(p.mode==='empty')return safe('COMEÇAR','Liga a cronometragem da prova','Depois de ligar o Live Timing, escolhe o kart e acompanha a corrida sem configurações desnecessárias.','Configurar Live Timing','setup','Sem dados oficiais')
 if(p.mode==='live'&&!p.liveFresh)return safe('VERIFICAR LIGAÇÃO','Sem dados recentes da pista','O feed deixou de atualizar. Confirma a ligação antes de comunicar posições ou decisões de estratégia.','Ver ligação','setup','Cronometragem desatualizada','attention')
 if(p.mode==='live'&&!p.hasFeed)return safe('AGUARDAR PARTICIPANTES','À espera de classificação','A ligação está ativa, mas a pista ainda não enviou karts. Não existem posições oficiais para analisar.','Ver ligação','setup','Sem classificação recebida','attention')
 if(p.mode==='demo'||p.mode==='import')return safe('MODO CONSULTA','Estás a consultar dados guardados','Estes dados não representam o estado atual de uma corrida. Para gerir uma endurance em tempo real, liga o timing.','Ligar Live Timing','setup','Dados não são em direto')
 if(p.hasFeed&&!p.selectedKart)return safe('PRIMEIRO PASSO','Escolhe o kart da equipa','Seleciona o kart que vais acompanhar para ativar os indicadores específicos e os alertas.','Selecionar kart','select-kart','Seleção necessária')
 if(p.penaltyCount>0)return safe('AÇÃO PRIORITÁRIA','Confirma a penalização pendente','O Race Control comunicou uma penalização. Confirma a sanção antes de tomar decisões nas boxes.','Ver penalização','penalties','Ocorrência comunicada pelo feed','critical')
 if(p.pitActive)return safe('BOXES','Pit stop em curso','O cronómetro da box está ativo. Confirma a duração e regista a saída quando acontecer.','Registar saída','pit','Registo operacional','attention')
 if(p.action.kind==='monitor')return safe('SITUAÇÃO ESTÁVEL','Sem ações urgentes','Mantém o olho no stint, nas paragens obrigatórias e nos rivais diretos.','Ver estratégia','strategy',p.mode==='sim'?'Dados simulados':'Sem alertas prioritários','neutral')
 return {tone:p.action.severity==='critical'?'critical':p.action.severity==='attention'?'attention':p.action.severity==='info'?'info':'neutral',eyebrow:'PRÓXIMA AÇÃO',title:p.action.title,description:p.action.description,button:p.action.button,action:'copilot',source:p.mode==='sim'?'Decisão com dados simulados':'Sugestão sujeita a confirmação',copilotKind:p.action.kind}
}
