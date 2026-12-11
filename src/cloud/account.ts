import type {CloudConfig,CloudSession} from './room.ts'

export type Account={id:string;email:string;firstName?:string;lastName?:string}
export type AccountProfile={id:string;display_name:string;first_name:string|null;last_name:string|null;pilot_username:string|null;avatar_path:string|null}

async function call<T>(config:CloudConfig,session:CloudSession,path:string,init:RequestInit={}):Promise<T>{
  const response=await fetch(config.url+path,{...init,headers:{apikey:config.key,Authorization:`Bearer ${session.accessToken}`,
    'Content-Type':'application/json',...init.headers}})
  const body:unknown=response.status===204?null:await response.json().catch(()=>null)
  if(!response.ok){const message=body as {message?:string;error?:string;code?:string}|null
    throw new Error(message?.message||message?.error||`Erro de autenticação (${response.status}).`)}
  return body as T
}

// Valida a sessão com o serviço de autenticação: não confia apenas no JWT guardado no navegador.
export async function fetchAccount(config:CloudConfig,session:CloudSession):Promise<Account>{
  const result=await call<{id:string;email?:string;user_metadata?:{first_name?:unknown;last_name?:unknown}}>(config,session,'/auth/v1/user')
  if(!result?.id||!result.email)throw new Error('Conta não encontrada. Faz login novamente.')
  return {id:result.id,email:result.email,firstName:typeof result.user_metadata?.first_name==='string'?result.user_metadata.first_name:undefined,lastName:typeof result.user_metadata?.last_name==='string'?result.user_metadata.last_name:undefined}
}
export async function fetchProfile(config:CloudConfig,session:CloudSession,id:string):Promise<AccountProfile|null>{
  const result=await call<AccountProfile[]>(config,session,`/rest/v1/pitmaster_profiles?id=eq.${encodeURIComponent(id)}&select=id,display_name,first_name,last_name,pilot_username,avatar_path&limit=1`)
  return result[0]??null
}
export async function saveProfile(config:CloudConfig,session:CloudSession,id:string,displayName:string):Promise<AccountProfile>{
  const cleaned=displayName.trim()
  if(cleaned.length<2||cleaned.length>60)throw new Error('O nome deve ter entre 2 e 60 caracteres.')
  const result=await call<AccountProfile[]>(config,session,'/rest/v1/pitmaster_profiles?on_conflict=id',{
    method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=representation'},
    body:JSON.stringify({id,display_name:cleaned,updated_at:new Date().toISOString()})
  })
  if(!result[0])throw new Error('O perfil não foi atualizado.')
  return result[0]
}

/** O username oficial é calculado no Postgres para evitar falsificações e colisões. */
export async function savePilotProfile(config:CloudConfig,session:CloudSession,id:string,firstName:string,lastName:string):Promise<AccountProfile>{
  const first=firstName.trim().replace(/\s+/g,' ')
  const last=lastName.trim().replace(/\s+/g,' ')
  if(first.length<1||first.length>40||last.length<1||last.length>60)
    throw new Error('Preenche o nome (até 40 caracteres) e o apelido (até 60 caracteres).')
  const result=await call<AccountProfile[]>(config,session,'/rest/v1/pitmaster_profiles?on_conflict=id',{
    method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=representation'},
    body:JSON.stringify({id,first_name:first,last_name:last,display_name:`${first} ${last}`})
  })
  if(!result[0])throw new Error('O perfil não foi atualizado.')
  return result[0]
}


/** Consulta o papel do utilizador autenticado: a tabela é administrada exclusivamente no servidor. */
export async function fetchIsAdmin(config:CloudConfig,session:CloudSession,id:string):Promise<boolean>{
  const result=await call<{user_id:string}[]>(config,session,
    `/rest/v1/pitmaster_admins?user_id=eq.${encodeURIComponent(id)}&select=user_id&limit=1`)
  return result.length===1 && result[0].user_id===id
}

/** Convites só podem ser emitidos pela Edge Function com verificação independente do papel admin. */
export async function inviteUserEmail(config:CloudConfig,session:CloudSession,email:string,firstName:string,lastName:string):Promise<void>{
  const address=email.trim().toLowerCase()
  if(address.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address))throw new Error('Introduz um email válido.')
  if(!firstName.trim()||firstName.trim().length>40||!lastName.trim()||lastName.trim().length>60)throw new Error('Preenche o nome e apelido do piloto.')
  try{
    await call<{ok:boolean}>(config,session,'/functions/v1/pitmaster-invite-user',{
      method:'POST',body:JSON.stringify({email:address,first_name:firstName.trim(),last_name:lastName.trim()})
    })
  }catch(error){
    if(error instanceof Error&&/limite de emails|rate limit|too many requests/i.test(error.message))throw new Error('Limite de emails do Supabase atingido. O serviço gratuito é restrito; aguarda até o limite ser reposto ou configura SMTP próprio. O convite não foi enviado.')
    throw error
  }
}

/** Após aceitar um convite o utilizador pode estabelecer a sua palavra-passe. */
export async function changeAccountPassword(config:CloudConfig,session:CloudSession,password:string):Promise<void>{
  if(password.length<10)throw new Error('A palavra-passe deve ter pelo menos 10 caracteres.')
  await call(config,session,'/auth/v1/user',{method:'PUT',body:JSON.stringify({password})})
}

/** Diretório administrativo: a Edge Function valida o JWT e consulta o papel admin no servidor. */
export type AdminAccount = {
  id:string;email:string;first_name:string;last_name:string;
  invited_at:string|null;confirmed_at:string|null;last_sign_in_at:string|null;created_at:string|null
}
export async function fetchAdminAccounts(config:CloudConfig,session:CloudSession):Promise<{users:AdminAccount[];truncated:boolean}>{
  return call<{users:AdminAccount[];truncated:boolean}>(config,session,'/functions/v1/pitmaster-admin-directory')
}
