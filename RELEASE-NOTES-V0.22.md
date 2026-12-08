# V0.22 — Fundação Pitmaster Universal

## Incluído
- Criação de prova com entrada direta no Hub, sem campos obrigatórios e sem wizard bloqueante.
- Novas provas sem pilotos fictícios; sem limite de stint herdado. Fonte manual como estado inicial, podendo ser alterada.
- Modelo de competição / sessões v2 com zero ou mais sessões; tipo automático/manual opcional e histórico de configuração.
- Gestão de sessões no separador Preparar: criar, selecionar, renomear e marcar tipo/estado.
- Separação dos snapshots de qualificação por sessão selecionada e limpeza do feed ao alternar sessões.
- Validação de plano respeita regras omitidas; geração automática de plano ainda requer dados mínimos, apenas quando essa função é invocada.
- Detecção conservadora de formato do RaceFacer/Apex; `by_time` é Time Attack sem presumir qualificação.
- Compatibilidade de leitura das provas e workspaces v1 conservada.

## Ainda não migrado
- A Estratégia, o Copilot e a navegação de qualificação ainda usam parte do modelo v1.
- Registos operacionais de pits, pilotos e planos são por competição até à próxima fase de migração.
- UI de edição de todas as regras por sessão ainda não existe.
- Dados são locais ao browser e não sincronizam automaticamente com outros dispositivos.

Consultar `docs/ARQUITETURA-UNIVERSAL.md`.
