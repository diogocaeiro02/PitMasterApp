/**
 * Apex's text protocol contains many `key|style|value` commands in one
 * WebSocket frame. The commands are separated by whitespace, NOT reliably by
 * newlines. Values can themselves contain spaces (HTML grid, CSS, notices).
 * We only recognize a new command if a whitespace boundary is followed by a
 * well-formed key and a pipe. Never split the HTML grid on ordinary spaces.
 */
export type ApexCommand = {key:string;style:string;value:string}
const COMMAND_START=/(?:^|\s)(?=[a-zA-Z][a-zA-Z0-9_]*\|)/g

export function apexCommands(raw:string):ApexCommand[] {
  const starts:number[]=[]
  for(const match of raw.matchAll(COMMAND_START)) {
    const offset=match.index+(match[0].length===0?0:match[0].length)
    if(starts[starts.length-1]!==offset)starts.push(offset)
  }
  if(!starts.length && /^[a-zA-Z][a-zA-Z0-9_]*\|/.test(raw))starts.push(0)
  const commands:ApexCommand[]=[]
  for(let i=0;i<starts.length;i++) {
    const token=raw.slice(starts[i],starts[i+1]??raw.length).trim()
    const first=token.indexOf('|'),second=token.indexOf('|',first+1)
    if(first<1||second<0)continue
    commands.push({key:token.slice(0,first),style:token.slice(first+1,second),value:token.slice(second+1)})
  }
  return commands
}

/** Counts as a validated classification only when a valid grid has kart rows. */
export function apexFeedLabel(connected:boolean,packets:boolean,participants:number):string {
  if(!connected)return 'Desligado'
  if(!packets)return 'Ligado · à espera de mensagens'
  if(participants===0)return 'Ligado · classificação por identificar'
  return `${participants} karts identificados`
}
