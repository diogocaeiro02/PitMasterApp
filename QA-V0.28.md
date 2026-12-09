# QA Pitmaster V0.28 — Contas

## Verificado
- [x] Migração das quatro tabelas e RLS aplicada ao projeto Supabase Pitmaster.
- [x] Sem SELECT anónimo, sem INSERT direto por utilizadores.
- [x] Revogada execução da função automática de ativação RLS para `anon` e `authenticated`.
- [x] Testes de lógica existentes (`npm test`) e teste isolado das rotas de registo/login com respostas simuladas.

## Ainda pendente
- [ ] Configurar no Supabase Authentication > URL Configuration o domínio real Vercel e localhost.
- [ ] Criar `.env.local` com a chave pública (nunca secret / service_role).
- [ ] `npm install`, `npm run build` num ambiente com acesso ao registry npm.
- [ ] Registo + confirmação real por email e login no browser.
- [ ] Dois utilizadores e duas sessões reais, convite, isolamento entre equipas.
- [ ] Revogação de sessões, políticas de rate limiting e convite (antes de uso público).

**Limitação:** a V0.28 introduz contas mas não implementa ainda equipas permanentes entre provas e perfis com permissões distintas. A partilha é ao nível das salas, cujos membros são owner/editor.
