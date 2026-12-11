// Pitmaster V0.43: admin-only directory. The service key stays in this Edge Function.
const allowedOrigins = new Set(['https://pitmaster-app.vercel.app', 'http://localhost:5173'])
const json = (status: number, body: unknown, cors: Record<string,string>) => new Response(JSON.stringify(body), {
  status, headers: {...cors,'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}
})
Deno.serve(async(req:Request) => {
  const origin=req.headers.get('origin')??''
  const cors:Record<string,string> = {'Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'GET, OPTIONS','Vary':'Origin'}
  if(allowedOrigins.has(origin)) cors['Access-Control-Allow-Origin']=origin
  if(origin&&!allowedOrigins.has(origin)) return json(403,{message:'Origem não autorizada.'},cors)
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors})
  if(req.method!=='GET')return json(405,{message:'Método não permitido.'},cors)
  const url=Deno.env.get('SUPABASE_URL')?.replace(/\/+$/,'')
  const serviceKey=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if(!url||!serviceKey)return json(503,{message:'Administração temporariamente indisponível.'},cors)
  const bearer=req.headers.get('Authorization')??''
  if(!/^Bearer [A-Za-z0-9._-]+$/.test(bearer))return json(401,{message:'Inicia sessão para continuar.'},cors)
  try {
    // Never trust a client-supplied admin flag, email, or user ID.
    const who=await fetch(url+'/auth/v1/user',{headers:{apikey:serviceKey,Authorization:bearer}})
    if(!who.ok)return json(401,{message:'Sessão expirada. Entra novamente.'},cors)
    const actor:{id?:string;email?:string;is_anonymous?:boolean}=await who.json()
    if(!actor.id||!actor.email||actor.is_anonymous)return json(401,{message:'Conta não autenticada.'},cors)
    const headers={apikey:serviceKey,Authorization:'Bearer '+serviceKey}
    const authorized=await fetch(url+'/rest/v1/pitmaster_admins?user_id=eq.'+encodeURIComponent(actor.id)+'&select=user_id&limit=1',{headers})
    if(!authorized.ok)return json(503,{message:'Não foi possível verificar as permissões.'},cors)
    const rows:Array<{user_id?:string}>=await authorized.json()
    if(rows.length!==1||rows[0].user_id!==actor.id)return json(403,{message:'Apenas o administrador pode consultar estas contas.'},cors)
    const result=await fetch(url+'/auth/v1/admin/users?page=1&per_page=200',{headers})
    if(!result.ok)return json(503,{message:'Não foi possível consultar os utilizadores.'},cors)
    const body:{users?:Array<{id?:string;email?:string;invited_at?:string|null;email_confirmed_at?:string|null;confirmed_at?:string|null;last_sign_in_at?:string|null;created_at?:string|null;user_metadata?:{first_name?:unknown;last_name?:unknown}}>;total?:number} = await result.json()
    const users=(body.users??[]).filter(user=>typeof user.id==='string'&&typeof user.email==='string').map(user=>({
      id:user.id,email:user.email,first_name:typeof user.user_metadata?.first_name==='string'?user.user_metadata.first_name:'',
      last_name:typeof user.user_metadata?.last_name==='string'?user.user_metadata.last_name:'',
      invited_at:user.invited_at??null,confirmed_at:user.email_confirmed_at??user.confirmed_at??null,
      last_sign_in_at:user.last_sign_in_at??null,created_at:user.created_at??null
    }))
    return json(200,{users,truncated:users.length>=200||((body.total??0)>200)},cors)
  }catch{return json(503,{message:'Erro ao consultar as contas. Tenta novamente.'},cors)}
})
