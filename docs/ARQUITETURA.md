# Arquitetura e navegação — Pitmaster V0.46

## Âmbitos de interface

| Global (conta/equipa) | Dentro de uma prova |
| --- | --- |
| Provas, Calendário, Equipas, Pilotos | Ao vivo, Qualificação, Estratégia, Análise, Preparar |
| Mais: Biblioteca de Pistas, Perfil/Definições | Mais: Histórico, Race Control e ferramentas da prova |

- **Preparar → Sessões** é o único lugar para criar, editar, ordenar, remover sessões planeadas e ativá-las explicitamente. A Qualificação é um ecrã de resultados/tempos, não outro formulário de preparação.
- Editar e ordenar sessões não interrompe a sessão ativa. A ativação muda contexto, pode terminar a ligação do Live Timing e exige confirmação quando há informação operacional em curso.
- Configurações de regulamento, pilotos, kart e fonte de Live Timing pertencem à prova/sessão; a biblioteca de pistas é reutilizável e global.

## Modelo e persistência

- `src/domain/universalRace.ts` é o modelo universal de sessões (`schemaVersion: 2`): identificação estável, tipo, ordem, estado e regras opcionais. Campos de duração prevista e kart são opcionais.
- O projeto também conserva **um modelo legado de fases** (`src/racePhases.ts`). Ainda não foram unificados; não alteres nem migres históricos antigos sem um plano de compatibilidade e backups.
- `src/raceWorkspace.ts`, `src/sessionOps.ts`, `src/sessionArchive.ts` e `src/localBackup.ts` tratam estados, operações, arquivo e exportação locais. O armazenamento local tem limites; a otimização de históricos volumosos permanece em backlog futuro.
- Em `src/cloud/`, autenticação, equipas, pistas, perfis, imagens e salas partilhadas usam Supabase com controlo de permissões e acesso contextual.
- A identidade de um piloto por conta e os seus stints concluídos devem ser distinguidos de nomes históricos e stints apenas planeados.
- Proximidade de pista exige passagens comparáveis, na mesma volta e ponto; sem dados suficientes mostra-se indisponível. A classificação oficial não é substituída pela projeção virtual.

## Código

- `src/main.tsx`: interface principal/navegação e coordenação (grande e ainda por modularizar).
- `src/RaceSetup.tsx`, `src/UniversalSessions.tsx`, `src/QualificationPanel.tsx`: preparação, estrutura de sessões e resultados de qualificação.
- `src/StrategyPanel.tsx`, `src/strategyIntelligence.ts`: plano e comparação de cenários com confirmação.
- `src/trackProximity.ts`, `src/timingHealth.ts`, `src/raceReadiness.ts`, `src/pitAutomation.ts`: decisões com condições de confiança.
- `src/driverIntelligence.ts` e `src/DriverIntelligencePanel.tsx`: estatísticas por identidade confirmada.

## Trabalho estrutural futuro (não incluído)

Unificar fases legadas e sessões universais com migração versionada; modularizar `main.tsx`; consolidar as camadas CSS (`pitmaster.css` + `pitmaster-v0xx.css`) após testes visuais; testes ponta-a-ponta com browsers reais; eventual migração de dados locais volumosos para IndexedDB. Nenhum destes trabalhos é realizado nesta revisão documental.


## Extensões V0.44

- `src/sessionTemplates.ts`: definição central dos modelos expressos de prova; a inclusão de uma fase usa `planSession` e não altera `activeSessionId`.
- `src/operationsAlerts.ts` e `src/OperationsInbox.tsx`: filas de prioridades operacionais calculadas sem afirmar tempos oficiais, reutilizadas nos dois formatos de cockpit.
- `src/cloud/AdminDirectory.tsx` e `src/cloud/account.ts`: consulta administrativa com JWT de utilizador à Edge Function `pitmaster-admin-directory`, sem acesso direto a `auth.users` ou `service_role` a partir do cliente.
- `supabase/functions/pitmaster-admin-directory/index.ts`: valida JWT e autorização na tabela `pitmaster_admins` do lado do servidor; consulta uma página limitada a 200 contas, sem alterações de utilizadores. Para escalas maiores será necessária paginação do lado do servidor.
- Reutilização de regulamentos: apenas o estado local de outras provas do mesmo espaço de equipa, com confirmação de substituição. Não constitui importação de históricos de outra prova.

## V0.45: separação conta / equipa / piloto / sessão

A criação de equipas pertence ao contexto global. A gestão funciona apenas na equipa selecionada; os cargos são verificados por RPC no servidor. Alcunhas existem por relação membro/equipa, e não substituem username, identidade real nem a identificação do piloto no histórico. Remover um membro não reescreve históricos. A análise de carreira separa recordes de pista e exige proveniência confirmada, evitando comparações absolutas entre pistas. O parser Apex observa a mudança de sessão e reinicia as entidades de cronometragem sem manipular por si só a fase operacional da prova.
