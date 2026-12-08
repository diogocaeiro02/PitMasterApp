# Pitmaster Universal — arquitetura v2 (fundação V0.22)

## Decisões funcionais

- **Competição:** entidade global apresentada nas páginas Provas e Calendário; nenhuma duração, regulamento, pista ou piloto é obrigatório para abrir o Hub.
- **Sessão:** pertence a uma competição, tem ID estável, nome e tipo opcionais (auto/manual), estado, ordem e regras independentes e opcionais. Uma competição pode ter zero sessões.
- **Fontes de timing:** Apex, RaceFacer e manual são adaptadores para o mesmo modelo neutralizado. A preferência manual prevalece sobre detecção; `by_time` por si não prova que uma sessão é uma qualificação (pode ser time attack).
- **Regras:** `null` significa **desconhecido/não configurado**; `0` significa zero confirmado. Nunca substituir ausência de regras por defaults de endurance.
- **Módulos analíticos:** só apresentar previsões/alertas quando as entradas necessárias existem. Sem máximo de stint, não há alerta regulamentar. Sem pits obrigatórios confirmados, não há pits em falta.
- **Histórico:** dados reais, turnos e pits existentes não são reescritos em mudanças de configuração. O novo modelo mantém trilho de alterações separado. As passagens e snapshots de qualificação passam a ter chave por competição e sessão.
- **UI:** no ato de criação, abre o Hub sem assistente obrigatório; configurar fica sempre disponível em Preparar. A visualização inicial é genérica até chegar timing.

## Schema implementado

`src/domain/universalRace.ts` é a fonte de verdade do **novo** esquema (`schemaVersion: 2`):

```text
UniversalRace
├── raceId  → RaceProfile no catálogo v1
├── sessions[]
│   ├── id / name / order / status
│   ├── kind: null | practice | time-attack | qualifying | superqualifying | sprint | endurance | custom
│   └── rules: RaceRules (todos os campos anuláveis)
├── activeSessionId: string | null
└── changes[]  → eventos de criação, edição, seleção, remoção
```

Persistência: `pitmaster-universal-v2-<raceId>` em `localStorage`, separada das estruturas v1. A v1 não é sobrescrita nem apagada durante a migração gradual. Os snapshots de qualificação com sessões v2 usam `pitmaster-qual-snapshots-<raceId>:<sessionId>`; snapshots v1 mantêm a chave original enquanto não existir sessão ativa.

## Fluxo implementado nesta etapa

**Provas → Criar prova → Corrida / Hub** (sem validação bloqueante); **Preparar → Sessões** para adicionar, renomear, escolher tipo e selecionar. Trocar sessão interrompe o timing da anterior e esvazia a vista antes de receber nova cronometragem; nenhuma sessão pode herdar silenciosamente a classificação Live anterior. Os dados operacionais da competição continuam locais ao dispositivo.

## O que falta migrar antes de considerar a arquitetura completa

1. Substituir o legado `racePhases.ts` pela seleção da sessão universal em todas as páginas, com fluxo Qualificação ↔ Corrida por sessão.
2. Migrar os **regulamentos e planos operacionais** para o escopo da sessão; na V0.22, as regras universais estão modeladas mas o motor ativo ainda usa `strategy.rules` da competição v1.
3. Persistir histórico completo e snapshots de timing por sessão, aplicando uma migração explícita do legado e gestão de quota/backup.
4. Permitir regras personalizadas por sessão na interface, mantendo todas opcionais.
5. Aplicar `availableCapabilities` a todos os cartões, ao Copilot e à projeção de forma transversal.
6. Adicionar testes end-to-end multi-sessão, testes mobile e compilação de produção.
7. Avaliar persistência sincronizada entre dispositivos, que **não existe** nesta versão (continua `localStorage`).

## Validações técnicas

`npm test` executa os testes antigos e `test-universal.mjs`. `npm run build` requer npm e deve ser executado antes de publicar na Vercel. Nenhuma ligação Apex/RaceFacer é considerada comprovada por este trabalho de arquitetura.
