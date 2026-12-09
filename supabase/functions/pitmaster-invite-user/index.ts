// Pitmaster V0.31 — emissão de convites exclusivamente pelo administrador.
// Esta função usa a service role apenas no servidor; nunca adicionar essa chave ao frontend.
const allowedOrigins = new Set(['https://pitmaster-app.vercel.app', 'http://localhost:5173'])
const redirectTo = 'https://pitmaster-app.vercel.app/'

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin') ?? ''
  const cors: Record<string, string> = {
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  }
  if (allowedOrigins.has(origin)) cors['Access-Control-Allow-Origin'] = origin
  const answer = (status: number, message: string, extra: Record<string, unknown> = {}) =>
    new Response(JSON.stringify({ ok: status < 300, message, ...extra }), {
      status,
      headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    })

  if (origin && !allowedOrigins.has(origin)) return answer(403, 'Origem não autorizada.')
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
  if (req.method !== 'POST') return answer(405, 'Método não permitido.')

  const url = Deno.env.get('SUPABASE_URL')?.replace(/\/+$/, '')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!url || !serviceKey) return answer(503, 'Serviço de convites indisponível.')

  // Revalidar o token do próprio utilizador, nunca confiar num ID/role enviado pelo cliente.
  const bearer = req.headers.get('Authorization') ?? ''
  if (!/^Bearer [A-Za-z0-9._-]+$/.test(bearer)) return answer(401, 'Inicia sessão para continuar.')

  try {
    const userResponse = await fetch(url + '/auth/v1/user', {
      headers: { apikey: serviceKey, Authorization: bearer },
    })
    if (!userResponse.ok) return answer(401, 'Sessão inválida ou expirada.')
    const user: { id?: string; email?: string; is_anonymous?: boolean } = await userResponse.json()
    if (!user.id || user.is_anonymous || !user.email) return answer(401, 'Conta inválida.')

    const adminsResponse = await fetch(
      url + '/rest/v1/pitmaster_admins?user_id=eq.' + encodeURIComponent(user.id) + '&select=user_id&limit=1',
      { headers: { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey } },
    )
    if (!adminsResponse.ok) return answer(503, 'Não foi possível verificar as permissões.')
    const admins: Array<{ user_id?: string }> = await adminsResponse.json()
    if (admins.length !== 1 || admins[0].user_id !== user.id) return answer(403, 'Apenas o administrador pode convidar utilizadores.')

    const data = await req.json().catch(() => null) as { email?: unknown; first_name?: unknown; last_name?: unknown } | null
    const email = typeof data?.email === 'string' ? data.email.trim().toLowerCase() : ''
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return answer(400, 'Indica um email válido.')
    const firstName = typeof data?.first_name === 'string' ? data.first_name.trim().replace(/\s+/g, ' ') : ''
    const lastName = typeof data?.last_name === 'string' ? data.last_name.trim().replace(/\s+/g, ' ') : ''
    if (!firstName || firstName.length > 40 || !lastName || lastName.length > 60) return answer(400, 'Indica nome e apelido válidos.')
    if (email === user.email.toLowerCase()) return answer(400, 'Esta conta já está registada.')

    const inviteResponse = await fetch(url + '/auth/v1/invite?redirect_to=' + encodeURIComponent(redirectTo), {
      method: 'POST',
      headers: { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, data: { first_name: firstName, last_name: lastName } }),
    })
    if (!inviteResponse.ok) {
      if (inviteResponse.status === 429) return answer(429, 'Limite de emails atingido. Tenta mais tarde.')
      if (inviteResponse.status === 422 || inviteResponse.status === 409) return answer(409, 'Não foi possível convidar esse email. Pode já existir uma conta.')
      return answer(502, 'Falha no envio do convite. Verifica o serviço de email do Supabase.')
    }
    return answer(200, 'Convite enviado por email.')
  } catch {
    return answer(503, 'Erro temporário ao enviar o convite.')
  }
})
