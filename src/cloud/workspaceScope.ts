// A V0.28 guardava provas no localStorage global deste navegador.
// A V0.29 atribui o legado à primeira conta autenticada e isola o restante por user ID.
const META_OWNER='pm29:active-account'
const SLOT_PREFIX='pm29:workspace:'
const CLAIMED='pm29:legacy-claimed'
const runtimeKey=(key:string)=>key.startsWith('pitmaster-')
function snapshot(storage:Storage):Record<string,string>{
  const result:Record<string,string>={}
  for(let i=0;i<storage.length;i++){
    const key=storage.key(i)
    if(key&&runtimeKey(key))result[key]=storage.getItem(key)??''
  }
  return result
}
function erase(storage:Storage):void{
  const keys=Object.keys(snapshot(storage))
  keys.forEach(key=>storage.removeItem(key))
}
function save(storage:Storage,accountId:string):void{
  storage.setItem(SLOT_PREFIX+accountId,JSON.stringify(snapshot(storage)))
}
export function activateWorkspace(storage:Storage,accountId:string):boolean{
  if(!/^[a-f0-9-]{36}$/i.test(accountId))throw new Error('ID de conta inválido.')
  const active=storage.getItem(META_OWNER)
  if(active===accountId)return false
  if(active)save(storage,active)
  const existing=storage.getItem(SLOT_PREFIX+accountId)
  const legacy=!active&&!storage.getItem(CLAIMED)&&!existing
  const backup=snapshot(storage)
  try{
    erase(storage)
    if(existing){
      const restored=JSON.parse(existing) as Record<string,string>
      if(!restored||typeof restored!=='object'||Array.isArray(restored))throw new Error('Dados da conta inválidos.')
      for(const [key,value] of Object.entries(restored)){
        if(!runtimeKey(key)||typeof value!=='string')throw new Error('Dados da conta inválidos.')
        storage.setItem(key,value)
      }
    } else if(legacy){
      for(const [key,value] of Object.entries(backup))storage.setItem(key,value)
    }
    storage.setItem(META_OWNER,accountId)
    if(legacy){storage.setItem(CLAIMED,accountId);save(storage,accountId)}
  }catch(error){
    erase(storage)
    for(const [key,value] of Object.entries(backup))storage.setItem(key,value)
    throw error
  }
  return legacy
}
export function deactivateWorkspace(storage:Storage):void{
  const active=storage.getItem(META_OWNER)
  if(!active)return
  save(storage,active)
  erase(storage)
  storage.removeItem(META_OWNER)
}
