import { ApexParser } from '../apex.ts'
import type { TimingState, TimingProvider } from './types'
import {RaceFacerParser,parseRaceFacerFrame,raceFacerUrl} from './racefacer.ts'

export type TimingCallbacks = {
  onState: (state: TimingState, at: number, raw: string) => void
  onStatus: (connected: boolean, message?: string) => void
}
export type TimingConnection = { disconnect: () => void }

import {retryDelay} from './retry.ts'

export function providerSupportsLive(provider: TimingProvider): boolean {
  return provider === 'apex' || provider === 'racefacer'
}

export function connectTiming(provider: TimingProvider, address: string, callbacks: TimingCallbacks): TimingConnection {
  if (!providerSupportsLive(provider)) {
    throw Error('Este fornecedor ainda não tem um protocolo de Live Timing validado. Usa a importação JSON.')
  }
  if(provider==='racefacer') return connectRaceFacer(address,callbacks)
  let parsed: URL
  try { parsed = new URL(address) } catch { throw Error('Endereço WebSocket inválido.') }
  if (parsed.protocol !== 'wss:' || !parsed.hostname || parsed.username || parsed.password || parsed.hash) {
    throw Error('É necessário um endereço wss:// válido, sem credenciais embutidas.')
  }
  let active=true
  let attempt=0
  let ws:WebSocket|null=null
  let retry:ReturnType<typeof setTimeout>|null=null
  function open(){
    if(!active)return
    const parser=new ApexParser()
    let socket:WebSocket
    try{socket=new WebSocket(parsed.toString())}
    catch{callbacks.onStatus(false,'Apex indisponível. A tentar restabelecer ligação.');schedule();return}
    ws=socket
    socket.onopen=()=>{if(active){attempt=0;callbacks.onStatus(true,'Apex ligado. À espera dos dados desta sessão.')}}
    socket.onmessage=event=>{
      if(!active || ws!==socket || typeof event.data!=='string')return
      const at=Date.now()
      try{callbacks.onState(parser.apply(event.data,at),at,event.data)}
      catch{callbacks.onStatus(true,'Mensagem Apex não interpretada; o estado anterior foi mantido.')}
    }
    socket.onerror=()=>{if(active)callbacks.onStatus(false,'Apex: ligação com falha. A tentar restabelecer.')}
    socket.onclose=()=>{
      if(!active||ws!==socket)return
      callbacks.onStatus(false,'Apex desligado. A reconectar automaticamente; evita decisões com dados antigos.')
      schedule()
    }
  }
  function schedule(){
    if(!active||retry!==null)return
    retry=setTimeout(()=>{retry=null;open()},retryDelay(attempt++))
  }
  open()
  return {disconnect:()=>{active=false;if(retry!==null)clearTimeout(retry);ws?.close()}}

}


function connectRaceFacer(address: string,callbacks:TimingCallbacks):TimingConnection {
  const {slug,websocket}=raceFacerUrl(address)
  let parser=new RaceFacerParser(slug)
  let closed=false,attempt=0,ws:WebSocket|null=null,retry:ReturnType<typeof setTimeout>|undefined
  function open() {
    if(closed)return
    parser=new RaceFacerParser(slug)
    try{ws=new WebSocket(websocket)}catch{callbacks.onStatus(false,'RaceFacer indisponível. A reconectar.');schedule();return}
    const socket=ws
    socket.onopen=()=>{if(!closed)callbacks.onStatus(true,'Socket.IO ligado; à espera de dados de cronometragem da pista.')}
    socket.onmessage=event=>{
      if(closed||typeof event.data!=='string')return
      const raw=event.data as string
      if(raw.startsWith('0')) { // Engine.IO open packet: initiate Socket.IO namespace.
        try{socket.send('40')}catch{/* connection may close */}
        return
      }
      if(raw==='2'){try{socket.send('3')}catch{/* closed */};return}
      if(raw.startsWith('40'))return
      const frame=parseRaceFacerFrame(raw,slug)
      if(!frame)return
      attempt=0
      try{callbacks.onState(parser.apply(frame,Date.now()),Date.now(),raw)}
      catch{callbacks.onStatus(true,'Snapshot RaceFacer inválido; dados anteriores mantidos.')}
    }
    socket.onerror=()=>{if(!closed)callbacks.onStatus(false,'Não foi possível estabelecer ligação RaceFacer. Verifica acesso do navegador ao servidor.')}
    socket.onclose=()=>{
      if(closed)return
      callbacks.onStatus(false,'Ligação RaceFacer interrompida; a tentar reconectar.')
      schedule()
    }
  }
  function schedule(){if(closed||retry!==undefined)return;retry=setTimeout(()=>{retry=undefined;open()},retryDelay(attempt++))}
  open()
  return {disconnect:()=>{closed=true;if(retry!==undefined)clearTimeout(retry);ws?.close()}}
}
