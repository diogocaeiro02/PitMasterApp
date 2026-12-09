/** Identificador de piloto: inicial do primeiro nome + ponto + apelido. */
export function pilotUsername(firstName:string,lastName:string):string{
  const normal=(text:string)=>text.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]/g,'')
  const first=normal(firstName),last=normal(lastName)
  return first&&last?`${first[0]}.${last.slice(0,28)}`:''
}
