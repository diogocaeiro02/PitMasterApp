# PITMASTER — Race Intelligence (V0.46)

Webapp de apoio a equipas de karting, para preparação, qualificação, corridas endurance e análise de pilotos. React 19, TypeScript, Vite 6 e Supabase. Interface em português (Portugal).

## Instalar e validar

Requisitos: Node.js 22 e npm com acesso à Internet.

```bash
npm install
npm test
npm run build
npm run dev
```

A Vercel executa `npm run build` (`tsc -b && vite build`) e publica `dist/`. **Os testes Node passaram nesta versão; a compilação completa React/Vite não foi executável no ambiente de preparação devido à indisponibilidade das dependências npm.** Não publiques em corrida real sem verificar Vercel `Ready`, navegação e uma sessão Apex real.

## Atualização V0.46 — estabilidade e dados fiáveis

- **Apex**: receção de uma nova grelha na mesma sessão não elimina passagens nem voltas já recebidas. A `init` de uma nova sessão mantém o comportamento correto de reiniciar o histórico de cronometragem.
- **Driver Intelligence**: voltas de pistas rápidas (por exemplo, 30 segundos) deixam de ser excluídas pelo filtro anterior de 40 segundos. Voltas de circuitos longos são aceites até 20 minutos, mantendo a exclusão de leituras obviamente inválidas e a comparação restrita ao mesmo traçado.
- **Privacidade e contexto**: o contexto «Provas privadas» deixa de carregar provas partilhadas das equipas e o seletor de piloto apresenta apenas o próprio perfil. Na equipa, continuam acessíveis os pilotos autorizados.
- **Interface**: melhor foco por teclado, nomes longos no seletor e navegação horizontal em separadores no telemóvel; campos de identidade da equipa sincronizados após atualização remota.
- **Regressão**: fixtures Apex e testes das permissões, dados de piloto e navegação incluídos em `npm test`.

**A V0.46 não acrescenta migrações SQL.** Preserva a V0.45 e todas as melhorias anteriores. O estado real do deployment e a ligação live continuam por validar em navegador.

## Supabase e autenticação

Configura as variáveis públicas `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` em `.env.local` e na Vercel. **Nunca exposes `service_role`, passwords, tokens ou outras credenciais no frontend.** A inscrição pública continua desativada; os novos utilizadores entram por convite de administrador.

**A migração V0.45 `supabase/008_pitmaster_team_operations.sql` já foi aplicada ao projeto Supabase de produção ligado à Pitmaster nesta conversa**. Contém alcunhas por membro, identidade da equipa, log de alterações e RPCs protegidas para gestão de cargos, saída/remoção, transferência de responsabilidade e edição da identidade. No projeto existente, **não a executes outra vez por rotina**; para um projeto novo consulta todas as migrações pela ordem e revê as políticas RLS.

A função administrativa `pitmaster-admin-directory` continua protegida. Convites por email ainda dependem do SMTP do Supabase: sem SMTP próprio, continuam sujeitos a limites. A versão **não implementa reenvio/cancelamento de convites pendentes nem instalação automática de SMTP**.

## Organização da aplicação

- **Provas:** selecionar contexto pessoal ou equipa no novo seletor; criar equipas **fora** da gestão da equipa; calendário e provas da equipa.
- **Gerir equipa:** só a equipa ativa; separadores Membros, Identidade, Acessos e convites, Atividade. Mudar cargos e alcunhas, remover membros ou sair, transferir responsabilidade (apenas responsável), ver alterações e configurar logo/nome/sigla/cor/descrição.
- **Dentro da prova:** cockpit Ao Vivo, Qualificação, Estratégia, Análise e Preparar. O Modo Foco pertence à corrida, não à navegação global.
- **Preparar:** 6 passos alinhados: Prova → Sessões → Regulamento → Pilotos → Live Timing → Revisão. Criar/editar uma sessão não a ativa automaticamente.
- **Pilotos → Driver Intelligence:** Resumo, Evolução, Pistas, Histórico e Comparar. Nunca apresenta uma «melhor volta global» entre pistas diferentes. Apenas stints concluídos com ID confirmado contam; comparações exigem histórico da mesma prova e pista e amostra mínima de voltas.
- **Biblioteca de Pistas:** configurações de pista e fonte reutilizáveis; URL público HTTPS como referência não substitui a ligação WSS em direto.

## Apex Timing (V0.44 + V0.45)

O parser reconstrói `grid||<tbody>` e interpreta múltiplos comandos na mesma mensagem. Foi testado com **capturas reais fornecidas pelo utilizador**: Race 31 (12 karts) e Sessie 36 → 37 (2 → 10 karts), incluindo `dyn1|countdown`, `dyn1|text`, `light|lf`, `*out`, bandeira de xadrez e nova mensagem `init|p|`. Uma nova sessão Apex limpa o estado anterior e não altera automaticamente a fase configurada na Pitmaster. Continua a ser experimental: o formato depende do servidor e uma ligação WebSocket por si só não garante classificação.

A descoberta **automática e fiável de uma ligação WSS a partir de qualquer URL HTTPS não está implementada**. Exige suporte/publicação autorizada da fonte de cronometragem; nunca inventar endpoints.

## Dados, provas e segurança

Faz backup antes de atualizar e mantém o histórico real intacto. A cloud não substitui todos os históricos de voltas locais; algumas métricas podem estar indisponíveis. O acesso às equipas é revalidado no Supabase, não apenas na interface. Remover alguém da equipa não apaga a sua conta ou histórico. Os dados oficiais de pista e as regras do organizador têm sempre prioridade sobre projeções da app.

**Otimização avançada de armazenamento e arquivo de centenas de provas:** adiada para desenvolvimento futuro, conforme pedido.

## Documentação de suporte

- [`docs/DEPLOY.md`](docs/DEPLOY.md) — atualização segura e validação na Vercel.
- [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md) — responsabilidades da app e dados.
- [`docs/LIVE-TIMING.md`](docs/LIVE-TIMING.md) — protocolo Apex, fixtures e limites.
- [`docs/VALIDACAO.md`](docs/VALIDACAO.md) — testes e checklist pós-deployment.
- [`docs/ALTERACOES.md`](docs/ALTERACOES.md) — o que foi alterado, pendências explícitas.
