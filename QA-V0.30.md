# QA V0.30 — Convites e administrador

## Verificações efetuadas
- `npm test` passou, incluindo o novo `test-auth-v030.mjs` (sem signup público, link mágico sem criar utilizador, login, perfil admin, envio do pedido de convite, palavra-passe).
- Verificada uma única conta registada e um único administrador confirmado no projeto Supabase.
- `public.pitmaster_admins` tem RLS e apenas SELECT do próprio registo, sem permissão de escrita para `anon`/`authenticated`.
- Edge Function `pitmaster-invite-user` foi implantada com `verify_jwt=true`; verifica a identidade na Auth API, consulta o papel admin no servidor e só então envia o convite.
- Não existe botão de registo público em `AuthShell` ou `CloudPanel`, e o endpoint OTP utiliza `create_user:false`.

## Por validar / configuração necessária
- **OBRIGATÓRIO**: em Supabase Authentication > Settings > General, desativar **Allow new users to sign up**. Esta alteração tem de ser feita no dashboard, pois não está disponível por este conector. Sem ela, o endpoint público Supabase signup ainda pode criar contas mesmo que a app esconda essa opção.
- Deploy V0.30 na Vercel; ainda não publicado.
- Teste real de envio de convite e ativação no email destinatário. Confirmar SMTP/email quota do plano Supabase.
- Build Vite/React (neste ambiente sem node_modules). Os testes unitários sem dependências React passaram, mas o build não está certificado.
- Revalidar as regras de RLS de salas partilhadas antes de usar em produção.
